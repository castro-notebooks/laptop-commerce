import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import sharp from "sharp";
import {
  catalogPhotoKeyFromUrl, cleanRemovedCatalogPhotos, migrateCatalogProductPhotos, prepareCatalogPhoto, serveCatalogPhoto,
} from "../src/lib/catalog-photo-storage.ts";
import { metaPhotos, metaPhotoSource } from "../src/lib/meta-photos.ts";

test("migra fotos inline mantendo links da Meta, bytes originais e miniaturas separadas", async (t) => {
  const fixture = await sharp({
    create: { width: 1200, height: 1600, channels: 3, background: "#40986a" },
  }).jpeg().toBuffer();
  const photo = { src: `data:image/jpeg;base64,${fixture.toString("base64")}`, width: 1200, height: 1600 };
  const staticPhoto = { ...photo, src: "/images/photo.jpg" };
  const original = { image: photo.src, imageDimensions: { width: 1200, height: 1600 }, gallery: [photo, staticPhoto] };
  const stored = new Map();
  const client = {
    storage: {
      from(bucket) {
        assert.equal(bucket, "catalog-photos");
        return {
          async upload(key, bytes, options) {
            stored.set(key, { bytes, type: options.contentType });
            return { error: null };
          },
        };
      },
    },
  };
  const migrated = await migrateCatalogProductPhotos(original, "produto", client);
  const site = new URL("https://loja.example");
  assert.deepEqual(metaPhotos(migrated, "produto", site), metaPhotos(original, "produto", site));
  assert.equal(migrated.image, migrated.gallery[0].src);
  assert.deepEqual(migrated.gallery[1], staticPhoto);
  assert.equal(stored.size, 2);
  const thumbnailKey = catalogPhotoKeyFromUrl(migrated.gallery[0].thumbnailSrc);
  const thumbnail = await sharp(stored.get(thumbnailKey).bytes).metadata();
  assert.deepEqual([thumbnail.format, thumbnail.width, thumbnail.height], ["webp", 240, 320]);
  const coverKey = catalogPhotoKeyFromUrl(metaPhotoSource(migrated, null));
  t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url.pathname, `/storage/v1/object/public/catalog-photos/${coverKey}`);
    const asset = stored.get(coverKey);
    return new Response(asset.bytes, { headers: { "Content-Type": asset.type } });
  });
  const response = await serveCatalogPhoto(coverKey, "public, max-age=300", "https://storage.example");
  assert.equal(response.headers.get("Content-Type"), "image/jpeg");
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), fixture);
  assert.deepEqual(await migrateCatalogProductPhotos(migrated, "produto", client), migrated);
  await assert.rejects(prepareCatalogPhoto({ ...photo, width: 1199 }, "produto", client), /conteúdo da foto/);
});

test("remoção definitiva enfileira fotos e miniaturas sem apagar fotos de anúncios ocultos ou compartilhadas", async () => {
  const db = new PGlite();
  try {
    await db.exec("create role anon; create role authenticated; create role service_role bypassrls;");
    for (const file of ["catalog.sql", "migrations/202612240002_catalog_photo_cleanup.sql", "migrations/202612240002_catalog_photo_cleanup.sql"]) {
      await db.exec(await readFile(new URL(`../supabase/${file}`, import.meta.url), "utf8"));
    }
    const cover = `produto/${"a".repeat(64)}`;
    const thumbnail = `produto/${"b".repeat(64)}`;
    const photo = { src: `/fotos-catalogo/${cover}`, thumbnailSrc: `/fotos-catalogo/${thumbnail}` };
    await db.exec("set role service_role");
    await db.query("insert into public.catalog_overrides (slug, product) values ('produto', $1), ('outro', $2)", [
      JSON.stringify({ image: photo.src, gallery: [photo, { src: "/images/static.jpg" }] }),
      JSON.stringify({ image: photo.src }),
    ]);
    const pending = async (retained = []) => (await db.query(
      "select object_key from public.catalog_pending_photo_cleanup($1::text[])",
      [retained],
    )).rows.map(({ object_key }) => object_key);
    await db.exec("update public.catalog_overrides set hidden = true where slug = 'produto'");
    assert.deepEqual(await pending(), []);
    await db.exec(`update public.catalog_overrides set product = '{"removed":true}' where slug = 'produto'`);
    assert.deepEqual(await pending(), [thumbnail]);
    assert.deepEqual(await pending([thumbnail]), []);
    await db.exec("delete from public.catalog_overrides where slug = 'outro'");
    assert.deepEqual(await pending(), [cover, thumbnail]);

    const fresh = `novo/${"c".repeat(64)}`;
    await db.query("insert into public.catalog_overrides (slug, product) values ('novo', $1)", [
      JSON.stringify({ image: `/fotos-catalogo/${fresh}`, gallery: null }),
    ]);
    await db.exec("delete from public.catalog_overrides where slug = 'novo'");
    assert.deepEqual(await pending(), [cover, thumbnail, fresh]);
  } finally {
    await db.close();
  }
});

test("a limpeza só confirma a fila depois da exclusão no Storage", async () => {
  const key = `produto/${"a".repeat(64)}`;
  const storageFailure = new Error("Storage indisponível");
  let fail = true;
  const acknowledged = [];
  const client = {
    async rpc(name) {
      assert.equal(name, "catalog_pending_photo_cleanup");
      return { data: [{ object_key: key }] };
    },
    storage: {
      from(bucket) {
        assert.equal(bucket, "catalog-photos");
        return { async remove(keys) {
          assert.deepEqual(keys, [key]);
          return { error: fail ? storageFailure : null };
        } };
      },
    },
    from(table) {
      assert.equal(table, "catalog_photo_cleanup");
      return { delete: () => ({ async in(column, keys) {
        assert.equal(column, "object_key");
        acknowledged.push(...keys);
        return {};
      } }) };
    },
  };
  await assert.rejects(cleanRemovedCatalogPhotos(client, []), storageFailure);
  assert.deepEqual(acknowledged, []);
  fail = false;
  await cleanRemovedCatalogPhotos(client, []);
  assert.deepEqual(acknowledged, [key]);
});

test("separa o bucket público e atualiza o produto somente se ele não mudou", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema storage;
      create table storage.buckets (
        id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]
      );
      insert into storage.buckets(id, name, public) values ('gestao', 'gestao', false);
    `);
    for (const file of ["catalog.sql", "migrations/202612240001_catalog_photos.sql", "migrations/202612240001_catalog_photos.sql"]) {
      await db.exec(await readFile(new URL(`../supabase/${file}`, import.meta.url), "utf8"));
    }
    assert.deepEqual((await db.query("select id, public from storage.buckets order by id")).rows, [
      { id: "catalog-photos", public: true }, { id: "gestao", public: false },
    ]);
    const permission = await db.query(`
      select has_function_privilege('anon', 'public.catalog_migrate_photos(text,jsonb,jsonb)', 'execute') as anon,
             has_function_privilege('authenticated', 'public.catalog_migrate_photos(text,jsonb,jsonb)', 'execute') as authenticated
    `);
    assert.deepEqual(permission.rows, [{ anon: false, authenticated: false }]);
    await db.exec(`insert into public.catalog_overrides values ('produto', '{"image":"old"}', true);
      alter role service_role bypassrls;
      set role service_role;`);
    const update = (expected) => db.query(
      "select public.catalog_migrate_photos('produto', $1::jsonb, $2::jsonb) as updated",
      [JSON.stringify({ image: expected }), JSON.stringify({ image: "new" })],
    );
    assert.deepEqual((await update("outdated")).rows, [{ updated: false }]);
    assert.deepEqual((await update("old")).rows, [{ updated: true }]);
    assert.deepEqual((await db.query("select slug, product, hidden from public.catalog_overrides")).rows,
      [{ slug: "produto", product: { image: "new" }, hidden: true }]);
  } finally {
    await db.close();
  }
});

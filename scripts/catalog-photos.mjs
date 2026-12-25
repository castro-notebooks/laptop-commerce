import { existsSync } from "node:fs";
import { readdir, stat } from "node:fs/promises";
import { registerHooks } from "node:module";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@supabase/supabase-js";
import {
  catalogPhotoBucket, catalogPhotoKeyFromUrl, migrateCatalogProductPhotos,
} from "../src/lib/catalog-photo-storage.ts";

// Load the same built-in catalog as Next.js for the static asset inventory.
const catalogModule = new URL("../src/data/products.ts", import.meta.url).href;
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL === catalogModule && specifier === "./notebooks") {
      return nextResolve("./notebooks.ts", context);
    }
    return nextResolve(specifier, context);
  },
});
const { products, localCatalog, getProductSlug } = await import(catalogModule)
  .finally(() => hooks.deregister());

const apply = process.argv.includes("--apply");
if (process.argv.slice(2).some((arg) => arg !== "--apply")) {
  throw new Error("Uso: node scripts/catalog-photos.mjs [--apply]");
}
const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVER_KEY;
if (Boolean(url) !== Boolean(key) || (apply && !url)) {
  throw new Error("Informe SUPABASE_URL e SUPABASE_SERVER_KEY do ambiente de destino.");
}
const client = url && createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const bucket = client && client.storage.from(catalogPhotoBucket);
const pageSize = 100;

async function readOverrides() {
  if (!client) return [];
  const rows = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await client.from("catalog_overrides").select("slug,product")
      .order("slug").range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...data.filter(({ product }) => product?.image && !product.removed));
    if (data.length < pageSize) return rows;
  }
}

async function listAssets(prefix = "") {
  const assets = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await bucket.list(prefix, {
      limit: pageSize, offset, sortBy: { column: "name", order: "asc" },
    });
    if (error) throw error;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) assets.push(path);
      else assets.push(...await listAssets(path));
    }
    if (data.length < pageSize) return assets;
  }
}

function photoLinks(product) {
  return [product.image, ...(product.gallery ?? []).flatMap(({ src, thumbnailSrc }) => [src, thumbnailSrc])]
    .filter(Boolean);
}

const initialRows = await readOverrides();
const pending = initialRows.filter(({ product }) =>
  [product.image, ...(product.gallery ?? []).map((photo) => photo.src)].some((src) => src.startsWith("data:")),
);
const migrated = [];
const failed = [];
if (apply) {
  for (const { slug, product } of pending) {
    try {
      const replacement = await migrateCatalogProductPhotos(product, slug, client);
      const { data, error } = await client.rpc("catalog_migrate_photos", {
        target_slug: slug, expected_product: product, replacement_product: replacement,
      });
      if (error || data !== true) throw error ?? new Error("Produto alterado durante a migração. Execute novamente.");
      migrated.push(slug);
    } catch (error) {
      failed.push({ slug, error: error.message });
    }
  }
}

const overrides = apply ? await readOverrides() : initialRows;
const entries = [
  ...new Set([...products, ...localCatalog.products, ...localCatalog.hiddenProducts]),
].map((product) => ({ slug: getProductSlug(product), product })).concat(overrides);
const publicRoot = fileURLToPath(new URL("../public", import.meta.url));
const localLinks = new Set();
const storageLinks = new Set();
const missingLinks = [];
const assets = bucket ? await listAssets() : [];
const storageKeys = new Set(assets);
for (const { slug, product } of entries) {
  for (const src of new Set(photoLinks(product))) {
    const asset = catalogPhotoKeyFromUrl(src);
    if (asset) {
      storageLinks.add(asset);
      if (bucket && !storageKeys.has(asset)) missingLinks.push({ slug, src });
    } else if (src.startsWith("/images/")) {
      localLinks.add(src);
      const path = resolve(publicRoot, "." + decodeURIComponent(src));
      if (!path.startsWith(resolve(publicRoot) + sep) || !existsSync(path) || !(await stat(path)).isFile()) {
        missingLinks.push({ slug, src });
      }
    }
  }
}

const directory = "images/product-gallery";
const unreferencedStatic = (await readdir(resolve(publicRoot, directory), { withFileTypes: true }))
  .filter((entry) => entry.isFile()).map(({ name }) => `/${directory}/${name}`)
  .filter((src) => !localLinks.has(src));
console.log(JSON.stringify({
  mode: apply ? "apply" : client ? "dry-run" : "local-inventory",
  pending: pending.map(({ slug }) => slug),
  migrated,
  failed,
  missingLinks,
  unreferencedStatic,
  unreferencedStorage: bucket ? assets.filter((asset) => !storageLinks.has(asset)) : null,
}, null, 2));
if (failed.length || missingLinks.length) process.exitCode = 1;

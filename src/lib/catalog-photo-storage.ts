import { createHash, randomBytes } from "node:crypto";
import sharp from "sharp";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Product, ProductGalleryImage } from "../data/products";

export const catalogPhotoBucket = "catalog-photos";
const assetPrefix = "/fotos-catalogo/";
const imagePattern = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const slugPattern = /^[a-z0-9-]{1,130}$/;
const assetPattern = /^[a-f0-9]{64}$/;

export function catalogPhotoKey(slug: string, asset: string) {
  return slugPattern.test(slug) && assetPattern.test(asset) ? `${slug}/${asset}` : undefined;
}

export function catalogPhotoKeyFromUrl(src?: string) {
  if (!src?.startsWith(assetPrefix)) return undefined;
  const parts = src.slice(assetPrefix.length).split("/");
  return parts.length === 2 ? catalogPhotoKey(parts[0], parts[1]) : undefined;
}

export function catalogPhotoVersion(src: string) {
  return createHash("sha256").update(src).digest("hex").slice(0, 12);
}

export function decodeCatalogPhoto(src: string) {
  const match = imagePattern.exec(src);
  if (!match) throw new Error("Formato de foto inválido.");
  return { type: match[1], bytes: Buffer.from(match[2], "base64") };
}

async function storeAsset(client: SupabaseClient, slug: string, bytes: Buffer, type: string) {
  // A newly published listing must never reuse a key pending deletion.
  const key = catalogPhotoKey(slug, randomBytes(32).toString("hex"));
  if (!key) throw new Error("Identificador de foto inválido.");
  const { error } = await client.storage.from(catalogPhotoBucket).upload(key, bytes, {
    contentType: type,
    cacheControl: "31536000",
    upsert: false,
  });
  if (error) throw error;
  return assetPrefix + key;
}

export async function cleanRemovedCatalogPhotos(client: SupabaseClient, retainedKeys: string[]) {
  const { data, error } = await client.rpc("catalog_pending_photo_cleanup", { retain_keys: retainedKeys });
  if (error) throw error;
  const keys = (data as { object_key: string }[]).map(({ object_key }) => object_key);
  if (!keys.length) return;

  const { error: storageError } = await client.storage.from(catalogPhotoBucket).remove(keys);
  if (storageError) throw storageError;
  const { error: queueError } = await client.from("catalog_photo_cleanup").delete().in("object_key", keys);
  if (queueError) throw queueError;
}

export async function prepareCatalogPhoto(
  photo: Pick<ProductGalleryImage, "src" | "width" | "height">,
  slug: string,
  client?: SupabaseClient,
): Promise<ProductGalleryImage> {
  const { bytes, type } = decodeCatalogPhoto(photo.src);
  const image = sharp(bytes, { limitInputPixels: 1600 * 1600 });
  const metadata = await image.metadata();
  if (`image/${metadata.format}` !== type || metadata.width !== photo.width ||
    metadata.height !== photo.height || (metadata.pages ?? 1) !== 1) {
    throw new Error("O conteúdo da foto não corresponde ao formato ou tamanho informado.");
  }
  const thumbnail = await image.resize(320, 320, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80 }).toBuffer();
  if (!client) return { ...photo, thumbnailSrc: `data:image/webp;base64,${thumbnail.toString("base64")}` };
  const [src, thumbnailSrc] = await Promise.all([
    storeAsset(client, slug, bytes, type),
    storeAsset(client, slug, thumbnail, "image/webp"),
  ]);
  return { ...photo, src, thumbnailSrc };
}

export async function migrateCatalogProductPhotos(product: Product, slug: string, client: SupabaseClient) {
  const migrated = new Map<string, ProductGalleryImage>();
  const gallery = [];
  for (const photo of product.gallery ?? []) {
    if (!photo.src.startsWith("data:")) {
      gallery.push(photo);
      continue;
    }
    let stored = migrated.get(photo.src);
    if (!stored) {
      stored = { ...await prepareCatalogPhoto(photo, slug, client), legacyVersion: catalogPhotoVersion(photo.src) };
      migrated.set(photo.src, stored);
    }
    gallery.push(stored);
  }
  let image = product.image;
  let imageLegacyVersion = product.imageLegacyVersion;
  if (image.startsWith("data:")) {
    imageLegacyVersion = catalogPhotoVersion(image);
    image = (migrated.get(image) ?? await prepareCatalogPhoto(
      { src: image, ...product.imageDimensions }, slug, client,
    )).src;
  }
  return { ...product, gallery, image, imageLegacyVersion };
}

export async function serveCatalogPhoto(key: string, cacheControl: string, baseUrl = process.env.SUPABASE_URL) {
  if (!baseUrl) return new Response(null, { status: 404 });
  try {
    const url = new URL(`/storage/v1/object/public/${catalogPhotoBucket}/${key}`, baseUrl);
    const photo = await fetch(url, { redirect: "error" });
    if (photo.status === 400 || photo.status === 404) return new Response(null, { status: 404 });
    const type = photo.headers.get("content-type");
    if (!photo.ok || !type || !["image/jpeg", "image/png", "image/webp"].includes(type)) {
      return new Response(null, { status: 502 });
    }
    return new Response(photo.body, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": cacheControl,
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}

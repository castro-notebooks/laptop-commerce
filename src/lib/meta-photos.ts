import { createHash } from "node:crypto";
import type { Product } from "@/data/products";

type Photos = Pick<Product, "image" | "gallery" | "imageLegacyVersion">;

// Keep the existing cover URL. The other photos use their original gallery positions.
export function metaPhotos(product: Photos, slug: string, site: URL) {
  const seen = new Set<string>();
  const links: string[] = [];
  const sources = [
    { src: product.image, legacyVersion: product.imageLegacyVersion },
    ...(product.gallery ?? []),
  ];
  for (const [position, { src, legacyVersion }] of sources.entries()) {
    if (!src || seen.has(src)) continue;
    seen.add(src);
    let url: URL;
    if (legacyVersion || src.startsWith("data:")) {
      url = new URL(`/imagens-catalogo/${slug}`, site);
      url.searchParams.set(
        "v",
        legacyVersion ?? createHash("sha256").update(src).digest("hex").slice(0, 12),
      );
      if (position) url.searchParams.set("foto", String(position));
    } else {
      url = new URL(src, site);
    }
    const link = url.href.replaceAll(",", "%2C");
    if (!links.includes(link)) links.push(link);
  }
  return { cover: links[0], additional: links.slice(1, 21).join(",") };
}

export function metaPhotoSource(product: Photos, position: string | null) {
  if (position === null) return product.image;
  if (!/^[1-9]\d*$/.test(position)) return undefined;
  return product.gallery?.[Number(position) - 1]?.src;
}

import type { Product } from "@/data/products";

export function compareCatalogOrder(a: Product, b: Product) {
  const position = (a.catalogPosition ?? 0) - (b.catalogPosition ?? 0);
  if (position) return position;

  const publishedA = a.kind === "monitor" ? 0 : Date.parse(a.catalogPublishedAt ?? "") || 0;
  const publishedB = b.kind === "monitor" ? 0 : Date.parse(b.catalogPublishedAt ?? "") || 0;
  return publishedB - publishedA;
}

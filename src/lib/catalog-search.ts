import type { Product } from "@/data/products";

export function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

export function matchesCatalogSearch(product: Product, normalizedQuery: string) {
  const searchableText = [
    product.brand,
    product.name,
    product.description,
    product.tag,
    product.price,
    ...product.specs,
  ].join(" ");

  return normalizeSearch(searchableText).includes(normalizedQuery);
}

export function replaceCatalogQuery(query: string, resetPage = false) {
  const url = new URL(window.location.href);
  if (query.trim()) {
    url.searchParams.set("query", query);
  } else {
    url.searchParams.delete("query");
  }
  if (resetPage) url.searchParams.delete("pagina");
  window.history.replaceState(null, "", url);
}

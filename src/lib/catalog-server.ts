import "server-only";
import {localSession} from "./gestao-local-auth";
import {readLocalCatalog} from "./gestao-catalog-local";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import { cookies } from "next/headers";
import { enabled, localMode, localOwner, stockAvailability } from "./gestao-store";
import { getProductSlug, localCatalog, products, type Product } from "@/data/products";

export const adminCookie = "castro-catalog-session";
type CatalogRow = { slug: string; product: Product | { removed: true } | null; hidden: boolean };

export function catalogConfigured() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVER_KEY &&
    process.env.SUPABASE_PUBLISHABLE_KEY && process.env.CATALOG_ADMIN_USER_ID);
}

export function supabaseRequest(path: string, key: string, options: RequestInit = {}) {
  const url = process.env.SUPABASE_URL;
  if (!url || !key) throw new Error("O serviço do catálogo ainda não foi configurado.");
  const headers = new Headers(options.headers);
  headers.set("apikey", key);
  if (options.body) headers.set("Content-Type", "application/json");
  return fetch(new URL(path, url), { ...options, headers, cache: "no-store" });
}

export function catalogRequest(query = "", options?: RequestInit) {
  return supabaseRequest(`/rest/v1/catalog_overrides${query}`, process.env.SUPABASE_SERVER_KEY ?? "", options);
}

export async function authenticatedId() {
  const token = (await cookies()).get(adminCookie)?.value;
  if (localMode() && token === process.env.CASTRO_LOCAL_KEY) return localOwner;
  if (localMode() && token) return localSession(token);
  if (!token || !catalogConfigured()) return null;

  try {
    const response = await supabaseRequest("/auth/v1/user", process.env.SUPABASE_PUBLISHABLE_KEY ?? "", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) return null;
    const user = await response.json() as { id?: string; factors?: {status:string}[] };
    if(user.factors?.some(f=>f.status==="verified") && JSON.parse(Buffer.from(token.split(".")[1],"base64url").toString()).aal!=="aal2")return null;
    return user.id ?? null;
  } catch {
    return null;
  }
}

export async function isCatalogAdmin() {
  if (localMode()) return await authenticatedId() === localOwner;
  return !!process.env.CATALOG_ADMIN_USER_ID && await authenticatedId() === process.env.CATALOG_ADMIN_USER_ID;
}

// These two listings were still public when the new inventory started.
export const archivedSlugs = new Set([
  "lenovo-loq-15",
  "lenovo-notebook-3i-lenovo-i5-11-geracao-8-gb-ram-ssd-256-ssd",
]);

export const readCatalog = cache(async () => {
  if (localMode()) return readLocalCatalog();
  if (!catalogConfigured()) return localCatalog;
  const catalog = new Map(products.map((product) => [getProductSlug(product), product]));
  const hiddenProducts: Product[] = [];
  // PostgREST limits the number of rows per response.
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const response = await catalogRequest(`?select=slug,product,hidden&order=slug&limit=${pageSize}&offset=${offset}`);
    if (!response.ok) throw new Error("Não foi possível carregar o catálogo publicado.");
    const rows = await response.json() as CatalogRow[];
    for (const { slug, product, hidden } of rows) {
      if (product && "removed" in product) {
        catalog.delete(slug);
        continue;
      }
      const entry = product ?? catalog.get(slug);
      if (!entry) continue;
      if (hidden) {
        hiddenProducts.push({ ...entry, catalogSlug: slug });
        catalog.delete(slug);
      } else {
        catalog.set(slug, {
          ...entry,
          catalogSlug: slug,
          catalogPublishedAt: entry.catalogPublishedAt ?? catalog.get(slug)?.catalogPublishedAt,
        });
      }
    }
    if (rows.length < pageSize) break;
  }
  for (const slug of archivedSlugs) {
    const entry = catalog.get(slug);
    if (entry && !entry.republished) {
      hiddenProducts.push(entry);
      catalog.delete(slug);
    }
  }
  return { products: [...catalog.values()], hiddenProducts };
});

export const publicCatalogTag = "public-catalog";

export async function availableProducts(feed=false) {
  const {products}=await readCatalog();
  if(!enabled())return products;
  const stock=await stockAvailability();
  return products.flatMap(product=>{
    if(stock[getProductSlug(product)]!==false)return [product];
    if(!feed||!product.metaListing)return [];
    return [{...product,metaListing:{...product.metaListing,availability:"out of stock" as const}}];
  });
}

const getCachedPublicCatalog = unstable_cache(
  async () => {
    const { products } = await readCatalog();
    return { products };
  },
  [publicCatalogTag, "ideapad-catalog"],
  { tags: [publicCatalogTag], revalidate: 60 },
);

export const readPublicCatalog = cache(async () =>
  enabled() ? {products:await availableProducts()} : catalogConfigured() ? getCachedPublicCatalog() : { products: localCatalog.products },
);

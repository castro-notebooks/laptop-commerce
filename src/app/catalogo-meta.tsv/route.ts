import { createHash } from "node:crypto";
import { getProductSlug } from "@/data/products";
import { catalogConfigured, readCatalog } from "@/lib/catalog-server";

const columns = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand"];

function field(value: string) {
  return value.replace(/[\t\r\n]+/g, " ").trim();
}

export async function GET() {
  const siteUrl = process.env.CATALOG_SITE_URL;
  if (!siteUrl || !catalogConfigured()) return new Response("Feed ainda não configurado.", { status: 503 });
  const site = new URL(siteUrl);
  if (site.protocol !== "https:" && site.protocol !== "http:") {
    return new Response("Endereço da loja inválido.", { status: 503 });
  }

  const { products } = await readCatalog();
  const rows = products.flatMap((product) => {
    if (!product.metaListing) return [];
    const slug = getProductSlug(product);
    const originId = `castro-${createHash("sha256").update(slug).digest("hex").slice(0, 24)}`;
    const cents = Number(product.price.replace(/\D/g, ""));
    const price = `${(cents / 100).toFixed(2)} BRL`;
    const description = [product.description, ...product.specs, ...(product.details?.extraSpecs ?? [])].join(" · ");
    const photoRevision = createHash("sha256").update(product.image).digest("hex").slice(0, 12);
    const photo = product.image.startsWith("data:")
      ? `/imagens-catalogo/${slug}?v=${photoRevision}`
      : product.image;

    return [[
      originId, `${product.brand} ${product.name}`, description,
      product.metaListing.availability, product.metaListing.condition, price,
      new URL(`/produtos/${slug}`, site).href, new URL(photo, site).href, product.brand,
    ].map(field).join("\t")];
  });

  return new Response([columns.join("\t"), ...rows, ""].join("\n"), {
    headers: {
      "Content-Type": "text/tab-separated-values; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

import { createHash } from "node:crypto";
import { getProductSlug, type Product } from "@/data/products";
import { catalogConfigured, readCatalog } from "@/lib/catalog-server";

const columns = ["id", "title", "description", "availability", "condition", "price", "link", "image_link", "brand"];

function field(value: string, multiline = false) {
  const normalized = value.replace(/\r\n?/g, "\n").replace(/\t/g, " ");
  const text = multiline ? normalized : normalized.replace(/\n+/g, " ");
  return `"${text.trim().replace(/"/g, '""')}"`;
}

function describe(product: Product, title: string) {
  const details = product.details;
  const specs = [...new Set([...product.specs, ...(details?.extraSpecs ?? [])])];
  const screen = specs.filter((spec) => /^tela\b/i.test(spec));
  const other = specs.filter((spec) => !/^tela\b/i.test(spec));
  const battery = details?.battery;
  const software = details?.installedSoftware?.join(", ");
  const warranty = details?.warranty;
  const summary = product.description.trim();

  return [
    title,
    /^Especificações:\s*[•*]/iu.test(summary) ? "" : summary,
    specs.length && ["Especificações:", ...[...screen, ...other].map((spec) => `* ${spec}`)].join("\n"),
    [
      details?.condition,
      battery && `* ${/^bateria\b/i.test(battery) ? battery : "Bateria: " + battery}`,
      ...(details?.includedItems ?? []).map((item) => `* Acompanha ${item}`),
      details?.note,
    ].filter(Boolean).join("\n"),
    software && `Pronto para usar\nJá entregue com ${software.replace(/\.$/, "")}.`,
    warranty && (/^garantia\b/i.test(warranty) ? warranty : `Garantia de ${warranty}`),
    `${product.cardPayment ?? "Parcelamos no cartão em até 12x (consulte taxas)"}\n${product.price} à vista no PIX ou dinheiro`,
    "Edifício Via Import Center\nSala 208 - 1º andar\nAo lado da Feira dos Importados\n@castroinfor",
  ].filter(Boolean).join("\n\n").slice(0, 5000).trimEnd();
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
    const title = product.name.includes(product.brand) ? product.name : `${product.brand} ${product.name}`;
    const description = describe(product, title);
    const photoRevision = createHash("sha256").update(product.image).digest("hex").slice(0, 12);
    const photo = product.image.startsWith("data:")
      ? `/imagens-catalogo/${slug}?v=${photoRevision}`
      : product.image;

    return [[
      originId, title, description,
      product.metaListing.availability, product.metaListing.condition, price,
      new URL(`/produtos/${slug}`, site).href, new URL(photo, site).href, product.brand,
    ].map((value, index) => field(value, columns[index] === "description")).join("\t")];
  });

  return new Response([columns.map((column) => field(column)).join("\t"), ...rows, ""].join("\n"), {
    headers: {
      "Content-Type": "text/tab-separated-values; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

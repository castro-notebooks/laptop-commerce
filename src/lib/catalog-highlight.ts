import { getProductSlug, type Product } from "@/data/products";

const brazilDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });

export function discountRate(product: Product) {
  const price = Number(product.price.replace(/\D/g, ""));
  const previous = Number(product.previousPrice.replace(/\D/g, ""));
  return price > 0 && previous > price ? (previous - price) / previous : 0;
}

export function selectHomepageProduct(products: Product[], now = new Date()) {
  const today = brazilDate.format(now);
  const available = products.filter((product) => product.metaListing?.availability !== "out of stock");
  const highlights = available
    .filter((product) => product.homepageHighlight)
    .sort((a, b) => (b.homepageHighlight?.selectedAt ?? "").localeCompare(a.homepageHighlight?.selectedAt ?? ""));

  const scheduled = highlights.find((product) => (product.homepageHighlight?.until ?? "") >= today);
  if (scheduled) return scheduled;

  let bestDeal: Product | undefined;
  let bestRate = 0;
  for (const product of available) {
    const rate = discountRate(product);
    if (rate > bestRate) {
      bestDeal = product;
      bestRate = rate;
    }
  }

  return bestDeal ?? highlights.find((product) => product.homepageHighlight?.until === "") ??
    available.find((product) => getProductSlug(product) === "lenovo-loq-15") ?? available[0];
}

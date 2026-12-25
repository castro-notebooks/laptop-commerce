import "server-only";
import { getProductSlug, type Product } from "@/data/products";
import { actorFor, operate, unlinked, type CatalogUnit } from "./gestao";
import { enabled, load, save, ownerId } from "./gestao-store";

export function catalogUnit(p: Product): CatalogUnit {
  return {
    sku: getProductSlug(p),
    name: p.name,
    brand: p.brand,
    group: p.kind === "monitor" ? "Monitor" : "Notebook",
    price: Number(p.price.replace(/\D/g, "")),
    specs: [...p.specs, ...(p.details?.extraSpecs ?? [])].join("\n"),
    battery: p.details?.battery,
    condition: p.details?.condition,
    warranty: p.details?.warranty,
    accessories: p.details?.includedItems?.join(", "),
  };
}

// Only called after the owner has published a new listing.
export async function registerListing(product: Product, slug: string) {
  if (!enabled() || product.metaListing?.availability === "out of stock")
    return null;
  try {
    const state = await load();
    if (!unlinked(state.rows, slug)) return null;
    const actor = actorFor(state.rows, ownerId(), ownerId())!;
    await save(
      operate(state, actor, "importar", {}, crypto.randomUUID(), new Date(), [
        catalogUnit({ ...product, catalogSlug: slug }),
      ]),
    );
    return null;
  } catch {
    return "Anúncio salvo, mas a entrada no estoque falhou. Use Estoque → Importar do catálogo.";
  }
}

import "server-only";
import {
  mkdir,
  open,
  readFile,
  rename,
  unlink,
  writeFile,
} from "node:fs/promises";
import { join } from "node:path";
import { getProductSlug, localCatalog, type Product } from "@/data/products";
import { compareCatalogOrder } from "./catalog-order";
import { directory, localMode } from "./gestao-store";

export async function readLocalCatalog(): Promise<typeof localCatalog> {
  if (!localMode()) throw new Error("Modo local desativado");
  try {
    return JSON.parse(
      await readFile(join(directory(), "catalog.json"), "utf8"),
    );
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return structuredClone(localCatalog);
    throw error;
  }
}

async function updateLocalCatalog(update: (catalog: typeof localCatalog) => void) {
  if (!localMode()) throw new Error("Modo local desativado");
  const root = directory();
  await mkdir(root, { recursive: true });
  const lock = join(root, "catalog.lock");
  const handle = await open(lock, "wx");
  try {
    const catalog = await readLocalCatalog();
    update(catalog);
    const tmp = join(root, "catalog.tmp");
    await writeFile(tmp, JSON.stringify(catalog));
    await rename(tmp, join(root, "catalog.json"));
  } finally {
    await handle.close();
    await unlink(lock);
  }
}

export async function moveLocalCatalogProduct(slug: string, position: number) {
  await updateLocalCatalog(({ products }) => {
    const ordered = [...products].sort(compareCatalogOrder);
    const index = ordered.findIndex((product) => getProductSlug(product) === slug);
    if (index < 0 || position < 1 || position > ordered.length) {
      throw new Error("Posição indisponível.");
    }
    const [product] = ordered.splice(index, 1);
    ordered.splice(position - 1, 0, product);
    ordered.forEach((item, index) => { item.catalogPosition = index + 1; });
  });
}

export async function editLocalCatalog(
  slug: string,
  action: "edit" | "create" | "hide" | "restore" | "delete",
  product?: Product,
) {
  await updateLocalCatalog((catalog) => {
    const { products, hiddenProducts } = catalog;
    const matches = (item: Product) => getProductSlug(item) === slug;
    const source =
      action === "restore" ||
      (action === "delete" && hiddenProducts.some(matches))
        ? hiddenProducts
        : products;
    const index = source.findIndex(matches);
    if (
      action === "create"
        ? index >= 0 || hiddenProducts.some(matches)
        : index < 0
    )
      throw new Error("Catálogo alterado");
    if (product) {
      const entry = { ...product, catalogSlug: slug };
      if (index < 0) products.push(entry);
      else products[index] = { ...entry, catalogPosition: products[index].catalogPosition };
    } else {
      const [entry] = source.splice(index, 1);
      if (action === "restore") {
        const lastPosition = products.reduce((last, item) => Math.max(last, item.catalogPosition ?? 0), 0);
        if (lastPosition) entry.catalogPosition = lastPosition + 1;
        products.push(entry);
      }
      if (action === "hide") hiddenProducts.push(entry);
    }
  });
}

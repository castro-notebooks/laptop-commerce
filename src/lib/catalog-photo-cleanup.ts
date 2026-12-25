import "server-only";
import { products } from "@/data/products";
import { backend } from "./gestao-store";
import { catalogPhotoKeyFromUrl, cleanRemovedCatalogPhotos } from "./catalog-photo-storage";

export async function retryCatalogPhotoCleanup() {
  const retainedKeys = new Set(products.flatMap(({ image, gallery }) => [
    image, ...(gallery ?? []).flatMap(({ src, thumbnailSrc }) => [src, thumbnailSrc]),
  ]).map(catalogPhotoKeyFromUrl).filter((key): key is string => key !== undefined));
  try {
    await cleanRemovedCatalogPhotos(backend(), [...retainedKeys]);
  } catch {
    console.error("A limpeza de fotos do catálogo será repetida no próximo acesso do lojista.");
  }
}

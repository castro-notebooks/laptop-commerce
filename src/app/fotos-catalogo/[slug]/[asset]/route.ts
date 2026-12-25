import { catalogPhotoKey, serveCatalogPhoto } from "@/lib/catalog-photo-storage";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string; asset: string }> }) {
  const { slug, asset } = await params;
  const key = catalogPhotoKey(slug, asset);
  if (!key) return new Response(null, { status: 404 });
  return serveCatalogPhoto(key, "public, max-age=31536000, immutable");
}

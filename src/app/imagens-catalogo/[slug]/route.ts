import { catalogConfigured, catalogRequest, readCatalog } from "@/lib/catalog-server";
import { getProductSlug, type Product } from "@/data/products";
import { localMode } from "@/lib/gestao-store";
import { metaPhotoSource } from "@/lib/meta-photos";
import { catalogPhotoKeyFromUrl, serveCatalogPhoto } from "@/lib/catalog-photo-storage";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,130}$/.test(slug) || (!localMode() && !catalogConfigured())) {
    return new Response(null, { status: 404 });
  }

  let product: Product | null | undefined;
  if (localMode()) {
    product = (await readCatalog()).products.find(p => getProductSlug(p) === slug);
  } else {
    const response = await catalogRequest(`?slug=eq.${slug}&hidden=eq.false&select=product&limit=1`);
    if (!response.ok) return new Response(null, { status: 502 });
    const [row] = await response.json() as { product: Product | null }[];
    product = row?.product;
  }
  const source = product?.metaListing && metaPhotoSource(product, new URL(request.url).searchParams.get("foto"));
  const storedKey = source ? catalogPhotoKeyFromUrl(source) : undefined;
  if (storedKey) return serveCatalogPhoto(storedKey, "public, max-age=300");
  const photo = source && /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(source);
  if (!photo) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(Buffer.from(photo[2], "base64")), {
    headers: {
      "Content-Type": photo[1],
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300",
    },
  });
}

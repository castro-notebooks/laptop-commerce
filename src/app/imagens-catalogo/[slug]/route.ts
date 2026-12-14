import { catalogConfigured, catalogRequest } from "@/lib/catalog-server";
import type { Product } from "@/data/products";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!/^[a-z0-9-]{1,130}$/.test(slug) || !catalogConfigured()) {
    return new Response(null, { status: 404 });
  }

  const response = await catalogRequest(`?slug=eq.${slug}&hidden=eq.false&select=product&limit=1`);
  if (!response.ok) return new Response(null, { status: 502 });

  const [row] = await response.json() as { product: Product | null }[];
  const photo = row?.product?.metaListing && /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(row.product.image);
  if (!photo) return new Response(null, { status: 404 });

  return new Response(new Uint8Array(Buffer.from(photo[2], "base64")), {
    headers: {
      "Content-Type": photo[1],
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "public, max-age=300",
    },
  });
}

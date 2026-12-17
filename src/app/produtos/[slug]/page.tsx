import { ProductDetails } from "@/components/catalog/product-details";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getProductSlug } from "@/data/products";
import { readPublicCatalog } from "@/lib/catalog-server";

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await readPublicCatalog();
  const product = products.find((item) => getProductSlug(item) === slug);

  if (!product) {
    return { title: "Produto | Castro Notebooks" };
  }

  return {
    title: `${product.brand} ${product.name} | Castro Notebooks`,
    description: product.description,
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;

  return (
    <>
      <SiteHeader />
      <ProductDetails slug={slug} />
      <SiteFooter />
    </>
  );
}

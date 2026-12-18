import Image from "next/image";
import Link from "next/link";
import { getProductSlug } from "@/data/products";
import { discountRate, selectHomepageProduct } from "@/lib/catalog-highlight";
import { readPublicCatalog } from "@/lib/catalog-server";

const angledHomepagePhotos = new Set([
  "/images/product-gallery/acer-aspire-3-02.jpg",
  "/images/product-gallery/alienware-aurora-16-05.jpg",
  "/images/product-gallery/apple-macbook-air-m2-2022-06.jpg",
  "/images/product-gallery/asus-rog-strix-02.jpg",
  "/images/product-gallery/lenovo-3-slim-i5-02.jpg",
  "/images/product-gallery/lenovo-ideapad-3-ryzen-5-02.jpg",
]);

export async function HeroSection() {
  const { products } = await readPublicCatalog();
  const featured = selectHomepageProduct(products);
  const isDeal = featured ? discountRate(featured) > 0 : false;
  const angledPhoto = isDeal ? featured?.gallery.find(({ src }) => angledHomepagePhotos.has(src)) : undefined;

  return (
    <section className="hero">
      <div className="hero-art" aria-hidden="true" />
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> Castro Notebooks</div>
        <h1>Mais tecnologia.<br /><span>Mais possibilidades.</span></h1>
        <p>
          Notebooks selecionados para estudar, trabalhar e criar. Escolha o seu
          e tire suas dúvidas direto com a gente.
        </p>
        <div className="hero-actions">
          <a className="button hero-catalog-link" href="#catalogo">Explorar notebooks <span aria-hidden="true">↓</span></a>
        </div>
      </div>
      {featured && (
        <div className="hero-featured">
          <Image
            className="hero-featured-photo"
            src={angledPhoto?.src ?? featured.image}
            alt=""
            width={angledPhoto?.width ?? featured.imageDimensions.width}
            height={angledPhoto?.height ?? featured.imageDimensions.height}
            sizes="64px"
          />
          <div className="hero-featured-info">
            <span className="eyebrow">{isDeal ? "Oferta em destaque" : "Notebook em destaque"}</span>
            <strong>{featured.brand} {featured.name}</strong>
            <div className="hero-featured-price">
              <span className="product-price">{featured.price}</span>
              {isDeal && <del className="product-previous-price">{featured.previousPrice}</del>}
            </div>
          </div>
          <Link className="button hero-featured-link" href={`/produtos/${getProductSlug(featured)}`} prefetch>
            {isDeal ? "Ver oferta" : "Ver notebook"} <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </section>
  );
}

"use client";

import Link from "next/link";
import { ProductCard } from "@/components/catalog/product-card";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductPurchaseActions } from "@/components/catalog/product-purchase-actions";
import { ProductReviews } from "@/components/catalog/product-reviews";
import { getProductSlug } from "@/data/products";
import { useCatalog } from "@/lib/catalog-context";
import { WHATSAPP_CATALOG_URL } from "@/lib/whatsapp";

export function ProductDetails({ slug }: { slug: string }) {
  const { products } = useCatalog();
  const product = products.find((item) => getProductSlug(item) === slug);

  if (!product) {
    return (
      <main className="product-detail-page">
        <div className="product-detail-shell">
          <h1>Produto indisponível</h1>
          <Link className="product-detail-back" href="/#catalogo">← Voltar ao catálogo</Link>
        </div>
      </main>
    );
  }

  const specifications = [
    ...new Set([...product.specs, ...(product.details?.extraSpecs ?? [])]),
  ];
  const details = product.details;
  const hasFacts = details && (details.condition || details.battery || details.includedItems?.length ||
    details.installedSoftware?.length || details.warranty || details.note);
  const kind = product.kind ?? "notebook";
  const priceInCents = (price: string) => Number(price.replace(/\D/g, ""));
  const currentPrice = priceInCents(product.price);
  const relatedProducts = products
    .filter((candidate) =>
      candidate !== product && (candidate.kind ?? "notebook") === kind &&
      candidate.category.some((category) => product.category.includes(category)),
    )
    .sort((first, second) =>
      Math.abs(priceInCents(first.price) - currentPrice) - Math.abs(priceInCents(second.price) - currentPrice),
    )
    .slice(0, 4);

  return (
  <main className="product-detail-page">
    <div className="product-detail-shell">
      <Link className="product-detail-back" href="/#catalogo">
        <span aria-hidden="true">←</span> Voltar ao catálogo
      </Link>

      <div className="product-detail-hero">
        <ProductGallery
          key={slug}
          brand={product.brand}
          name={product.name}
          tag={product.tag}
          images={product.gallery}
        />

        <div className="product-detail-summary">
          <span className="product-brand">{product.brand}</span>
          <h1>{product.name}</h1>
          <p className="product-detail-description">
            {product.description.replace(/(^|[^\S\r\n])[•*][^\S\r\n]+/gm, (marker, before: string) =>
              before ? "\n• " : marker.replace("*", "•"),
            )}
          </p>
          <div className="product-detail-price">
            <span>
              <small>Preço atual</small>
              <strong>{product.price}</strong>
            </span>
            {product.previousPrice && <del>{product.previousPrice}</del>}
          </div>
          <ProductPurchaseActions product={product} layout="detail" />
          <p className="product-detail-price-note">
            Confirme preço e disponibilidade diretamente com a loja.
          </p>
        </div>
      </div>

      <div className={hasFacts ? "product-detail-panels" : "product-detail-panels has-single-panel"}>
        <section className="product-detail-panel">
          <h2>Especificações</h2>
          <ul className="product-detail-specs">
            {specifications.map((spec) => <li key={spec}>{spec}</li>)}
          </ul>
        </section>

        {details && Boolean(hasFacts) && (
          <section className="product-detail-panel">
            <h2>Sobre este {kind}</h2>
            <ul className="product-detail-facts">
              {details.condition && (
                <li><strong>Condição</strong><span>{details.condition}</span></li>
              )}
              {details.battery && (
                <li><strong>Bateria</strong><span>{details.battery}</span></li>
              )}
              {details.includedItems?.map((item) => (
                <li key={item}><strong>Incluso</strong><span>{item}</span></li>
              ))}
              {details.installedSoftware?.map((software) => (
                <li key={software}><strong>Programas</strong><span>{software}</span></li>
              ))}
              {details.warranty && (
                <li><strong>Garantia</strong><span>{details.warranty}</span></li>
              )}
              {details.note && (
                <li><strong>Destaque</strong><span>{details.note}</span></li>
              )}
            </ul>
          </section>
        )}
      </div>

      <ProductReviews productName={`${product.brand} ${product.name}`} />

      <section className="product-detail-purchase">
        <div>
          <h2>Compra e atendimento</h2>
          <p>{product.cardPayment ?? "Parcelamento em até 12x no cartão (consulte taxas)"}.</p>
          <p>Para pagamento via PIX ou dinheiro, confirme o valor atualizado com a loja.</p>
          <p>
            Edifício Via Import Center, 1º andar, sala 208, ao lado da Feira dos Importados.
          </p>
          <span>@castroinfor</span>
        </div>
        <a
          className="product-detail-catalog-link"
          href={WHATSAPP_CATALOG_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver catálogo no WhatsApp <span aria-hidden="true">↗</span>
        </a>
      </section>

      {relatedProducts.length > 0 && (
        <section className="related-products" aria-labelledby="related-title">
          <h2 id="related-title">{kind === "monitor" ? "Monitores parecidos" : "Notebooks parecidos"}</h2>
          <div className="product-grid">
            {relatedProducts.map((candidate) => (
              <ProductCard key={getProductSlug(candidate)} product={candidate} />
            ))}
          </div>
        </section>
      )}
    </div>
  </main>
  );
}

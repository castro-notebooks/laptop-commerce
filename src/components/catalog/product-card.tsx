import Image from "next/image";
import Link from "next/link";
import { getProductSlug, type Product } from "@/data/products";
import { ProductPurchaseActions } from "@/components/catalog/product-purchase-actions";

type ProductCardProps = {
  product: Product;
};

export function ProductCard({ product }: ProductCardProps) {
  const productUrl = `/produtos/${getProductSlug(product)}`;
  const graphicsIndex = product.specs.findIndex((spec) =>
    /\b(?:GeForce|RTX|GTX|Radeon|Intel Arc)\b/i.test(spec),
  );

  return (
    <article className="product-card">
      <Link
        className="product-card-link"
        href={productUrl}
        prefetch
        aria-label={`Ver detalhes de ${product.brand} ${product.name}`}
      >
        <div className="product-image-wrap">
          <Image
            className="product-image"
            src={product.image}
            alt={product.imageAlt}
            width={product.imageDimensions.width}
            height={product.imageDimensions.height}
            sizes="(max-width: 900px) 45vw, (max-width: 1565px) 23vw, 345px"
          />
          <span className="product-tag">{product.tag}</span>
        </div>
        <div className="product-info product-card-content">
          <span className="product-brand">{product.brand}</span>
          <h3 className="product-name">{product.name}</h3>
          <p className="product-description">{product.description}</p>
          <div className="spec-list">
            {product.specs.map((spec, index) => (
              <span
                className={index < 3 || index === graphicsIndex ? "spec-chip spec-chip-featured" : "spec-chip"}
                key={spec}
              >
                {spec}
              </span>
            ))}
          </div>
          <span className="product-details-hint">
            Ver detalhes <span aria-hidden="true">→</span>
          </span>
        </div>
      </Link>
      <div className="product-info product-card-footer">
        <div className="product-bottom">
          <div className="product-card-price">
            <span className="price-label">{product.kind === "monitor" ? "À vista" : "A partir de"}</span>
            <strong className="product-price">{product.price}</strong>
            {product.previousPrice && <del className="product-previous-price">{product.previousPrice}</del>}
          </div>
          <ProductPurchaseActions product={product} layout="card" />
        </div>
      </div>
    </article>
  );
}

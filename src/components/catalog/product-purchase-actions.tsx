"use client";

import { useCart } from "@/components/cart/cart-provider";
import {
  ShoppingCartIcon,
  WhatsAppIcon,
} from "@/components/icons/site-icons";
import type { Product } from "@/data/products";
import { getWhatsAppMessageUrl } from "@/lib/whatsapp";

type ProductPurchaseActionsProps = {
  product: Product;
  layout: "card" | "detail";
};

export function ProductPurchaseActions({
  product,
  layout,
}: ProductPurchaseActionsProps) {
  const { addItem } = useCart();
  if (product.metaListing?.availability === "out of stock") {
    return <p className="product-unavailable">Produto indisponível</p>;
  }
  const message = `Olá! Quero comprar o ${product.brand} ${product.name} (${product.price}). Pode confirmar a disponibilidade?`;
  const whatsappUrl = getWhatsAppMessageUrl(message);

  return (
    <div className={`product-purchase-actions product-purchase-actions-${layout}`}>
      {whatsappUrl ? (
        <a
          className="button product-purchase-button product-purchase-button-primary"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <WhatsAppIcon inverted />
          Comprar pelo WhatsApp
        </a>
      ) : (
        <p className="product-detail-contact-error" role="alert">
          O contato pelo WhatsApp não está configurado no momento.
        </p>
      )}
      <button
        className="button product-purchase-button product-purchase-button-secondary"
        type="button"
        onClick={() => addItem(product)}
      >
        <ShoppingCartIcon />
        Adicionar ao carrinho
      </button>
    </div>
  );
}

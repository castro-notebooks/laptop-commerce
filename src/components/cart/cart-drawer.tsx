"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useCart } from "@/components/cart/cart-provider";
import { CloseIcon, ShoppingCartIcon } from "@/components/icons/site-icons";
import { getProductSlug } from "@/data/products";
import { getWhatsAppMessageUrl } from "@/lib/whatsapp";

function getPriceInCents(price: string) {
  const digits = price.replace(/\D/g, "");
  const cents = Number(digits);
  if (!digits || !Number.isSafeInteger(cents)) {
    throw new Error(`Preço inválido no carrinho: ${price}`);
  }
  return cents;
}

function formatPrice(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

export function CartDrawer() {
  const {
    items,
    addedProduct,
    isOpen,
    storageError,
    closeCart,
    clearCart,
    removeItem,
    updateQuantity,
  } = useCart();
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const totalInCents = useMemo(
    () =>
      items.reduce(
        (total, item) => total + getPriceInCents(item.product.price) * item.quantity,
        0,
      ),
    [items],
  );

  const checkoutUrl = useMemo(() => {
    if (items.length === 0) return null;

    const orderLines = items.map(
      ({ product, quantity }) =>
        `• ${product.brand} ${product.name} — ${quantity}x ${product.price}`,
    );
    const message = [
      "Olá! Gostaria de finalizar este pedido:",
      "",
      ...orderLines,
      "",
      `Total: ${formatPrice(totalInCents)}`,
      "",
      "Pode confirmar a disponibilidade e as condições de pagamento?",
    ].join("\n");

    return getWhatsAppMessageUrl(message);
  }, [items, totalInCents]);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const previousFocus = document.activeElement;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeCart();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeCart, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="cart-layer">
      <button
        className="cart-backdrop"
        type="button"
        aria-label="Fechar carrinho"
        onClick={closeCart}
      />
      <aside
        className="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        tabIndex={-1}
      >
        <header className="cart-drawer-header">
          <div>
            <span className="cart-drawer-eyebrow">
              <ShoppingCartIcon /> Seu pedido
            </span>
            <h2 id="cart-title">Carrinho</h2>
          </div>
          <button
            ref={closeButtonRef}
            className="cart-close-button"
            type="button"
            aria-label="Fechar carrinho"
            onClick={closeCart}
          >
            <CloseIcon />
          </button>
        </header>

        <div role="status">
          {addedProduct && <p className="cart-confirmation">✓ {addedProduct} adicionado ao carrinho.</p>}
        </div>

        {storageError && (
          <p className="cart-storage-error" role="alert">
            {storageError} Os itens adicionados continuam disponíveis enquanto esta página estiver aberta.
          </p>
        )}

        {items.length > 0 ? (
          <>
            <div className="cart-items">
              {items.map(({ product, quantity }) => {
                const slug = getProductSlug(product);

                return (
                  <article className="cart-item" key={slug}>
                    <Link href={`/produtos/${slug}`} onClick={closeCart} aria-label={`Ver ${product.name}`}>
                      <Image
                        className="cart-item-image"
                        src={product.image}
                        alt=""
                        width={product.imageDimensions.width}
                        height={product.imageDimensions.height}
                        sizes="60px"
                      />
                    </Link>
                    <div className="cart-item-info">
                      <span className="cart-item-brand">{product.brand}</span>
                      <h3>{product.name}</h3>
                      <span className="cart-item-price">{product.price}</span>
                    </div>
                    <div className="cart-item-actions">
                      <div
                        className="cart-quantity-control"
                        role="group"
                        aria-label={`Quantidade de ${product.name}`}
                      >
                        <button
                          type="button"
                          aria-label={`Diminuir quantidade de ${product.name}`}
                          onClick={() => updateQuantity(slug, quantity - 1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{quantity}</span>
                        <button
                          type="button"
                          aria-label={`Aumentar quantidade de ${product.name}`}
                          onClick={() => updateQuantity(slug, quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <button
                        className="cart-remove-button"
                        type="button"
                        onClick={() => removeItem(slug)}
                      >
                        Remover
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <footer className="cart-drawer-footer">
              <div className="cart-total">
                <span>Total estimado</span>
                <strong>{formatPrice(totalInCents)}</strong>
              </div>
              {checkoutUrl ? (
                <a
                  className="button cart-checkout-button"
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Finalizar pelo WhatsApp
                </a>
              ) : (
                <p className="cart-storage-error" role="alert">
                  O contato pelo WhatsApp não está disponível no momento.
                </p>
              )}
              <button
                className="cart-clear-button"
                type="button"
                onClick={clearCart}
              >
                Limpar carrinho
              </button>
            </footer>
          </>
        ) : (
          <div className="cart-empty">
            <p>Seu carrinho está vazio.</p>
            <Link href="/#catalogo" onClick={closeCart}>
              Ver produtos
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";
import { getProductSlug, type Product } from "@/data/products";

import { useCatalog } from "@/lib/catalog-context";

type CartLine = {
  product: Product;
  quantity: number;
};

type StoredCartLine = {
  slug: string;
  quantity: number;
};

type CartSnapshot = {
  raw: string;
  storageError: string | null;
};

type CartContextValue = {
  items: CartLine[];
  itemCount: number;
  isOpen: boolean;
  addedProduct: string | null;
  storageError: string | null;
  addItem: (product: Product) => void;
  updateQuantity: (slug: string, quantity: number) => void;
  removeItem: (slug: string) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
};

const CART_STORAGE_KEY = "castro-notebooks-cart";
const EMPTY_SNAPSHOT: CartSnapshot = { raw: "[]", storageError: null };
const CartContext = createContext<CartContextValue | null>(null);
const cartSubscribers = new Set<() => void>();
let currentSnapshot = EMPTY_SNAPSHOT;

function isStoredCartLine(value: unknown): value is StoredCartLine {
  return (
    typeof value === "object" &&
    value !== null &&
    "slug" in value &&
    typeof value.slug === "string" &&
    "quantity" in value &&
    typeof value.quantity === "number" &&
    Number.isSafeInteger(value.quantity) &&
    value.quantity > 0
  );
}

function isStoredCart(value: unknown): value is StoredCartLine[] {
  return Array.isArray(value) && value.every(isStoredCartLine);
}

function getCartSnapshot() {
  if (typeof window === "undefined") return EMPTY_SNAPSHOT;
  if (currentSnapshot.storageError) return currentSnapshot;

  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]";
    if (raw !== currentSnapshot.raw) {
      currentSnapshot = { raw, storageError: null };
    }
  } catch (error) {
    console.error("Não foi possível ler o carrinho salvo.", error);
    currentSnapshot = {
      ...currentSnapshot,
      storageError: "Não foi possível acessar o armazenamento deste navegador.",
    };
  }

  return currentSnapshot;
}

function subscribeToCart(onChange: () => void) {
  cartSubscribers.add(onChange);
  window.addEventListener("storage", onChange);

  return () => {
    cartSubscribers.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function saveCart(items: CartLine[]) {
  const raw = JSON.stringify(
    items.map(({ product, quantity }) => ({
      slug: getProductSlug(product),
      quantity,
    })),
  );
  currentSnapshot = { raw, storageError: null };

  try {
    window.localStorage.setItem(CART_STORAGE_KEY, raw);
  } catch (error) {
    console.error("Não foi possível salvar o carrinho.", error);
    currentSnapshot = {
      raw,
      storageError: "Não foi possível salvar o carrinho neste navegador.",
    };
  }

  cartSubscribers.forEach((subscriber) => subscriber());
}

function parseCart(raw: string, products: Product[]) {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredCart(parsed)) {
      throw new Error("Os dados salvos do carrinho têm um formato inválido.");
    }

    const items = parsed.flatMap((line) => {
      const product = products.find(
        (candidate) => getProductSlug(candidate) === line.slug,
      );
      return product && product.metaListing?.availability !== "out of stock" ? [{ product, quantity: line.quantity }] : [];
    });

    return { items, error: null };
  } catch (error) {
    console.error("Não foi possível interpretar o carrinho salvo.", error);
    return {
      items: [],
      error: "Os dados salvos do carrinho não puderam ser interpretados.",
    };
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const snapshot = useSyncExternalStore(
    subscribeToCart,
    getCartSnapshot,
    () => EMPTY_SNAPSHOT,
  );
  const { products } = useCatalog();
  const parsedCart = useMemo(() => parseCart(snapshot.raw, products), [snapshot.raw, products]);
  const [isOpen, setIsOpen] = useState(false);
  const [addedProduct, setAddedProduct] = useState<string | null>(null);

  const addItem = useCallback((product: Product) => {
    const currentItems = parseCart(getCartSnapshot().raw, products).items;
    const slug = getProductSlug(product);
    const existingItem = currentItems.find(
      (item) => getProductSlug(item.product) === slug,
    );
    const nextItems = existingItem
      ? currentItems.map((item) =>
          getProductSlug(item.product) === slug
            ? { ...item, quantity: item.quantity + 1 }
            : item,
        )
      : [...currentItems, { product, quantity: 1 }];

    saveCart(nextItems);
    setAddedProduct(product.name);
    setIsOpen(true);
  }, [products]);

  const removeItem = useCallback((slug: string) => {
    const currentItems = parseCart(getCartSnapshot().raw, products).items;
    saveCart(
      currentItems.filter((item) => getProductSlug(item.product) !== slug),
    );
  }, [products]);

  const updateQuantity = useCallback(
    (slug: string, quantity: number) => {
      if (quantity < 1) {
        removeItem(slug);
        return;
      }

      const currentItems = parseCart(getCartSnapshot().raw, products).items;
      saveCart(
        currentItems.map((item) =>
          getProductSlug(item.product) === slug
            ? { ...item, quantity }
            : item,
        ),
      );
    },
    [products, removeItem],
  );

  const clearCart = useCallback(() => saveCart([]), []);
  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => {
    setIsOpen(false);
    setAddedProduct(null);
  }, []);
  const itemCount = useMemo(
    () => parsedCart.items.reduce((count, item) => count + item.quantity, 0),
    [parsedCart.items],
  );

  const value = useMemo(
    () => ({
      items: parsedCart.items,
      itemCount,
      isOpen,
      addedProduct,
      storageError: snapshot.storageError ?? parsedCart.error,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      openCart,
      closeCart,
    }),
    [
      addItem,
      addedProduct,
      clearCart,
      closeCart,
      isOpen,
      itemCount,
      openCart,
      parsedCart,
      removeItem,
      snapshot.storageError,
      updateQuantity,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart precisa ser usado dentro de CartProvider.");
  }
  return context;
}

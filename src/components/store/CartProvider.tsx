"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  priceIdr: number;
  stockQty: number;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalPriceIdr: number;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
}

const STORAGE_KEY = "ghani_store_cart";
const CART_EVENT = "ghani-cart-change";

const CartContext = createContext<CartContextValue | null>(null);

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CART_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CART_EVENT, callback);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function getServerSnapshot(): string {
  return "[]";
}

function writeCart(nextItems: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    window.dispatchEvent(new Event(CART_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const rawCart = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const items = useMemo<CartItem[]>(() => {
    try {
      const parsed = JSON.parse(rawCart) as CartItem[];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [rawCart]);

  const addItem = useCallback(
    (newItem: Omit<CartItem, "quantity">, quantity = 1) => {
      if (newItem.stockQty <= 0 || quantity <= 0) return;

      const existing = items.find((i) => i.productId === newItem.productId);
      const nextItems = existing
        ? items.map((i) =>
            i.productId === newItem.productId
              ? {
                  ...i,
                  ...newItem,
                  quantity: Math.min(i.quantity + quantity, newItem.stockQty),
                }
              : i
          )
        : [
            ...items,
            {
              ...newItem,
              quantity: Math.min(quantity, newItem.stockQty),
            },
          ];

      writeCart(nextItems);
    },
    [items]
  );

  const removeItem = useCallback(
    (productId: string) => {
      writeCart(items.filter((item) => item.productId !== productId));
    },
    [items]
  );

  const updateQuantity = useCallback(
    (productId: string, quantity: number) => {
      if (quantity <= 0) {
        removeItem(productId);
        return;
      }

      writeCart(
        items.map((item) =>
          item.productId === productId
            ? { ...item, quantity: Math.min(quantity, item.stockQty) }
            : item
        )
      );
    },
    [items, removeItem]
  );

  const clearCart = useCallback(() => {
    writeCart([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const totalPriceIdr = useMemo(
    () => items.reduce((sum, item) => sum + item.priceIdr * item.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalItems,
        totalPriceIdr,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return ctx;
}

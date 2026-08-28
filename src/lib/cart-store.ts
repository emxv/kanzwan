"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Currency } from "./currency";
import { MAX_CART_ITEMS } from "./cart-limits";

/** Egypt/EGP is the site's default market — see src/lib/delivery.ts. */
const DEFAULT_CURRENCY: Currency = "EGP";

export interface CartItem {
  /** Namespaced product id: a DB cuid, or a static "default-*" id. */
  refId: string;
  nameAr: string;
  nameEn: string;
  image: string | null;
  unitPriceSar: number;
  quantity: number;
  /** Stock known at the time the item was added; caps client-side increments. */
  stockQuantity: number;
}

interface CartState {
  items: CartItem[];
  currency: Currency;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (refId: string) => void;
  setQuantity: (refId: string, quantity: number) => void;
  clear: () => void;
  setCurrency: (currency: Currency) => void;
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      currency: DEFAULT_CURRENCY,

      addItem: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => i.refId === item.refId);
          const otherItemsTotal = state.items
            .filter((i) => i.refId !== item.refId)
            .reduce((sum, i) => sum + i.quantity, 0);
          const roomLeft = Math.max(0, MAX_CART_ITEMS - otherItemsTotal);

          if (existing) {
            const nextQty = Math.min(existing.quantity + quantity, existing.stockQuantity, roomLeft);
            return {
              items: state.items.map((i) =>
                i.refId === item.refId ? { ...i, quantity: nextQty } : i,
              ),
            };
          }
          const nextQty = Math.min(quantity, item.stockQuantity, roomLeft);
          if (nextQty <= 0) return state;
          return { items: [...state.items, { ...item, quantity: nextQty }] };
        }),

      removeItem: (refId) =>
        set((state) => ({
          items: state.items.filter((i) => i.refId !== refId),
        })),

      setQuantity: (refId, quantity) =>
        set((state) => {
          const otherItemsTotal = state.items
            .filter((i) => i.refId !== refId)
            .reduce((sum, i) => sum + i.quantity, 0);
          const roomLeft = Math.max(0, MAX_CART_ITEMS - otherItemsTotal);
          return {
            items: state.items
              .map((i) =>
                i.refId === refId
                  ? { ...i, quantity: Math.max(0, Math.min(quantity, i.stockQuantity, roomLeft)) }
                  : i,
              )
              .filter((i) => i.quantity > 0),
          };
        }),

      clear: () => set({ items: [] }),

      setCurrency: (currency) => set({ currency }),
    }),
    {
      name: "kanzwan-cart",
      partialize: (state) => ({ items: state.items, currency: state.currency }),
    },
  ),
);

export function cartSubtotalSar(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.unitPriceSar * item.quantity, 0);
}

export function cartTotalQuantity(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

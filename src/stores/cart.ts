"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/lib/commerce/schema";
export interface CartItem {
  key: string;
  productId: string;
  sku: string;
  slug: string;
  name: string;
  image: string;
  price_cents: number;
  quantity: number;
}
export interface CartState {
  items: CartItem[];
  isOpen: boolean;
  addItem: (product: Product, quantity?: number) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}
export const makeCartKey = (productId: string, sku: string) =>
  `${productId}::${sku}`;
export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      isOpen: false,
      addItem: (p, quantity = 1) =>
        set((state) => {
          const key = makeCartKey(p.id, p.sku),
            existing = state.items.find((i) => i.key === key);
          const qty = Number.isFinite(quantity)
            ? Math.min(100, Math.max(1, Math.floor(quantity)))
            : 1;
          return {
            items: existing
              ? state.items.map((i) =>
                  i.key === key
                    ? { ...i, quantity: Math.min(100, i.quantity + qty) }
                    : i,
                )
              : [
                  ...state.items,
                  {
                    key,
                    productId: p.id,
                    sku: p.sku,
                    slug: p.slug,
                    name: p.name,
                    image: p.media.thumbnail,
                    price_cents: p.price_cents,
                    quantity: qty,
                  },
                ],
            isOpen: true,
          };
        }),
      removeItem: (key) =>
        set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      updateQuantity: (key, quantity) =>
        set((s) => ({
          items:
            quantity <= 0
              ? s.items.filter((i) => i.key !== key)
              : s.items.map((i) =>
                  i.key === key
                    ? {
                        ...i,
                        quantity: Math.min(
                          100,
                          Math.max(1, Math.floor(quantity) || 1),
                        ),
                      }
                    : i,
                ),
        })),
      clear: () => set({ items: [] }),
      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
    }),
    { name: "verdant-cart-v2", partialize: (s) => ({ items: s.items }) },
  ),
);
export const selectItemCount = (s: CartState) =>
  s.items.reduce((sum, i) => sum + i.quantity, 0);
export const selectSubtotal = (s: CartState) =>
  s.items.reduce((sum, i) => sum + i.price_cents * i.quantity, 0);

'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  CartItem,
  ConfigurationSnapshot,
  MattressConfiguration,
} from '@/types/domain';
import { STORAGE_KEYS } from '@/services/storage';
import { mergeOrAddCartItem } from './cart-utils';

interface CartState {
  items: CartItem[];
  promoCode: string;
  discountMinor: number;
  isDrawerOpen: boolean;
  hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (item: CartItem) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  updateItemConfiguration: (
    itemId: string,
    configuration: MattressConfiguration,
    snapshot: ConfigurationSnapshot,
    unitPriceMinor: number
  ) => void;
  removeItem: (itemId: string) => void;
  clearCart: () => void;
  applyPromoPlaceholder: (code: string) => { applied: boolean; message: string };
}

export const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      promoCode: '',
      discountMinor: 0,
      isDrawerOpen: false,
      hasHydrated: false,
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      openDrawer: () => set({ isDrawerOpen: true }),
      closeDrawer: () => set({ isDrawerOpen: false }),
      addItem: (incoming) =>
        set((state) => ({
          items: mergeOrAddCartItem(state.items, incoming),
        })),
      updateQuantity: (itemId, quantity) =>
        set((state) => {
          if (quantity <= 0) {
            return { items: state.items.filter((i) => i.id !== itemId) };
          }
          return {
            items: state.items.map((i) =>
              i.id === itemId ? { ...i, quantity: Math.min(20, Math.round(quantity)) } : i
            ),
          };
        }),
      updateItemConfiguration: (itemId, configuration, snapshot, unitPriceMinor) =>
        set((state) => {
          const target = state.items.find((i) => i.id === itemId);
          if (!target) return state;

          const remaining = state.items.filter((i) => i.id !== itemId);
          const updated: CartItem = {
            ...target,
            configuration,
            snapshot,
            unitPriceMinor,
          };
          return {
            items: mergeOrAddCartItem(remaining, updated),
          };
        }),
      removeItem: (itemId) =>
        set((state) => ({
          items: state.items.filter((i) => i.id !== itemId),
        })),
      clearCart: () => set({ items: [], promoCode: '', discountMinor: 0 }),
      applyPromoPlaceholder: (code) => {
        const clean = code.trim().toUpperCase();
        if (!clean) {
          set({ promoCode: '', discountMinor: 0 });
          return { applied: false, message: 'Promo code cleared.' };
        }
        if (clean === 'FACTORY500') {
          set({ promoCode: clean, discountMinor: 50000 }); // ₹500 demo discount
          return { applied: true, message: 'Demo code FACTORY500 applied (₹500 off).' };
        }
        return {
          applied: false,
          message: 'Invalid demo code. Try FACTORY500 or leave blank.',
        };
      },
    }),
    {
      name: STORAGE_KEYS.CART,
      partialize: (state) => ({
        items: state.items,
        promoCode: state.promoCode,
        discountMinor: state.discountMinor,
      }),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);

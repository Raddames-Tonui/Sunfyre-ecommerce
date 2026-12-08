import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Product } from '../types';

interface WishlistState {
  items: Product[];
  addItem: (product: Product) => void;
  removeItem: (productId: string) => void;
  toggleItem: (product: Product) => boolean; // returns true if added
  isInWishlist: (productId: string) => boolean;
  count: () => number;
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],

      addItem: (product) => {
        if (!get().isInWishlist(product.id)) {
          set(state => ({ items: [...state.items, product] }));
        }
      },

      removeItem: (productId) => {
        set(state => ({ items: state.items.filter(i => i.id !== productId) }));
      },

      toggleItem: (product) => {
        const inList = get().isInWishlist(product.id);
        if (inList) {
          get().removeItem(product.id);
          return false;
        } else {
          get().addItem(product);
          return true;
        }
      },

      isInWishlist: (productId) => get().items.some(i => i.id === productId),

      count: () => get().items.length,
    }),
    { name: 'duty-free-wishlist', version: 1 }
  )
);

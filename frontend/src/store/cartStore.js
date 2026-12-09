import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../services/api';

const MAX_QTY = 20;

// The cart lives in the browser for guests and is mirrored to the server for signed-in users.
// Prices shown here are for display only: the server recalculates every total at checkout.
export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((s) => ({ isOpen: !s.isOpen })),

      addItem: async (meal, isLoggedIn, quantity = 1) => {
        const items = get().items;
        const existing = items.find((i) => i.meal._id === meal._id);
        if (existing) {
          set({ items: items.map((i) => (i.meal._id === meal._id ? { ...i, quantity: Math.min(MAX_QTY, i.quantity + quantity) } : i)) });
        } else {
          set({ items: [...items, { meal, quantity, price: meal.price }] });
        }
        if (isLoggedIn) {
          try { await api.post('/cart', { mealId: meal._id, quantity }); } catch { /* local cart still works */ }
        }
      },

      updateItem: async (mealId, quantity, isLoggedIn) => {
        if (quantity <= 0) return get().removeItem(mealId, isLoggedIn);
        const q = Math.min(MAX_QTY, quantity);
        set({ items: get().items.map((i) => (i.meal._id === mealId ? { ...i, quantity: q } : i)) });
        if (isLoggedIn) {
          try { await api.patch('/cart', { mealId, quantity: q }); } catch { /* ignore */ }
        }
        return undefined;
      },

      removeItem: async (mealId, isLoggedIn) => {
        set({ items: get().items.filter((i) => i.meal._id !== mealId) });
        if (isLoggedIn) {
          try { await api.delete(`/cart/${mealId}`); } catch { /* ignore */ }
        }
      },

      clearCart: () => set({ items: [] }),

      // After sign-in: merge the guest cart with the saved one, then save the result.
      mergeWithServer: async () => {
        try {
          const { data } = await api.get('/cart');
          const server = (data.data.cart?.items || []).filter((i) => i.available !== false);
          const merged = new Map(server.map((i) => [i.meal._id, { meal: i.meal, quantity: i.quantity, price: i.price }]));
          get().items.forEach((i) => {
            const cur = merged.get(i.meal._id);
            merged.set(i.meal._id, cur ? { ...cur, quantity: Math.min(MAX_QTY, Math.max(cur.quantity, i.quantity)) } : i);
          });
          const items = [...merged.values()];
          set({ items });
          if (items.length) await api.put('/cart', { items: items.map((i) => ({ mealId: i.meal._id, quantity: i.quantity })) });
        } catch { /* keep the local cart */ }
      },

      syncFromServer: async () => get().mergeWithServer(),

      getTotal: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      getCount: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'cart-storage', partialize: (s) => ({ items: s.items }) }
  )
);

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api, { tokenStore, errorMessage } from '../services/api';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,

      // Stores a fresh session returned by login, register or password reset.
      setSession: ({ accessToken, token, user }) => {
        const t = accessToken || token;
        tokenStore.set(t);
        set({ user, token: t });
      },

      setUser: (user) => set({ user }),

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post('/auth/login', { email, password });
          get().setSession(data.data);
          set({ isLoading: false });
          return { success: true, user: data.data.user };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, message: errorMessage(err, 'Login failed') };
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true });
        try {
          const { data } = await api.post('/auth/register', { name, email, password });
          get().setSession(data.data);
          set({ isLoading: false });
          return { success: true };
        } catch (err) {
          set({ isLoading: false });
          return { success: false, message: errorMessage(err, 'Registration failed') };
        }
      },

      // Ends the session on the server too, so the refresh cookie cannot be reused.
      logout: async () => {
        try { await api.post('/auth/logout'); } catch { /* already signed out */ }
        get().clearSession();
      },

      clearSession: () => {
        tokenStore.set(null);
        set({ user: null, token: null });
      },

      refreshProfile: async () => {
        try {
          const { data } = await api.get('/auth/me');
          set({ user: data.data.user });
        } catch { /* handled by the interceptor */ }
      },

      isAdmin: () => get().user?.role === 'admin',
      isStaff: () => ['admin', 'staff'].includes(get().user?.role),
      isAuthenticated: () => !!get().token,
    }),
    { name: 'auth-storage', partialize: (s) => ({ user: s.user, token: s.token }) }
  )
);

// Keep the store in step with token refreshes and expired sessions handled in api.js.
if (typeof window !== 'undefined') {
  window.addEventListener('auth:refreshed', (e) => {
    const s = useAuthStore.getState();
    useAuthStore.setState({ token: tokenStore.get(), user: e.detail || s.user });
  });
  window.addEventListener('auth:expired', () => {
    useAuthStore.getState().clearSession();
    const here = window.location.pathname;
    if (here.startsWith('/dashboard') || here.startsWith('/checkout') || here.startsWith('/admin') || here.startsWith('/orders')) {
      window.location.href = `/login?next=${encodeURIComponent(here)}`;
    }
  });
}

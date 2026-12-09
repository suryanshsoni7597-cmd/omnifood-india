import axios from 'axios';

const BASE = import.meta.env.VITE_API_URL || '/api/v1';
const TOKEN_KEY = 'token';

// The access token is short lived (15 minutes). The refresh token lives in an httpOnly
// cookie the browser sends automatically, so it is never readable from JavaScript.
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY)),
};

const api = axios.create({
  baseURL: BASE,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// One refresh at a time: concurrent 401s wait for the same refresh, then retry.
let refreshing = null;
const refreshAccessToken = () => {
  if (!refreshing) {
    refreshing = axios.post(`${BASE}/auth/refresh`, null, { withCredentials: true })
      .then(({ data }) => {
        tokenStore.set(data.data.accessToken);
        window.dispatchEvent(new CustomEvent('auth:refreshed', { detail: data.data.user }));
        return data.data.accessToken;
      })
      .finally(() => { refreshing = null; });
  }
  return refreshing;
};

const AUTH_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config || {};
    const isAuthCall = AUTH_PATHS.some((p) => original.url?.startsWith(p));
    if (err.response?.status === 401 && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        const token = await refreshAccessToken();
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        tokenStore.set(null);
        window.dispatchEvent(new Event('auth:expired'));
      }
    }
    return Promise.reject(err);
  }
);

// Pulls the most useful message out of an API error, including the first field error.
export const errorMessage = (err, fallback = 'Something went wrong') => {
  const d = err?.response?.data;
  if (d?.errors?.length) return d.errors[0].message || d.message;
  return d?.message || fallback;
};

// Full URL for an uploaded image path such as /media/<id>. Relative when the site and API share one address.
export const assetUrl = (p) => {
  if (!p) return null;
  if (/^https?:/.test(p)) return p;
  const origin = (import.meta.env.VITE_API_URL || '').replace(/\/api(\/v1)?\/?$/, '');
  return origin + p;
};

export default api;

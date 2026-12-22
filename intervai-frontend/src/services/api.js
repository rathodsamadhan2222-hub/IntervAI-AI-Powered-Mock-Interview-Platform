/**
 * api.js — Central Axios instance
 *
 * All configuration is read from Vite environment variables:
 *   VITE_API_URL      → backend base URL  (default: http://localhost:8000)
 *   VITE_DEBUG_API    → log request/response details to console  (default: false)
 *
 * Features:
 *   • JWT Bearer token injected on every request
 *   • Silent access-token refresh via POST /auth/refresh (queued)
 *   • Toast notifications for network errors, session expiry, 403, 429, 5xx
 *   • Dispatches "auth:logout" event when refresh fails → AuthContext handles redirect
 *   • Normalised error objects { message, status, detail, isApiError }
 *   • Debug mode logs every request + response/error with timing
 */

import axios from 'axios';
import toast  from 'react-hot-toast';

// ─────────────────────────────────────────────────────────────────────────────
// Environment variables  (all read via import.meta.env — never process.env)
// ─────────────────────────────────────────────────────────────────────────────
// In development, use empty string so requests are relative (goes through Vite
// proxy → backend). In production, set VITE_API_URL to the real backend URL.
export const API_BASE  = import.meta.env.VITE_API_URL  || '';
const APP_NAME         = import.meta.env.VITE_APP_NAME || 'IntervAI';
const DEBUG_API        = import.meta.env.VITE_DEBUG_API === 'true';

// ─────────────────────────────────────────────────────────────────────────────
// Debug logger  (silent in production)
// ─────────────────────────────────────────────────────────────────────────────
const log = DEBUG_API
  ? {
      request  : (cfg)  => console.log(`[${APP_NAME} API →] ${cfg.method?.toUpperCase()} ${cfg.url}`, cfg.data ?? ''),
      response : (res)  => console.log(`[${APP_NAME} API ←] ${res.status} ${res.config.url}`, res.data),
      error    : (err)  => console.error(`[${APP_NAME} API ✗]`, err.config?.url, err.message, err.response?.data ?? ''),
    }
  : { request: () => {}, response: () => {}, error: () => {} };

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const PUBLIC_PATHS = ['/', '/login', '/register'];
const TOKEN_KEY    = 'access_token';
const REFRESH_KEY  = 'refresh_token';

// ─────────────────────────────────────────────────────────────────────────────
// Token store  (single location for localStorage reads/writes)
// ─────────────────────────────────────────────────────────────────────────────
export const tokenStore = {
  getAccess  : ()      => localStorage.getItem(TOKEN_KEY),
  getRefresh : ()      => localStorage.getItem(REFRESH_KEY),
  setAccess  : (t)     => localStorage.setItem(TOKEN_KEY, t),
  setRefresh : (t)     => localStorage.setItem(REFRESH_KEY, t),
  setTokens  : (a, r)  => {
    localStorage.setItem(TOKEN_KEY, a);
    if (r) localStorage.setItem(REFRESH_KEY, r);
  },
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Axios instance
// ─────────────────────────────────────────────────────────────────────────────
const api = axios.create({
  baseURL        : API_BASE,
  timeout        : 60_000,    // 60s — Whisper can take 20-40s on long answers
  headers        : { 'Content-Type': 'application/json' },
  withCredentials: false,     // JWT via Authorization header, not cookies
});

// ─────────────────────────────────────────────────────────────────────────────
// REQUEST interceptor — inject JWT + debug log
// ─────────────────────────────────────────────────────────────────────────────
api.interceptors.request.use(
  (config) => {
    const token = tokenStore.getAccess();
    if (token) config.headers.Authorization = `Bearer ${token}`;
    config._startTime = Date.now();
    log.request(config);
    return config;
  },
  (err) => Promise.reject(err),
);

// ─────────────────────────────────────────────────────────────────────────────
// Refresh-queue support
// ─────────────────────────────────────────────────────────────────────────────
let _isRefreshing = false;
let _queue        = [];

const processQueue = (err, token = null) => {
  _queue.forEach(({ resolve, reject }) => (err ? reject(err) : resolve(token)));
  _queue = [];
};

const attemptRefresh = async () => {
  const rt = tokenStore.getRefresh();
  if (!rt) throw new Error('No refresh token');
  // Use a plain axios call (not the intercepted instance) to avoid recursion
  const refreshBase = import.meta.env.VITE_API_URL || '';
  const res = await axios.post(`${refreshBase}/auth/refresh`, { refresh_token: rt });
  const { access_token, refresh_token } = res.data;
  tokenStore.setTokens(access_token, refresh_token ?? null);
  return access_token;
};

// ─────────────────────────────────────────────────────────────────────────────
// RESPONSE interceptor — refresh, global toasts, error normalisation
// ─────────────────────────────────────────────────────────────────────────────
let _networkToastId = null;

api.interceptors.response.use(
  (res) => {
    // Clear network-error toast once connectivity is restored
    if (_networkToastId) { toast.dismiss(_networkToastId); _networkToastId = null; }
    if (DEBUG_API) {
      const ms = Date.now() - (res.config._startTime ?? Date.now());
      log.response({ ...res, _ms: ms });
    }
    return res;
  },

  async (err) => {
    const original = err.config;
    const status   = err.response?.status;
    log.error(err);

    // ── Network / timeout ────────────────────────────────────────────────────
    if (!err.response) {
      const msg = err.code === 'ECONNABORTED'
        ? 'Request timed out — server is taking too long.'
        : 'Network error — check your connection.';
      if (!_networkToastId) {
        _networkToastId = toast.error(msg, { duration: 6000, id: 'network-error' });
      }
      return Promise.reject(normaliseError(err));
    }

    // ── 401 — attempt silent token refresh ──────────────────────────────────
    const onAuthPage = PUBLIC_PATHS.includes(window.location.pathname);
    const isAuthUrl  = original?.url?.includes('/auth/');

    if (status === 401 && !original._retry && !isAuthUrl && !onAuthPage) {
      if (_isRefreshing) {
        return new Promise((resolve, reject) => {
          _queue.push({ resolve, reject });
        }).then((newToken) => {
          original.headers.Authorization = `Bearer ${newToken}`;
          return api(original);
        });
      }

      original._retry = true;
      _isRefreshing   = true;

      try {
        const newToken = await attemptRefresh();
        processQueue(null, newToken);
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      } catch (refreshErr) {
        processQueue(refreshErr, null);
        tokenStore.clear();
        toast.error('Your session expired. Please log in again.', {
          id      : 'session-expired',
          duration: 5000,
        });
        window.dispatchEvent(new Event('auth:logout'));
        return Promise.reject(normaliseError(refreshErr));
      } finally {
        _isRefreshing = false;
      }
    }

    // ── Global toast for common status codes ─────────────────────────────────
    // Pages can still show their own toasts for 4xx — these fire for codes
    // that pages don't individually handle.
    if (status === 403) {
      toast.error('You don\'t have permission to do that.', { id: '403', duration: 4000 });
    }
    if (status === 429) {
      toast.error('Too many requests — please slow down.', { id: '429', duration: 5000 });
    }
    if (status >= 500) {
      toast.error('Server error — please try again.', { id: `server-${status}`, duration: 5000 });
    }

    return Promise.reject(normaliseError(err));
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// normaliseError
// Every catch block receives { message, status, detail, isApiError } — pages
// never need to inspect err.response?.data?.detail themselves.
// ─────────────────────────────────────────────────────────────────────────────
export function normaliseError(err) {
  if (err?.isApiError) return err; // already normalised

  if (err?.response) {
    const data    = err.response.data;
    const message =
      (typeof data === 'string' ? data : null)
      ?? data?.detail
      ?? data?.message
      ?? `Server error (${err.response.status})`;
    const e       = new Error(message);
    e.status      = err.response.status;
    e.detail      = data?.detail ?? message;
    e.response    = err.response;
    e.isApiError  = true;
    return e;
  }

  if (err?.request) {
    const isTimeout  = err.code === 'ECONNABORTED';
    const e          = new Error(
      isTimeout ? 'Request timed out. Please try again.' : 'Network error — check your connection.',
    );
    e.status         = 0;
    e.isNetworkError = true;
    e.isTimeout      = isTimeout;
    return e;
  }

  return err ?? new Error('Unknown error');
}

export default api;

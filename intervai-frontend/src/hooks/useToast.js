/**
 * useToast.js
 *
 * Thin wrapper around react-hot-toast that:
 *   • Provides semantic helpers: success, error, info, warn, loading, promise
 *   • Extracts the most useful message from normalised API errors
 *   • Maps HTTP status codes to user-friendly messages
 *   • Prevents duplicate toasts for the same message within 800ms
 *   • Exposes dismiss() for programmatic removal (e.g. clear loading toast)
 */

import { useMemo } from 'react';
import toast from 'react-hot-toast';

// ── Status code → friendly message map ───────────────────────────────────────
const STATUS_MESSAGES = {
  400 : 'Invalid request — please check your input.',
  401 : 'Session expired. Please log in again.',
  403 : 'You don\'t have permission to do that.',
  404 : 'The requested resource was not found.',
  409 : 'A conflict occurred. This may already exist.',
  413 : 'File too large. Please use a shorter recording.',
  422 : 'Validation error — please check all fields.',
  429 : 'Too many requests. Please wait a moment and try again.',
  500 : 'Server error. Please try again in a moment.',
  502 : 'Server is temporarily unavailable.',
  503 : 'Service unavailable. Please try again shortly.',
};

// ── Deduplicate guard ─────────────────────────────────────────────────────────
const _recentMessages = new Map(); // message → timestamp
const DEDUPE_MS = 800;

function isDuplicate(msg) {
  const now  = Date.now();
  const last = _recentMessages.get(msg);
  if (last && now - last < DEDUPE_MS) return true;
  _recentMessages.set(msg, now);
  // Cleanup old entries to prevent memory leak
  if (_recentMessages.size > 50) {
    const oldest = [..._recentMessages.entries()]
      .sort((a, b) => a[1] - b[1])
      .slice(0, 25)
      .map(([k]) => k);
    oldest.forEach((k) => _recentMessages.delete(k));
  }
  return false;
}

// ── Extract message from anything ────────────────────────────────────────────
function extractMessage(errOrMsg) {
  if (!errOrMsg) return 'Something went wrong.';
  if (typeof errOrMsg === 'string') return errOrMsg;

  // Normalised API error from normaliseError()
  if (errOrMsg.isApiError) {
    return STATUS_MESSAGES[errOrMsg.status] || errOrMsg.message || `Error ${errOrMsg.status}`;
  }
  // Network error
  if (errOrMsg.isNetworkError) {
    return 'Network error — check your internet connection.';
  }
  // Aborted request — silent
  if (errOrMsg.name === 'CanceledError' || errOrMsg.name === 'AbortError') {
    return null;
  }
  return errOrMsg.message || 'Something went wrong.';
}

// ── Toast options per variant ─────────────────────────────────────────────────
const OPTS = {
  success : { duration: 3000, icon: '✓' },
  error   : { duration: 5000 },
  info    : { duration: 3500 },
  warn    : { duration: 4000 },
  loading : { duration: Infinity },
};

// ── useToast hook ─────────────────────────────────────────────────────────────
export function useToast() {
  return useMemo(() => ({
    // ── success ──────────────────────────────────────────────────────────────
    success(msg, opts = {}) {
      if (isDuplicate(msg)) return;
      return toast.success(msg, { ...OPTS.success, ...opts });
    },

    // ── error ─────────────────────────────────────────────────────────────────
    // Accepts a string, an Error, or a normalised API error
    error(errOrMsg, opts = {}) {
      const msg = extractMessage(errOrMsg);
      if (!msg) return; // silent for aborted requests
      if (isDuplicate(msg)) return;
      return toast.error(msg, { ...OPTS.error, ...opts });
    },

    // ── info ──────────────────────────────────────────────────────────────────
    info(msg, opts = {}) {
      if (isDuplicate(msg)) return;
      return toast(msg, { ...OPTS.info, icon: 'ℹ', ...opts });
    },

    // ── warn ──────────────────────────────────────────────────────────────────
    warn(msg, opts = {}) {
      if (isDuplicate(msg)) return;
      return toast(msg, { ...OPTS.warn, icon: '⚠️', ...opts });
    },

    // ── loading ───────────────────────────────────────────────────────────────
    // Returns a toast ID — pass to dismiss() when done
    loading(msg, opts = {}) {
      return toast.loading(msg, { ...OPTS.loading, ...opts });
    },

    // ── promise ───────────────────────────────────────────────────────────────
    // Wraps a Promise: shows loading → success/error automatically
    // messages: { loading, success, error }
    // error message can be a function: (err) => string
    promise(p, messages, opts = {}) {
      return toast.promise(
        p,
        {
          loading : messages.loading ?? 'Loading…',
          success : messages.success ?? 'Done!',
          error   : (err) => {
            if (typeof messages.error === 'function') return messages.error(err);
            return extractMessage(err) || messages.error || 'Something went wrong.';
          },
        },
        opts,
      );
    },

    // ── dismiss ───────────────────────────────────────────────────────────────
    dismiss(id) {
      if (id) toast.dismiss(id);
      else     toast.dismiss();
    },

    // ── raw access ────────────────────────────────────────────────────────────
    toast,
  }), []);
}

// ── Standalone helpers (usable outside React components) ─────────────────────
export const toastSuccess = (msg, opts)    => toast.success(msg, { duration: 3000, ...opts });
export const toastError   = (errOrMsg, opts) => {
  const msg = extractMessage(errOrMsg);
  if (!msg || isDuplicate(msg)) return;
  return toast.error(msg, { duration: 5000, ...opts });
};
export const toastInfo    = (msg, opts)    => toast(msg, { icon: 'ℹ', duration: 3500, ...opts });
export const toastWarn    = (msg, opts)    => toast(msg, { icon: '⚠️', duration: 4000, ...opts });

export default useToast;

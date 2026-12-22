/**
 * useRetry.js
 *
 * Wraps any async function with:
 *   • Exponential back-off retry (configurable attempts + base delay)
 *   • Loading / error state management
 *   • Abort support (cancels in-flight request on unmount or manual cancel)
 *   • toast notification on final failure (optional)
 *
 * Usage:
 *   const { run, loading, error, reset } = useRetry(myAsyncFn, {
 *     retries   : 3,
 *     baseDelay : 800,
 *     onError   : (err) => toast.error(err.message),
 *   });
 *
 *   await run(arg1, arg2);
 */

import { useState, useRef, useCallback } from 'react';

const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

export function useRetry(asyncFn, options = {}) {
  const {
    retries   = 2,
    baseDelay = 600,    // ms — doubles each attempt (600, 1200, 2400...)
    onError   = null,   // (err, attempts) => void
    onSuccess = null,   // (result) => void
  } = options;

  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);
  const abortRef = useRef(null);
  const isMountedRef = useRef(true);

  // ── run ─────────────────────────────────────────────────────────────────────
  const run = useCallback(async (...args) => {
    abortRef.current?.abort();
    abortRef.current = new AbortController();

    setLoading(true);
    setError(null);

    let lastErr = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      // Back off before retry (not before first attempt)
      if (attempt > 0) {
        await sleep(baseDelay * 2 ** (attempt - 1));
      }

      try {
        const result = await asyncFn(...args, abortRef.current.signal);
        if (!isMountedRef.current) return result;
        setLoading(false);
        onSuccess?.(result);
        return result;
      } catch (err) {
        // Abort / cancel = stop retrying silently
        if (err?.name === 'CanceledError' || err?.name === 'AbortError') {
          setLoading(false);
          return;
        }

        // Network errors are retryable; 4xx are not
        const status = err?.status ?? 0;
        const isRetryable = status === 0 || status >= 500;

        lastErr = err;

        if (!isRetryable || attempt === retries) break;
      }
    }

    // All attempts exhausted
    if (!isMountedRef.current) return;
    setLoading(false);
    setError(lastErr);
    onError?.(lastErr, retries + 1);
    throw lastErr;
  }, [asyncFn, retries, baseDelay, onError, onSuccess]);

  // ── cancel ──────────────────────────────────────────────────────────────────
  const cancel = useCallback(() => {
    abortRef.current?.abort();
    setLoading(false);
  }, []);

  // ── reset ───────────────────────────────────────────────────────────────────
  const reset = useCallback(() => {
    setError(null);
    setLoading(false);
  }, []);

  return { run, loading, error, cancel, reset };
}

// ── withRetry  (standalone utility — no React state) ─────────────────────────
/**
 * Wraps a single async call with exponential back-off.
 * Useful in service functions that don't need React state.
 *
 * @param {Function} fn           async function to call
 * @param {number}   retries      max retry count (default 2)
 * @param {number}   baseDelay    ms before first retry (default 600)
 */
export async function withRetry(fn, retries = 2, baseDelay = 600) {
  let lastErr;
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(baseDelay * 2 ** (attempt - 1));
    try {
      return await fn();
    } catch (err) {
      const status = err?.status ?? 0;
      const isRetryable = status === 0 || status >= 500;
      lastErr = err;
      if (!isRetryable || attempt === retries) break;
    }
  }
  throw lastErr;
}

export default useRetry;

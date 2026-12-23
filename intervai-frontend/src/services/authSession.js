export function createRefreshCoordinator({
  getAccess,
  getRefresh,
  setTokens,
  requestRefresh,
  onFailure,
}) {
  let refreshPromise = null;

  return async function refreshAfterUnauthorized(sentAccessToken) {
    const currentAccessToken = getAccess();
    if (currentAccessToken && sentAccessToken && currentAccessToken !== sentAccessToken) {
      return currentAccessToken;
    }

    if (!refreshPromise) {
      refreshPromise = (async () => {
        const refreshToken = getRefresh();
        if (!refreshToken) throw new Error('No refresh token');

        const tokens = await requestRefresh(refreshToken);
        if (typeof tokens?.access_token !== 'string' || typeof tokens?.refresh_token !== 'string') {
          throw new Error('Refresh response did not include both required tokens.');
        }
        if (getRefresh() !== refreshToken) {
          throw new Error('Session changed while refresh was in progress.');
        }

        setTokens(tokens.access_token, tokens.refresh_token);
        return tokens.access_token;
      })()
        .catch((error) => {
          onFailure(error);
          throw error;
        })
        .finally(() => {
          refreshPromise = null;
        });
    }

    return refreshPromise;
  };
}

export function formatApiDebugEvent({ kind, method, url, status, duration }) {
  let path = '[invalid endpoint]';
  try {
    path = new URL(url, globalThis.location?.origin ?? 'http://localhost').pathname;
  } catch {
    // Keep the safe fallback for malformed URLs.
  }

  const fields = [`${kind}`, method?.toUpperCase(), path, status].filter((value) => value !== undefined);
  if (duration !== undefined) fields.push(`${duration}ms`);
  return fields.join(' ');
}

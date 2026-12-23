/**
 * authService.js
 *
 * All network calls for authentication.
 * Stores / clears tokens in tokenStore from api.js.
 *
 * Backend endpoints (app/routers/auth.py):
 *   POST /auth/register  { name, email, password } → TokenResponse
 *   POST /auth/login     form-data { username, password } → TokenResponse
 *   GET  /auth/me        → UserResponse
 *   POST /auth/refresh   { refresh_token } → TokenResponse
 *   POST /auth/logout    { refresh_token } → 204
 *
 * TokenResponse : { access_token: string, refresh_token: string, token_type: "bearer" }
 * UserResponse  : { id, name, email, role, created_at }
 */

import api, { tokenStore, normaliseError } from './api';

function storeTokenPair(data) {
  if (typeof data?.access_token !== 'string' || typeof data?.refresh_token !== 'string') {
    throw new Error('Authentication response did not include both required tokens.');
  }
  tokenStore.setTokens(data.access_token, data.refresh_token);
}

// ─────────────────────────────────────────────────────────────────────────────
// register
// ─────────────────────────────────────────────────────────────────────────────
export async function register({ name, email, password }) {
  try {
    const res = await api.post('/auth/register', { name, email, password });
    storeTokenPair(res.data);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// login
// ─────────────────────────────────────────────────────────────────────────────
// OAuth2PasswordRequestForm requires application/x-www-form-urlencoded
// with field "username" (the OAuth2 spec name — our backend maps it to email).
export async function login(email, password) {
  try {
    const res = await api.post(
      '/auth/login',
      new URLSearchParams({ username: email, password }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
    );
    storeTokenPair(res.data);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// googleAuth
// ─────────────────────────────────────────────────────────────────────────────
export async function googleAuth(idToken) {
  try {
    const res = await api.post('/auth/google', { id_token: idToken });
    storeTokenPair(res.data);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getMe  — used by AuthContext on boot + after login/register
// ─────────────────────────────────────────────────────────────────────────────
export async function getMe() {
  try {
    const res = await api.get('/auth/me');
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// logout — clear local state immediately, then revoke the refresh-token family
// ─────────────────────────────────────────────────────────────────────────────
export async function logout() {
  const refreshToken = tokenStore.getRefresh();
  tokenStore.clear();
  if (!refreshToken) return;
  try {
    await api.post('/auth/logout', { refresh_token: refreshToken });
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// isAuthenticated  — synchronous check (does NOT validate the token)
// ─────────────────────────────────────────────────────────────────────────────
export function isAuthenticated() {
  return Boolean(tokenStore.getAccess());
}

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
 *   POST /auth/refresh   { refresh_token } → TokenResponse  (optional — backend may not implement)
 *
 * TokenResponse : { access_token: string, token_type: "bearer", refresh_token?: string }
 * UserResponse  : { id, name, email, role, created_at }
 */

import api, { tokenStore, normaliseError } from './api';

// ─────────────────────────────────────────────────────────────────────────────
// register
// ─────────────────────────────────────────────────────────────────────────────
export async function register({ name, email, password }) {
  try {
    const res = await api.post('/auth/register', { name, email, password });
    tokenStore.setAccess(res.data.access_token);
    if (res.data.refresh_token) tokenStore.setRefresh(res.data.refresh_token);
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
    tokenStore.setAccess(res.data.access_token);
    if (res.data.refresh_token) tokenStore.setRefresh(res.data.refresh_token);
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
    tokenStore.setAccess(res.data.access_token);
    if (res.data.refresh_token) tokenStore.setRefresh(res.data.refresh_token);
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
// logout  — local only; backend uses stateless JWT so no server call needed
// ─────────────────────────────────────────────────────────────────────────────
export function logout() {
  tokenStore.clear();
}

// ─────────────────────────────────────────────────────────────────────────────
// isAuthenticated  — synchronous check (does NOT validate the token)
// ─────────────────────────────────────────────────────────────────────────────
export function isAuthenticated() {
  return Boolean(tokenStore.getAccess());
}

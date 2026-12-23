/**
 * AuthContext.jsx
 *
 * Single source of truth for all authentication state across the app.
 *
 * State machine:
 *   BOOTING  → app just loaded, checking localStorage for an existing token
 *   IDLE     → no user, no token (show login)
 *   AUTHED   → user loaded, token valid
 *   LOADING  → login/register/logout in progress
 *   ERROR    → last auth action failed
 *
 * Features:
 *   • Auto-login   — on mount, reads access_token from localStorage and calls
 *                    GET /auth/me to rehydrate user without another login.
 *   • Auto-refresh — api.js interceptor silently refreshes the access token
 *                    using the stored refresh_token when a 401 is received.
 *                    AuthContext reacts to the custom "auth:logout" event that
 *                    api.js dispatches when refresh itself fails.
 *   • Redirect     — login() and register() return the user object so callers
 *                    can inspect user.role and navigate accordingly.
 *   • updateUser   — lets Profile.jsx sync name/email changes into context
 *                    without re-fetching /auth/me.
 */

import {
  createContext, useContext, useReducer, useEffect, useCallback,
} from 'react';
import {
  login    as svcLogin,
  register as svcRegister,
  getMe,
  logout   as svcLogout,
  googleAuth as svcGoogleAuth,
} from '../services/authService';
import { toastInfo } from '../hooks/useToast';
import { tokenStore } from '../services/api';

// ─────────────────────────────────────────────────────────────────────────────
// State shape + reducer
// ─────────────────────────────────────────────────────────────────────────────
const INITIAL = {
  user     : null,     // UserResponse | null
  status   : 'booting', // 'booting' | 'idle' | 'authed' | 'loading' | 'error'
  error    : null,     // string | null
};

function authReducer(state, action) {
  switch (action.type) {
    case 'BOOT_DONE':
      return { ...state, status: action.user ? 'authed' : 'idle', user: action.user ?? null, error: null };
    case 'LOADING':
      return { ...state, status: 'loading', error: null };
    case 'AUTHED':
      return { ...state, status: 'authed', user: action.user, error: null };
    case 'ERROR':
      return { ...state, status: 'error', error: action.error };
    case 'CLEAR_ERROR':
      // Reset error WITHOUT changing status — prevents re-render loops
      return state.error === null ? state : { ...state, error: null };
    case 'LOGOUT':
      return { ...INITIAL, status: 'idle' };
    case 'UPDATE_USER':
      return { ...state, user: { ...state.user, ...action.patch } };
    default:
      return state;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Context
// ─────────────────────────────────────────────────────────────────────────────
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, dispatch] = useReducer(authReducer, INITIAL);

  // ── Boot: rehydrate session from localStorage ──────────────────────────────
  useEffect(() => {
    const token = tokenStore.getAccess();
    if (!token) {
      dispatch({ type: 'BOOT_DONE', user: null });
      return;
    }
    // Token exists — validate it by calling /auth/me
    getMe()
      .then((user) => dispatch({ type: 'BOOT_DONE', user }))
      .catch(() => {
        // Token was invalid/expired and refresh failed — api.js already cleared tokens
        dispatch({ type: 'BOOT_DONE', user: null });
      });
  }, []);

  // ── Listen for forced logout dispatched by api.js when refresh fails ───────
  useEffect(() => {
    const handleForcedLogout = () => {
      dispatch({ type: 'LOGOUT' });
      // api.js already shows 'session expired' toast — just dispatch state
    };
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  // ── login ─────────────────────────────────────────────────────────────────
  const login = useCallback(async (email, password) => {
    dispatch({ type: 'LOADING' });
    try {
      await svcLogin(email, password);    // stores access_token + refresh_token
      const user = await getMe();         // validate + hydrate user object
      dispatch({ type: 'AUTHED', user });
      return user;                        // caller uses role to pick redirect path
    } catch (err) {
      dispatch({ type: 'ERROR', error: err.message });
      throw err;                          // re-throw so AuthPage can show the message
    }
  }, []);

  // ── loginWithGoogle ───────────────────────────────────────────────────────
  const loginWithGoogle = useCallback(async (idToken) => {
    dispatch({ type: 'LOADING' });
    try {
      await svcGoogleAuth(idToken);
      const user = await getMe();
      dispatch({ type: 'AUTHED', user });
      return user;
    } catch (err) {
      dispatch({ type: 'ERROR', error: err.message });
      throw err;
    }
  }, []);

  // ── register ──────────────────────────────────────────────────────────────
  const register = useCallback(async ({ name, email, password }) => {
    dispatch({ type: 'LOADING' });
    try {
      await svcRegister({ name, email, password });
      const user = await getMe();
      dispatch({ type: 'AUTHED', user });
      return user;
    } catch (err) {
      dispatch({ type: 'ERROR', error: err.message });
      throw err;
    }
  }, []);

  // ── logout ────────────────────────────────────────────────────────────────
  const logout = useCallback(async () => {
    dispatch({ type: 'LOGOUT' });
    try {
      await svcLogout();
    } catch {
      toastInfo('You are signed out, but server-side session revocation could not be confirmed.');
    }
  }, []);

  // ── updateUser ────────────────────────────────────────────────────────────
  // Call this after a successful PUT /users/profile to keep context in sync
  // without an extra GET /auth/me round-trip.
  const updateUser = useCallback((patch) => {
    dispatch({ type: 'UPDATE_USER', patch });
  }, []);

  // ── clearError ────────────────────────────────────────────────────────────
  const clearError = useCallback(() => {
    dispatch({ type: 'CLEAR_ERROR' });
  }, []);

  // ── Derived convenience flags ─────────────────────────────────────────────
  const loading       = state.status === 'booting' || state.status === 'loading';
  const isAuthed      = state.status === 'authed';
  const isAdmin       = state.user?.role === 'admin';

  return (
    <AuthContext.Provider value={{
      // State
      user        : state.user,
      status      : state.status,
      error       : state.error,
      // Flags
      loading,
      isAuthed,
      isAdmin,
      // Actions
      login,
      loginWithGoogle,
      register,
      logout,
      updateUser,
      clearError,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Hook
// ─────────────────────────────────────────────────────────────────────────────
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

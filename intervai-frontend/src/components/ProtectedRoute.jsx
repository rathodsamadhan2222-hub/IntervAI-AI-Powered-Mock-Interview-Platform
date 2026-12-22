/**
 * ProtectedRoute.jsx
 *
 * Wraps any route that requires authentication.
 *
 * Behaviour matrix:
 *   status=booting  → full-screen loading spinner (app still checking localStorage)
 *   status=idle     → redirect to /login, preserving intended path in location.state
 *   status=authed   → render children (or redirect if adminOnly and not admin)
 *   adminOnly=true  → user must have role="admin", else redirect to /dashboard
 */

import { Navigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, status, isAdmin } = useAuth();
  const location = useLocation();

  // ── Still booting (checking stored token) ──────────────────────────────────
  if (status === 'booting') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface font-sans">
        <div className="flex flex-col items-center gap-6">
          {/* Logo pulse */}
          <div className="relative">
            <motion.div
              animate={{ scale: [1, 1.08, 1], opacity: [0.9, 1, 0.9] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              className="w-16 h-16 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-glow-primary"
            >
              <Sparkles className="text-white w-8 h-8" />
            </motion.div>
            {/* Animated ping ring */}
            <div className="absolute -inset-1.5 rounded-2xl border-2 border-primary/20 animate-ping" />
          </div>
          <div className="text-center">
            <p className="text-base font-bold text-slate-900 font-display tracking-tight">IntervAI</p>
            <p className="text-xs font-medium text-slate-400 mt-1 tracking-wide">Checking your session…</p>
          </div>
          {/* Progress bar */}
          <div className="w-48 h-1 bg-slate-100 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-premium rounded-full"
              animate={{ x: ['-100%', '100%'] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            />
          </div>
        </div>
      </div>
    );
  }

  // ── Not authenticated ──────────────────────────────────────────────────────
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // ── Admin-only guard ───────────────────────────────────────────────────────
  if (adminOnly && !isAdmin) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

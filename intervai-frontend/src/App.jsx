import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AuthProvider }  from './context/AuthContext';
import { IntegrityProvider } from './context/IntegrityProvider';
import ProtectedRoute    from './components/ProtectedRoute';
import ToastProvider     from './components/ToastProvider';
import LoadingScreen     from './components/LoadingScreen';

// ── Eagerly loaded (critical path — auth + landing) ────────────────────────
import LandingPage       from './pages/LandingPage';
import AuthPage          from './pages/AuthPage';
import NotFound          from './pages/NotFound';

// ── Lazy loaded (post-auth pages — code split for performance) ──────────────
const Dashboard       = lazy(() => import('./pages/Dashboard'));
const InterviewSetup  = lazy(() => import('./pages/InterviewSetup'));
const LiveInterview   = lazy(() => import('./pages/LiveInterview'));
const Results         = lazy(() => import('./pages/Results'));
const Profile         = lazy(() => import('./pages/Profile'));
const Settings        = lazy(() => import('./pages/Settings'));
const History         = lazy(() => import('./pages/History'));
const AdminPanel      = lazy(() => import('./pages/AdminPanel'));
const CodingRound     = lazy(() => import('./pages/CodingRound'));
const ResumeDashboard = lazy(() => import('./pages/ResumeDashboard'));


// ── Page transition variants ───────────────────────────────────────────────
const pageVariants = {
  initial:  { opacity: 0, y: 8 },
  animate:  { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
  exit:     { opacity: 0, y: -8, transition: { duration: 0.2 } },
};

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div key={location.pathname} variants={pageVariants} initial="initial" animate="animate" exit="exit">
        <Suspense fallback={<LoadingScreen />}>
          <Routes location={location}>

            {/* ── Public ─────────────────────────────────────────────── */}
            <Route path="/"         element={<LandingPage />} />
            <Route path="/login"    element={<AuthPage mode="login" />} />
            <Route path="/register" element={<AuthPage mode="register" />} />

            {/* ── Protected ──────────────────────────────────────────── */}
            <Route path="/dashboard"
              element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />

            <Route path="/setup"
              element={<ProtectedRoute><InterviewSetup /></ProtectedRoute>} />

            <Route path="/resume/dashboard"
              element={<ProtectedRoute><ResumeDashboard /></ProtectedRoute>} />


            <Route path="/interview/:sessionId/coding"
              element={<ProtectedRoute><CodingRound /></ProtectedRoute>} />

            <Route path="/interview/:sessionId"
              element={<ProtectedRoute><LiveInterview /></ProtectedRoute>} />

            <Route path="/results"
              element={<ProtectedRoute><Results /></ProtectedRoute>} />

            <Route path="/results/:sessionId"
              element={<ProtectedRoute><Results /></ProtectedRoute>} />

            <Route path="/history"
              element={<ProtectedRoute><History /></ProtectedRoute>} />

            <Route path="/profile"
              element={<ProtectedRoute><Profile /></ProtectedRoute>} />

            <Route path="/settings"
              element={<ProtectedRoute><Settings /></ProtectedRoute>} />

            {/* ── Admin only ─────────────────────────────────────────── */}
            <Route path="/admin"
              element={<ProtectedRoute adminOnly><AdminPanel /></ProtectedRoute>} />

            {/* ── 404 ────────────────────────────────────────────────── */}
            <Route path="*" element={<NotFound />} />

          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <IntegrityProvider>
        <ToastProvider />
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </IntegrityProvider>
    </AuthProvider>
  );
}

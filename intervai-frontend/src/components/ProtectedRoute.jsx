import { Navigate, useLocation } from 'react-router-dom';
import { LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/authContext';

export default function ProtectedRoute({ children, adminOnly = false }) {
  const { user, status, isAdmin } = useAuth();
  const location = useLocation();

  if (status === 'booting') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
          <LoaderCircle size={18} className="animate-spin text-primary" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-slate-900">IntervAI</p>
            <p className="text-xs text-slate-500">Checking your session</p>
          </div>
        </div>
      </main>
    );
  }

  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

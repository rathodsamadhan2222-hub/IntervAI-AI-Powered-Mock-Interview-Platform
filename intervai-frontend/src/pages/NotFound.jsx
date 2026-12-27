import { Link, useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/authContext';

export default function NotFound() {
  const navigate = useNavigate();
  const { isAuthed } = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-16 text-slate-900">
      <div className="w-full max-w-xl text-center">
        <Link to="/" className="text-lg font-semibold tracking-tight text-slate-900">IntervAI</Link>
        <p className="mt-16 font-mono text-sm text-slate-500">404</p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-slate-600">The address may be incorrect, or the page may have moved.</p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button type="button" onClick={() => navigate(-1)} className="btn-secondary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
            <ArrowLeft size={16} /> Go back
          </button>
          <Link to={isAuthed ? '/dashboard' : '/'} className="btn-primary inline-flex items-center justify-center gap-2 px-5 py-3 text-sm">
            <Home size={16} /> {isAuthed ? 'Dashboard' : 'Home'}
          </Link>
        </div>
      </div>
    </main>
  );
}

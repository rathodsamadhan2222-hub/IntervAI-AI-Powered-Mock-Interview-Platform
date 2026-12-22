/**
 * NotFound.jsx — Premium 404 Not Found Page
 * Animated, on-brand, with navigation back to safety.
 */
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Home, ArrowLeft, Sparkles, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const floatVariants = {
  animate: {
    y: [0, -12, 0],
    transition: { duration: 4, repeat: Infinity, ease: 'easeInOut' },
  },
};

export default function NotFound() {
  const navigate = useNavigate();
  const { isAuthed } = useAuth();

  return (
    <div className="min-h-screen bg-surface font-sans flex items-center justify-center relative overflow-hidden">
      {/* Ambient background blobs */}
      <div className="absolute top-1/4 left-1/6 w-[600px] h-[600px] bg-primary/5 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/6 w-[500px] h-[500px] bg-secondary/5 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 text-center max-w-2xl mx-auto px-6">

        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-3 mb-16 group">
          <div className="w-12 h-12 bg-gradient-premium rounded-xl flex items-center justify-center shadow-glow-primary group-hover:rotate-12 transition-transform duration-300">
            <Sparkles className="text-white w-6 h-6" />
          </div>
          <span className="font-display text-2xl font-bold tracking-tight text-slate-900">IntervAI</span>
        </Link>

        {/* Giant 404 */}
        <motion.div
          variants={floatVariants}
          animate="animate"
          className="relative mb-10"
        >
          <p
            className="text-[180px] md:text-[220px] font-display font-black leading-none tracking-tighter select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(79,70,229,0.12) 0%, rgba(6,182,212,0.08) 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            404
          </p>
          {/* Floating icon in the 0 */}
          <motion.div
            animate={{ rotate: [0, 8, -8, 0], scale: [1, 1.05, 1] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-0 flex items-center justify-center"
          >
            <div className="w-24 h-24 rounded-3xl bg-white/80 backdrop-blur-xl border border-white/90 shadow-premium-lg flex items-center justify-center">
              <Search size={40} className="text-primary/40" />
            </div>
          </motion.div>
        </motion.div>

        {/* Copy */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-4 mb-12"
        >
          <h1 className="text-3xl md:text-5xl font-display font-bold text-slate-900 tracking-tight">
            Lost in the void
          </h1>
          <p className="text-lg text-slate-500 font-medium max-w-md mx-auto leading-relaxed">
            The page you're looking for doesn't exist or has been moved to another dimension.
          </p>
        </motion.div>

        {/* CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col sm:flex-row gap-4 justify-center items-center"
        >
          <button
            onClick={() => navigate(-1)}
            className="btn-glass py-4 px-8 text-base border-slate-200 flex items-center gap-3"
          >
            <ArrowLeft size={18} />
            Go Back
          </button>

          {isAuthed ? (
            <Link to="/dashboard" className="btn-primary py-4 px-10 text-base shadow-glow-primary flex items-center gap-3">
              <Home size={18} />
              Dashboard
            </Link>
          ) : (
            <Link to="/" className="btn-primary py-4 px-10 text-base shadow-glow-primary flex items-center gap-3">
              <Home size={18} />
              Home
            </Link>
          )}
        </motion.div>

        {/* Decorative grid of status chips */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 1 }}
          className="mt-20 flex flex-wrap justify-center gap-3"
        >
          {['Dashboard', 'New Interview', 'Results', 'Profile', 'Settings'].map((page, i) => (
            <motion.div
              key={page}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.8 + i * 0.08 }}
            >
              <Link
                to={isAuthed ? `/${page.toLowerCase().replace(' ', '-')}` : '/'}
                className="px-4 py-2 bg-white border border-border-subtle rounded-full text-xs font-bold text-slate-400 hover:text-primary hover:border-primary/20 transition-all duration-300 shadow-premium-sm"
              >
                {page}
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

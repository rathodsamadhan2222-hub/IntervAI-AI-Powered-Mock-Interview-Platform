/**
 * LoadingScreen.jsx — Premium full-screen loading state
 * Used by React Suspense fallback and lazy-loaded routes.
 */
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

export default function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface font-sans">
      {/* Ambient blobs */}
      <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="relative flex flex-col items-center gap-8 z-10">
        {/* Logo mark */}
        <div className="relative">
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.85, 1, 0.85] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-20 h-20 rounded-3xl bg-gradient-premium flex items-center justify-center shadow-glow-primary"
          >
            <Sparkles className="text-white w-10 h-10" />
          </motion.div>
          {/* Rotating ring */}
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
            className="absolute -inset-2 rounded-3xl border-2 border-transparent"
            style={{
              background: 'linear-gradient(white, white) padding-box, linear-gradient(135deg, rgba(79,70,229,0.4), rgba(6,182,212,0.4), rgba(79,70,229,0)) border-box',
            }}
          />
        </div>

        {/* Brand name */}
        <div className="text-center space-y-2">
          <p className="text-2xl font-display font-bold text-slate-900 tracking-tight">IntervAI</p>
          <p className="text-sm font-medium text-slate-400">{message}</p>
        </div>

        {/* Progress bar */}
        <div className="w-56 h-1 bg-slate-100 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-premium rounded-full"
            animate={{ x: ['-100%', '100%'] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>

        {/* Pulsing dots */}
        <div className="flex gap-2">
          {[0, 1, 2].map(i => (
            <motion.div
              key={i}
              className="w-1.5 h-1.5 rounded-full bg-primary"
              animate={{ scale: [0.8, 1.3, 0.8], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2 }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

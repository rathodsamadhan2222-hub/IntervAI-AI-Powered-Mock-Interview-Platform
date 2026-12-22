/**
 * CodingProgress.jsx — Visual indicator track progress during the coding round.
 */
import { motion } from 'framer-motion';

export default function CodingProgress({ current = 1, total = 2, difficulty = 'easy' }) {
  const pct = (current / total) * 100;
  
  const diffColors = {
    easy: 'bg-emerald-50 border-emerald-100 text-emerald-600 dark:bg-emerald-950/10 dark:border-emerald-900/30',
    medium: 'bg-amber-50 border-amber-100 text-amber-600 dark:bg-amber-950/10 dark:border-amber-900/30',
    hard: 'bg-rose-50 border-rose-100 text-rose-600 dark:bg-rose-950/10 dark:border-rose-900/30',
  };

  return (
    <div className="flex items-center gap-6 w-full max-w-md select-none">
      <div className="flex-1 space-y-2">
        <div className="flex justify-between items-center text-xs font-bold text-slate-400">
          <span>CODING CHALLENGE PROGRESS</span>
          <span className="text-slate-600 dark:text-white/60">
            {current} of {total} Complete
          </span>
        </div>
        <div className="h-2 rounded-full overflow-hidden bg-slate-100 dark:bg-white/10">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
          />
        </div>
      </div>

      <span
        className={`px-4.5 py-2.5 rounded-2xl border text-xs font-bold uppercase tracking-wider shrink-0 ${
          diffColors[difficulty.toLowerCase()] || diffColors.easy
        }`}
      >
        {difficulty}
      </span>
    </div>
  );
}

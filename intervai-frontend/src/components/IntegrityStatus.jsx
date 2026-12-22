import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, ShieldAlert, AlertTriangle, X } from 'lucide-react';
import { useIntegrity } from '../context/IntegrityProvider';

export default function IntegrityStatus() {
  const { integrityScore, warnings } = useIntegrity();
  // Track how many warnings the user has already manually dismissed
  const [dismissedCount, setDismissedCount] = useState(0);
  const [activeAlert, setActiveAlert] = useState(null);

  // Show banner only when there are MORE warnings than the user has dismissed
  useEffect(() => {
    if (warnings.length > dismissedCount) {
      setActiveAlert(warnings[0]); // always show the latest
    } else {
      setActiveAlert(null);
    }
  }, [warnings, dismissedCount]);

  const handleDismiss = () => {
    // Bump dismissed count to exactly match current warnings — prevents re-show
    setDismissedCount(warnings.length);
    setActiveAlert(null);
  };

  // Determine indicator color based on score threshold
  const getScoreColor = (score) => {
    if (score >= 95) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' };
    if (score >= 85) return { bg: 'bg-amber-50 text-amber-700 border-amber-100', dot: 'bg-amber-500' };
    if (score >= 70) return { bg: 'bg-orange-50 text-orange-700 border-orange-100', dot: 'bg-orange-500' };
    return { bg: 'bg-red-50 text-red-700 border-red-100', dot: 'bg-red-500' };
  };

  const status = getScoreColor(integrityScore);

  return (
    <div className="fixed top-24 right-8 z-50 flex flex-col items-end gap-3 select-none pointer-events-none">
      
      {/* Real-time score floating badge */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className={`pointer-events-auto flex items-center gap-2.5 px-4 py-2 border rounded-full shadow-premium-sm backdrop-blur-md transition-colors ${status.bg}`}
      >
        <span className={`w-2 h-2 rounded-full ${status.dot} animate-pulse`} />
        {integrityScore >= 85 ? (
          <Shield size={14} className="shrink-0" />
        ) : (
          <ShieldAlert size={14} className="shrink-0" />
        )}
        <span className="text-[10px] font-bold uppercase tracking-wider">
          Integrity Score: <span className="font-extrabold">{integrityScore}</span>
        </span>
      </motion.div>

      {/* Floating active warning alert */}
      <AnimatePresence>
        {activeAlert && (
          <motion.div
            initial={{ opacity: 0, y: 15, x: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, x: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, x: 20 }}
            className="pointer-events-auto max-w-sm bg-slate-900 text-white rounded-2xl shadow-2xl p-4 flex items-start gap-3 border border-white/10"
          >
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 shrink-0">
              <AlertTriangle size={15} />
            </div>
            <div className="flex-1 space-y-0.5 pr-2">
              <h4 className="text-xs font-black uppercase tracking-wider text-amber-500">Security Warning</h4>
              <p className="text-[11px] text-slate-300 font-medium leading-normal">{activeAlert}</p>
              <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest leading-none pt-1">
                Interview continues
              </p>
            </div>
            <button
              onClick={handleDismiss}
              className="p-1 rounded-lg hover:bg-white/10 text-white/40 hover:text-white transition-colors"
            >
              <X size={12} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}

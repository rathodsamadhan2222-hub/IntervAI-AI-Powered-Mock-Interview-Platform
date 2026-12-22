import { motion, AnimatePresence } from 'framer-motion';
import { AlertOctagon, User, ShieldAlert, ArrowRight } from 'lucide-react';
import { useIntegrity } from '../context/IntegrityProvider';

export default function IntegrityWarnings() {
  const { warningModal, setWarningModal } = useIntegrity();

  if (!warningModal) return null;

  return (
    <AnimatePresence mode="wait">
      <div
        key="integrity-overlay"
        className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-950/80 backdrop-blur-md select-none"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Warning 1 Modal */}
        {warningModal === 'warning1' && (
          <motion.div
            key="warning1"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-lg bg-white border border-slate-100 shadow-2xl rounded-[32px] p-10 space-y-8 text-center"
          >
            <div className="mx-auto w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
              <AlertOctagon size={28} />
            </div>
            
            <div className="space-y-3">
              <h3 className="text-2xl font-black tracking-tight text-slate-900">⚠ Warning 1 of 2</h3>
              <p className="text-sm font-semibold text-slate-500">We detected unusual interview activity.</p>
            </div>

            <div className="bg-slate-50 rounded-2xl p-6 text-left space-y-3 border border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Please ensure that:</p>
              <ul className="space-y-2 text-xs font-semibold text-slate-700">
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  Only you are visible
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  Stay focused on the interview
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                  Avoid using external devices
                </li>
              </ul>
            </div>

            <button
              onClick={() => setWarningModal(null)}
              className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-colors pointer-events-auto"
            >
              Continue Interview
              <ArrowRight size={14} />
            </button>
          </motion.div>
        )}

        {/* Warning 2 (Final) Modal */}
        {warningModal === 'warning2' && (
          <motion.div
            key="warning2"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            transition={{ duration: 0.25 }}
            className="w-full max-w-lg bg-slate-950 border border-white/10 shadow-2xl rounded-[32px] p-10 space-y-8 text-center text-white"
          >
            <div className="mx-auto w-16 h-16 rounded-2xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
              <ShieldAlert size={28} />
            </div>

            <div className="space-y-3">
              <h3 className="text-2xl font-black tracking-tight text-white">⚠ Final Warning</h3>
              <p className="text-xs font-bold text-red-500 uppercase tracking-widest">Second integrity event detected</p>
            </div>

            <p className="text-xs font-medium text-slate-300 leading-relaxed max-w-md mx-auto">
              This interview will continue, but the event will be included in your interview integrity report. Do not close the window or exit fullscreen again.
            </p>

            <button
              onClick={() => setWarningModal(null)}
              className="w-full py-4 bg-red-600 hover:bg-red-500 text-white rounded-2xl font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-lg transition-colors pointer-events-auto"
            >
              Continue Interview
              <ArrowRight size={14} />
            </button>
          </motion.div>
        )}

      </div>
    </AnimatePresence>
  );
}

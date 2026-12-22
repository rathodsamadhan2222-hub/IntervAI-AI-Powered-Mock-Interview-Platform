import { motion } from 'framer-motion';
import { Shield, ShieldAlert } from 'lucide-react';
import { useIntegrity } from '../context/IntegrityProvider';

export default function InterviewIntegrityBadge() {
  const { integrityScore } = useIntegrity();

  const getScoreColor = (score) => {
    if (score >= 95) return { bg: 'bg-emerald-50 text-emerald-700 border-emerald-100', dot: 'bg-emerald-500' };
    if (score >= 85) return { bg: 'bg-amber-50 text-amber-700 border-amber-100', dot: 'bg-amber-500' };
    if (score >= 70) return { bg: 'bg-orange-50 text-orange-700 border-orange-100', dot: 'bg-orange-500' };
    return { bg: 'bg-red-50 text-red-700 border-red-100', dot: 'bg-red-500' };
  };

  const status = getScoreColor(integrityScore);

  return (
    <div className="fixed top-24 right-8 z-50 flex flex-col items-end gap-3 select-none pointer-events-none">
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
    </div>
  );
}

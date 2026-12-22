import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { getGreeting } from '../utils/getGreeting';

export default function GreetingHeader({ userName, variant = 'full', className = '' }) {
  const { greeting, subtitle, icon: IconComponent } = useMemo(() => getGreeting(), []);
  const firstName = userName ? userName.split(' ')[0] : 'there';

  if (variant === 'compact') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className={`flex items-center gap-3 select-none ${className}`}
      >
        <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
          <IconComponent size={18} />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 leading-tight">
            {greeting}, {firstName} 👋
          </h1>
          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-0.5">
            {subtitle}
          </p>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className={`space-y-2 px-2 select-none ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
          <IconComponent size={18} />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tighter text-slate-900">
          {greeting}, {firstName} 👋
        </h2>
      </div>
      <p className="text-slate-500 font-medium text-sm sm:text-base">
        {subtitle}
      </p>
    </motion.div>
  );
}

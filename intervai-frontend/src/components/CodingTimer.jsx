import { Clock } from 'lucide-react';
import useInterviewTimer from '../hooks/useInterviewTimer';

export default function CodingTimer({ durationMinutes = 30, onTimeout }) {
  const { timeLeft, tier, formattedTime } = useInterviewTimer({
    totalSeconds: durationMinutes * 60,
    isRunning: true,
    onTimeUp: onTimeout,
  });

  const isLowTime = timeLeft < 300; // Less than 5 mins remaining

  return (
    <div
      className={`inline-flex items-center gap-2.5 px-4.5 py-2.5 rounded-2xl border transition-all duration-300 ${
        tier === 'red'
          ? 'bg-rose-50 border-rose-100 text-rose-650 animate-pulse dark:bg-rose-950/10 dark:border-rose-900/30 font-bold'
          : tier === 'orange'
          ? 'bg-amber-50 border-amber-100 text-amber-650 dark:bg-amber-950/10 dark:border-amber-900/30'
          : 'bg-emerald-50 border-emerald-100 text-emerald-650 dark:bg-emerald-950/10 dark:border-emerald-900/30'
      }`}
    >
      <Clock size={16} />
      <span className="text-sm font-black tracking-widest font-mono">{formattedTime}</span>
    </div>
  );
}

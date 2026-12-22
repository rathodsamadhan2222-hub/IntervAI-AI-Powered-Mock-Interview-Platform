import React from 'react';
import { Sparkles, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function InterviewHeader({
  interviewName = "AI Technical Assessment",
  currentQuestionIndex = 1,
  totalQuestions = 8,
  currentStage = "Technical Interview",
  formattedTime = "60:00",
  timerProgress = 1.0,
  timerTier = "green",
}) {
  const percentCompleted = Math.round((currentQuestionIndex / totalQuestions) * 100);

  const getTierColor = (tier) => {
    switch (tier) {
      case 'red':
        return '#EF4444'; // rose-500
      case 'orange':
        return '#F59E0B'; // amber-500
      case 'green':
      default:
        return '#10B981'; // emerald-500
    }
  };

  return (
    <header className="sticky top-0 left-0 right-0 z-50 bg-white/75 backdrop-blur-xl border-b border-slate-100/80 px-8 py-4 select-none">
      <div className="max-w-[1440px] mx-auto flex items-center justify-between gap-8">
        
        {/* Left: Branding & Session Name */}
        <div className="flex items-center gap-4 shrink-0 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center shadow-lg shadow-indigo-500/10">
            <Sparkles className="text-white w-5 h-5 animate-pulse" />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-black text-indigo-650 uppercase tracking-[0.2em]">IntervAI Assessment</span>
            <h2 className="text-base font-black text-slate-800 tracking-tight truncate leading-tight mt-0.5">{interviewName}</h2>
          </div>
        </div>

        {/* Center: Stage & Progress tracker */}
        <div className="flex-1 max-w-xl hidden md:flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5 px-1">
            <span>Stage: {currentStage}</span>
            <span>Question {currentQuestionIndex} / {totalQuestions} ({percentCompleted}% Completed)</span>
          </div>
          
          {/* Animated Progress Bar */}
          <div className="w-full h-2 bg-slate-100/80 rounded-full overflow-hidden relative">
            <motion.div
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${percentCompleted}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* Right: Overall Assessment Timer */}
        <div className="flex items-center gap-4 shrink-0 bg-slate-50 border border-slate-100 rounded-2xl px-5 py-2.5 shadow-sm">
          {/* SVG Progress Ring */}
          <div className="relative w-9 h-9 flex items-center justify-center shrink-0">
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="18"
                cy="18"
                r="14"
                className="stroke-slate-200"
                strokeWidth="2.5"
                fill="transparent"
              />
              <motion.circle
                cx="18"
                cy="18"
                r="14"
                stroke={getTierColor(timerTier)}
                strokeWidth="2.5"
                fill="transparent"
                strokeDasharray={88}
                animate={{ strokeDashoffset: 88 * (1 - timerProgress) }}
                transition={{ duration: 0.5, ease: 'linear' }}
                strokeLinecap="round"
              />
            </svg>
            <Clock className={`absolute w-3.5 h-3.5 ${timerTier === 'red' ? 'text-rose-500 animate-ping' : 'text-slate-400'}`} />
          </div>

          <div className="flex flex-col text-right">
            <span className={`text-base font-mono font-black tabular-nums tracking-tight leading-none ${
              timerTier === 'red' ? 'text-rose-600 animate-pulse' : timerTier === 'orange' ? 'text-amber-600' : 'text-slate-700'
            }`}>
              {formattedTime}
            </span>
            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-1">Remaining</span>
          </div>
        </div>

      </div>
    </header>
  );
}

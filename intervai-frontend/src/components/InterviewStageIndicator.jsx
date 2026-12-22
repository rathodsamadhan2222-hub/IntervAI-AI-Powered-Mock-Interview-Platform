import React from 'react';
import { Check, Dot } from 'lucide-react';

export default function InterviewStageIndicator({ currentStageIdx = 1 }) {
  const STAGES = [
    { label: "Resume Analysis", sub: "Personalization mapping" },
    { label: "Technical Questions", sub: "Fundamentals drill" },
    { label: "Coding Challenge", sub: "Compiler sandbox" },
    { label: "AI Evaluation", sub: "Metrics alignment" },
    { label: "Final Report", sub: "Recruiter breakdown" },
  ];

  return (
    <div className="w-full bg-slate-50/50 border-b border-slate-100 px-8 py-3.5 select-none hidden lg:block">
      <div className="max-w-[1200px] mx-auto flex items-center justify-between">
        {STAGES.map((s, idx) => {
          const isCompleted = idx < currentStageIdx;
          const isActive = idx === currentStageIdx;

          return (
            <React.Fragment key={idx}>
              {/* Step indicator */}
              <div className="flex items-center gap-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs shrink-0 transition-all duration-300 ${
                  isCompleted 
                    ? 'bg-emerald-500 text-white shadow-md' 
                    : isActive 
                      ? 'bg-indigo-650 text-white shadow-glow-primary scale-110' 
                      : 'bg-slate-200 text-slate-400'
                }`}>
                  {isCompleted ? <Check size={12} strokeWidth={3} /> : (idx + 1)}
                </div>
                <div className="text-left">
                  <p className={`text-xs font-black uppercase tracking-wider leading-none transition-colors duration-300 ${
                    isCompleted 
                      ? 'text-emerald-600' 
                      : isActive 
                        ? 'text-indigo-650 font-black' 
                        : 'text-slate-400'
                  }`}>
                    {s.label}
                  </p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                    {s.sub}
                  </p>
                </div>
              </div>

              {/* Connecting line */}
              {idx < STAGES.length - 1 && (
                <div className="flex-1 max-w-[80px] h-[2px] mx-4 rounded-full overflow-hidden bg-slate-200">
                  <div className={`h-full bg-emerald-500 transition-all duration-500`} style={{
                    width: isCompleted ? '100%' : '0%'
                  }} />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}

import React from 'react';
import { Award, CheckCircle2, AlertTriangle, Lightbulb } from 'lucide-react';

export default function ResumeAnalysisCard({ score, strengths, weakAreas }) {
  // Determine score color classes
  const getScoreColor = (val) => {
    if (val >= 85) return 'text-emerald-500 bg-emerald-50 border-emerald-100';
    if (val >= 70) return 'text-indigo-500 bg-indigo-50 border-indigo-100';
    return 'text-amber-500 bg-amber-50 border-amber-100';
  };

  return (
    <div className="grid lg:grid-cols-3 gap-8">
      {/* Score Ring Panel */}
      <div className="bg-white/40 border border-slate-100 rounded-3xl p-8 shadow-premium-sm backdrop-blur-md flex flex-col items-center justify-center text-center space-y-4">
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
          <Award size={14} /> Resume Grade
        </h4>
        
        <div className="relative w-36 h-36 flex items-center justify-center">
          {/* Outer circle track */}
          <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="#F1F5F9"
              strokeWidth="8"
              fill="transparent"
            />
            <circle
              cx="50"
              cy="50"
              r="40"
              stroke="url(#premiumGrad)"
              strokeWidth="8"
              fill="transparent"
              strokeDasharray="251.2"
              strokeDashoffset={251.2 - (251.2 * score) / 100}
              strokeLinecap="round"
              className="transition-all duration-1000 ease-out"
            />
            <defs>
              <linearGradient id="premiumGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute flex flex-col items-center justify-center">
            <span className="font-display font-extrabold text-3xl text-slate-800">{score}</span>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Score</span>
          </div>
        </div>

        <p className="text-slate-500 text-xs font-semibold leading-relaxed max-w-[200px]">
          Based on technological alignment, layout clarity, and project descriptions.
        </p>
      </div>

      {/* Strengths & Weaknesses Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Strengths */}
        <div className="bg-white/40 border border-slate-100 rounded-3xl p-8 shadow-premium-sm backdrop-blur-md space-y-4">
          <h4 className="text-xs font-black text-emerald-600 uppercase tracking-widest flex items-center gap-1.5">
            <CheckCircle2 size={14} /> Profile Strengths
          </h4>
          <div className="space-y-3">
            {strengths.length === 0 ? (
              <p className="text-slate-400 text-xs font-medium">No distinct strengths identified yet.</p>
            ) : (
              strengths.map((str, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0 mt-1.5" />
                  <p className="text-slate-600 text-sm font-semibold leading-normal">{str}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Weak Areas */}
        <div className="bg-white/40 border border-slate-100 rounded-3xl p-8 shadow-premium-sm backdrop-blur-md space-y-4">
          <h4 className="text-xs font-black text-rose-500 uppercase tracking-widest flex items-center gap-1.5">
            <AlertTriangle size={14} /> Recommended Growth Areas
          </h4>
          <div className="space-y-3">
            {weakAreas.length === 0 ? (
              <p className="text-slate-400 text-xs font-medium">No growth gaps listed in profile.</p>
            ) : (
              weakAreas.map((weak, idx) => (
                <div key={idx} className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-rose-400 rounded-full shrink-0 mt-1.5" />
                  <p className="text-slate-600 text-sm font-semibold leading-normal">{weak}</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

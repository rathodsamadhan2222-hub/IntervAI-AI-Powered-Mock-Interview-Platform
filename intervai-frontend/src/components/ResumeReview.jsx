import React from 'react';
import { ShieldCheck, Award, MessageSquare, BookOpen, UserCheck } from 'lucide-react';

export default function ResumeReview({ analysis }) {
  if (!analysis) return null;

  const {
    resume_authenticity_score: authenticity,
    project_knowledge_score: projectScore,
    technical_depth: techDepth,
    overall_score: overall,
    recommendation
  } = analysis;

  const getRecommendationBadge = (rec) => {
    const text = (rec || '').toLowerCase();
    if (text.includes('strong hire')) {
      return 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20';
    }
    if (text.includes('no hire') || text.includes('reject')) {
      return 'bg-rose-500/10 text-rose-500 border border-rose-500/20';
    }
    return 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20';
  };

  return (
    <div className="bg-white/40 border border-slate-100 rounded-[2.5rem] p-8 shadow-premium backdrop-blur-md space-y-8">
      <div className="flex items-center gap-3 border-b border-slate-100/60 pb-5">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-primary">
          <ShieldCheck size={22} />
        </div>
        <div className="space-y-0.5">
          <h4 className="font-display font-black text-slate-800 text-lg tracking-tight">Resume Defense & Verification</h4>
          <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">Authenticity & Project Knowledge Scorecard</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid md:grid-cols-4 gap-6">
        {/* Overall */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Overall Defense</span>
          <span className="font-display font-extrabold text-3xl text-slate-800">{overall}%</span>
        </div>

        {/* Authenticity */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Authenticity Score</span>
          <span className="font-display font-extrabold text-3xl text-emerald-600">{authenticity}%</span>
        </div>

        {/* Project Knowledge */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Project Knowledge</span>
          <span className="font-display font-extrabold text-3xl text-indigo-500">{projectScore}%</span>
        </div>

        {/* Technical Depth */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Technical Depth</span>
          <span className="font-display font-extrabold text-3xl text-violet-500">{techDepth}%</span>
        </div>
      </div>

      {/* Recommendation Block */}
      {recommendation && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
              <UserCheck size={12} /> Interviewer Recommendation
            </span>
          </div>

          <div className="p-6 rounded-3xl bg-slate-50/30 border border-slate-100 text-slate-600 text-sm font-medium leading-relaxed space-y-4">
            <div className="whitespace-pre-line font-medium text-slate-600">
              {recommendation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

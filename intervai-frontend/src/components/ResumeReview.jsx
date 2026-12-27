
import { ShieldCheck, UserCheck } from 'lucide-react';

export default function ResumeReview({ analysis }) {
  if (!analysis) return null;

  const {
    resume_authenticity_score: authenticity,
    project_knowledge_score: projectScore,
    technical_depth: techDepth,
    overall_score: overall,
    recommendation
  } = analysis;

  const formatScore = (value) => value == null || !Number.isFinite(Number(value)) ? '—' : `${Number(value)}%`;

  return (
    <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
      <div className="flex items-center gap-3 border-b border-slate-100/60 pb-5">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-primary">
          <ShieldCheck size={22} />
        </div>
        <div className="space-y-0.5">
          <h4 className="text-lg font-semibold tracking-tight text-slate-900">Resume Defense & Verification</h4>
          <p className="text-xs text-slate-500">Authenticity & Project Knowledge Scorecard</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid md:grid-cols-4 gap-6">
        {/* Overall */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-xs text-slate-500">Overall Defense</span>
          <span className="font-display font-extrabold text-3xl text-slate-800">{formatScore(overall)}</span>
        </div>

        {/* Authenticity */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-xs text-slate-500">Authenticity Score</span>
          <span className="font-display font-extrabold text-3xl text-emerald-600">{formatScore(authenticity)}</span>
        </div>

        {/* Project Knowledge */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-xs text-slate-500">Project Knowledge</span>
          <span className="font-display font-extrabold text-3xl text-indigo-500">{formatScore(projectScore)}</span>
        </div>

        {/* Technical Depth */}
        <div className="p-6 bg-slate-50/50 rounded-2xl border border-slate-100 flex flex-col items-center justify-center text-center space-y-1.5">
          <span className="text-xs text-slate-500">Technical Depth</span>
          <span className="font-display font-extrabold text-3xl text-violet-500">{formatScore(techDepth)}</span>
        </div>
      </div>

      {/* Recommendation Block */}
      {recommendation && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs text-slate-500">
              <UserCheck size={12} /> Interviewer Recommendation
            </span>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-6 text-slate-600">
            <div className="whitespace-pre-line font-medium text-slate-600">
              {recommendation}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

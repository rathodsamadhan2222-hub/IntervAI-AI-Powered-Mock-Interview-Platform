import { Award, CheckCircle2, AlertTriangle } from 'lucide-react';

export default function ResumeAnalysisCard({ score, strengths = [], weakAreas = [] }) {
  const strengthItems = Array.isArray(strengths) ? strengths : [];
  const weakItems = Array.isArray(weakAreas) ? weakAreas : [];
  const numericScore = score != null && Number.isFinite(Number(score))
    ? Math.max(0, Math.min(100, Number(score)))
    : null;
  const circumference = 251.2;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className="flex flex-col items-center justify-center space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h4 className="flex items-center gap-2 text-sm font-medium text-slate-600">
          <Award size={16} /> Resume score
        </h4>
        <div className="relative flex h-36 w-36 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
            <circle cx="50" cy="50" r="40" stroke="#E2E8F0" strokeWidth="8" fill="none" />
            {numericScore != null && (
              <circle
                cx="50" cy="50" r="40" stroke="#315A7D" strokeWidth="8" fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={circumference - (circumference * numericScore) / 100}
                strokeLinecap="round"
              />
            )}
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-3xl font-semibold tabular-nums text-slate-900">
              {numericScore == null ? '—' : Math.round(numericScore)}
            </span>
            <span className="text-xs text-slate-500">{numericScore == null ? 'Unavailable' : 'out of 100'}</span>
          </div>
        </div>
        <p className="max-w-[220px] text-sm leading-5 text-slate-500">
          {numericScore == null ? 'No resume score was returned for this analysis.' : 'Score returned by the resume analysis.'}
        </p>
      </section>

      <div className="space-y-6 lg:col-span-2">
        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h4 className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <CheckCircle2 size={16} className="text-emerald-700" /> Profile strengths
          </h4>
          {strengthItems.length === 0 ? (
            <p className="text-sm text-slate-500">No strengths were returned in this analysis.</p>
          ) : strengths.map((item, index) => (
            <div key={index} className="flex items-start gap-3 text-sm text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
              <p>{item}</p>
            </div>
          ))}
        </section>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
          <h4 className="flex items-center gap-2 text-sm font-medium text-slate-700">
            <AlertTriangle size={16} className="text-amber-700" /> Areas to review
          </h4>
          {weakItems.length === 0 ? (
            <p className="text-sm text-slate-500">No improvement areas were returned in this analysis.</p>
          ) : weakAreas.map((item, index) => (
            <div key={index} className="flex items-start gap-3 text-sm text-slate-700">
              <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
              <p>{item}</p>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

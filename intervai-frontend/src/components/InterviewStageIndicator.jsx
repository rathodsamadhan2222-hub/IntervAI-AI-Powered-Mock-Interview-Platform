import { Check } from 'lucide-react';

const STAGES = ['Setup', 'Interview', 'Coding', 'Evaluation', 'Report'];

export default function InterviewStageIndicator({ currentStageIdx = 1 }) {
  return (
    <nav aria-label="Interview progress" className="hidden w-full border-b border-slate-200 bg-white px-6 py-3 lg:block">
      <ol className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        {STAGES.map((label, index) => {
          const complete = index < currentStageIdx;
          const active = index === currentStageIdx;
          return (
            <li key={label} className="flex min-w-0 flex-1 items-center gap-2">
              <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${complete ? 'border-primary bg-primary text-white' : active ? 'border-primary bg-white font-semibold text-primary' : 'border-slate-300 bg-white text-slate-500'}`}>
                {complete ? <Check size={13} /> : index + 1}
              </span>
              <span className={`truncate text-xs ${active ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>{label}</span>
              {index < STAGES.length - 1 && <span className={`h-px min-w-3 flex-1 ${complete ? 'bg-primary' : 'bg-slate-200'}`} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

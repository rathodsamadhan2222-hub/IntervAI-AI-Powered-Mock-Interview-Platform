
import { Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export default function InterviewHeader({
  interviewName = 'Technical interview',
  currentQuestionIndex = 1,
  totalQuestions = 8,
  currentStage = 'Technical interview',
  formattedTime = '60:00',
  timerTier = 'green',
  submitAction = null,
}) {
  const safeTotal = Math.max(1, Number(totalQuestions) || 1);
  const percentCompleted = Math.min(
    100,
    Math.max(0, Math.round((currentQuestionIndex / safeTotal) * 100))
  );

  const timerColor =
    timerTier === 'red'
      ? '#DC2626'
      : timerTier === 'orange'
        ? '#D97706'
        : '#64748B';

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white px-5 py-3 sm:px-8">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-5">
        <div className="flex min-w-0 shrink items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-white">
            I
          </span>

          <div className="min-w-0">
            <p className="font-mono text-[11px] text-slate-500">
              {currentStage}
            </p>
            <h2 className="truncate text-sm font-semibold text-slate-900">
              {interviewName}
            </h2>
          </div>
        </div>

        <div className="hidden min-w-0 max-w-xl flex-1 flex-col items-center md:flex">
          <div className="mb-2 flex w-full items-center justify-between gap-4 text-xs text-slate-500">
            <span>Question {currentQuestionIndex} of {safeTotal}</span>
            <span>{percentCompleted}%</span>
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <motion.div
              className="h-full rounded-full bg-primary"
              initial={{ width: 0 }}
              animate={{ width: `${percentCompleted}%` }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <Clock size={15} style={{ color: timerColor }} />

            <div className="text-right">
              <p className="font-mono text-sm font-medium tabular-nums text-slate-900">
                {formattedTime}
              </p>
              <p className="text-[11px] text-slate-500">Remaining</p>
            </div>
          </div>

          {submitAction}
        </div>
      </div>
    </header>
  );
}

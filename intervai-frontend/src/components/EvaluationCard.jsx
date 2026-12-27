/**
 * EvaluationCard.jsx — Premium AI Evaluation Result Card
 *
 * Displayed immediately after a candidate submits an answer,
 * before loading the next question.
 *
 * Supports both:
 *   • Light theme (for Results Page)
 *   • Dark theme (Zen Focus Mode in Live Interview)
 *
 * Features:
 *   • Large animated circular overall score (0–100)
 *   • Letter grade badge with colour coding
 *   • 6 animated category progress bars
 *   • Strengths / Weaknesses / Improvements sections
 *   • Ideal Answer with similarity % badge
 *   • Interviewer comment callout
 *   • Smooth entry animation via framer-motion
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle, XCircle, Lightbulb, MessageSquare, Star,
  Target, Award, BookOpen, ChevronDown, ChevronUp, TrendingUp,
  AlertTriangle, Brain, Check, X, Activity, Clock
} from 'lucide-react';

// ── Grade colour map ──────────────────────────────────────────────────────────
const GRADE_STYLES = {
  'A+': { bg: 'bg-emerald-100 dark-bg-emerald', text: 'text-emerald-700 dark-text-emerald', ring: '#10B981' },
  'A' : { bg: 'bg-emerald-100 dark-bg-emerald', text: 'text-emerald-700 dark-text-emerald', ring: '#10B981' },
  'A-': { bg: 'bg-teal-100 dark-bg-teal',    text: 'text-teal-700 dark-text-teal',    ring: '#14B8A6' },
  'B+': { bg: 'bg-indigo-100 dark-bg-indigo',  text: 'text-indigo-700 dark-text-indigo',  ring: '#4F46E5' },
  'B' : { bg: 'bg-indigo-100 dark-bg-indigo',  text: 'text-indigo-700 dark-text-indigo',  ring: '#4F46E5' },
  'B-': { bg: 'bg-violet-100 dark-bg-violet',  text: 'text-violet-700 dark-text-violet',  ring: '#7C3AED' },
  'C' : { bg: 'bg-amber-100 dark-bg-amber',   text: 'text-amber-700 dark-text-amber',   ring: '#F59E0B' },
  'D' : { bg: 'bg-orange-100 dark-bg-orange',  text: 'text-orange-700 dark-text-orange',  ring: '#F97316' },
  'F' : { bg: 'bg-red-100 dark-bg-red',     text: 'text-red-700 dark-text-red',     ring: '#EF4444' },
};

const DEFAULT_GRADE_STYLE = { bg: 'bg-gray-100', text: 'text-gray-600', ring: '#6B7280' };

// ── Category definitions ──────────────────────────────────────────────────────
const CATEGORIES = [
  { key: 'technical_accuracy',    label: 'Technical accuracy',  color: '#315A7D', weight: '50%' },
  { key: 'problem_solving',       label: 'Problem solving',     color: '#315A7D', weight: '20%' },
  { key: 'answer_structure',      label: 'Answer structure',    color: '#315A7D', weight: '15%' },
  { key: 'real_world_knowledge',  label: 'Real-world knowledge',color: '#315A7D', weight: '15%' },
];

// ── Animated counting number ──────────────────────────────────────────────────
function CountUp({ target, suffix = '' }) {
  return <>{target}{suffix}</>;
}

// ── Large circular score indicator ───────────────────────────────────────────
function ScoreCircle({ score, grade, dark = false }) {
  const style = GRADE_STYLES[grade] || DEFAULT_GRADE_STYLE;
  const radius = 54;
  const circ   = 2 * Math.PI * radius;
  const numericScore = score != null && Number.isFinite(Number(score))
    ? Math.max(0, Math.min(100, Number(score)))
    : null;
  const pct = numericScore == null ? 0 : numericScore / 100;

  return (
    <div className="relative flex items-center justify-center">
      <svg width="140" height="140" className="-rotate-90">
        {/* Track */}
        <circle cx="70" cy="70" r={radius} fill="none" stroke={dark ? "rgba(255,255,255,0.08)" : "#E5E7EB"} strokeWidth="10" />
        {/* Progress */}
        <motion.circle
          cx="70" cy="70" r={radius}
          fill="none"
          stroke={style.ring}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: circ * (1 - pct) }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`font-display text-4xl font-semibold leading-none tabular-nums ${dark ? 'text-white' : 'text-slate-900'}`}>
          {numericScore == null ? '—' : <CountUp target={Math.round(numericScore)} />}
        </span>
        <span className={`text-xs font-medium ${dark ? 'text-white/50' : 'text-slate-500'}`}>{numericScore == null ? 'Score unavailable' : '/ 100'}</span>
      </div>
    </div>
  );
}

// ── Category progress bar ─────────────────────────────────────────────────────
function CategoryBar({ label, value, color, weight, delay = 0, dark = false }) {
  const numericValue = value != null && Number.isFinite(Number(value))
    ? Math.max(0, Math.min(10, Number(value)))
    : null;
  const pct = numericValue == null ? 0 : numericValue * 10;
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${dark ? 'text-white/80' : 'text-slate-700'}`}>{label}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${dark ? 'bg-white/5 border border-white/10 text-white/50' : 'bg-slate-50 text-slate-400'}`}>{weight}</span>
        </div>
        <span className={`text-sm font-medium tabular-nums ${numericValue == null ? (dark ? 'text-white/50' : 'text-slate-500') : ''}`} style={numericValue == null ? undefined : { color }}>
          {numericValue == null ? 'Not scored' : `${numericValue.toFixed(1)}/10`}
        </span>
      </div>
      <div className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-white/5 border border-white/10' : 'bg-slate-100'}`}>
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, delay: delay * 0.08, ease: 'easeOut' }}
        />
      </div>
    </div>
  );
}

// ── Bullet list section ───────────────────────────────────────────────────────
function BulletSection({ title, items, icon: Icon, iconColor, bgColor, borderColor, dark = false }) {
  const [expanded, setExpanded] = useState(true);
  return (
    <div className={`rounded-3xl border p-6 transition-all duration-300 ${bgColor} ${borderColor}`}>
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center justify-between"
      >
        <p className={`text-xs font-bold uppercase tracking-[0.2em] flex items-center gap-2.5 ${iconColor}`}>
          <Icon size={14} />
          {title}
        </p>
        {expanded ? <ChevronUp size={16} className={dark ? "text-white/40" : "text-slate-400"} /> : <ChevronDown size={16} className={dark ? "text-white/40" : "text-slate-400"} />}
      </button>
      <AnimatePresence>
        {expanded && (
          <motion.ul
            initial={{ height: 0, opacity: 0, marginTop: 0 }}
            animate={{ height: 'auto', opacity: 1, marginTop: 16 }}
            exit={{ height: 0, opacity: 0, marginTop: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="space-y-3 overflow-hidden text-left"
          >
            {Array.isArray(items) && items.length > 0 ? items.map((point, i) => (
              <li key={i} className={`flex items-start gap-3 text-sm leading-relaxed ${dark ? 'text-white/80' : 'text-slate-700'}`}>
                <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${iconColor.replace('text-', 'bg-')}`} />
                <span>{point}</span>
              </li>
            )) : (
              <li className={`text-sm ${dark ? 'text-white/55' : 'text-slate-500'}`}>No items were returned for this section.</li>
            )}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function EvaluationCard({ evaluation, questionIndex, totalQuestions, onNext, nextLoading, dark = false }) {
  const [showIdeal, setShowIdeal] = useState(false);
  const similarityValue = evaluation?.similarity_percentage != null && Number.isFinite(Number(evaluation.similarity_percentage))
    ? Math.max(0, Math.min(100, Number(evaluation.similarity_percentage)))
    : null;

  if (!evaluation) return null;


  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6 max-w-4xl w-full mx-auto"
    >
      {/* ── Warning Banner for Missing Reference Answer ───────────────────── */}
      {evaluation.evaluation_status === 'FAILED' && (
        <div className={`rounded-spatial p-5 border flex gap-4 ${
          dark ? 'bg-red-500/10 border-red-500/20 text-red-200 shadow-xl' : 'bg-red-50 border-red-150 text-red-800 shadow-md'
        }`}>
          <div className="shrink-0 text-red-500">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1">
            <h4 className="font-bold text-sm">Evaluation Reference Unavailable</h4>
            <p className="text-xs opacity-90 leading-relaxed">
              An evaluation could not be completed for this answer. Some comparison data may be unavailable.
            </p>
          </div>
        </div>
      )}

      {/* ── Hero: Score + Grade ─────────────────────────────────────────────── */}
      <div className={`relative overflow-hidden rounded-2xl border p-6 sm:p-8 ${dark ? 'border-white/10 bg-[#19191b] text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
        <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row">
          <div className={`shrink-0 rounded-xl border p-3 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
            <ScoreCircle score={evaluation.overall_score} grade={evaluation.grade} dark={dark} />
          </div>

          <div className="min-w-0 flex-1 space-y-4 text-center sm:text-left">
            <p className={`text-xs font-medium ${dark ? 'text-white/60' : 'text-slate-500'}`}>Evaluation outcome</p>
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              {evaluation.grade && (
                <span className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-lg font-semibold ${dark ? 'border-white/10 bg-white/5 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'}`}>
                  <Award size={18} className="text-primary" /> {evaluation.grade}
                </span>
              )}
              {evaluation.answer_classification && (
                <span className={`rounded-lg border px-3 py-2 text-xs font-medium ${dark ? 'border-white/10 bg-white/5 text-white/80' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                  {evaluation.answer_classification.replace(/_/g, ' ')}
                </span>
              )}
              {evaluation.hiring_recommendation && (
                <span className={`rounded-lg border px-3 py-2 text-xs font-medium ${dark ? 'border-white/10 bg-white/5 text-white/80' : 'border-slate-200 bg-slate-50 text-slate-700'}`}>
                  Recommendation: {evaluation.hiring_recommendation}
                </span>
              )}
            </div>
            {evaluation.interviewer_comment && (
              <div className={`rounded-xl border p-4 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
                <p className={`mb-2 flex items-center gap-2 text-xs font-medium ${dark ? 'text-white/60' : 'text-slate-500'}`}>
                  <MessageSquare size={14} /> Reviewer comment
                </p>
                <p className={`text-sm leading-relaxed ${dark ? 'text-white/90' : 'text-slate-700'}`}>{evaluation.interviewer_comment}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Time Performance ────────────────────────────────────────── */}
      {Number(evaluation.expected_answer_time) > 0 && (
        <div className={`rounded-spatial p-8 transition-all border duration-300 ${dark ? 'bg-white/5 border-white/10 shadow-spatial' : 'glass-card border-slate-150'}`}>
          <h3 className={`text-xs font-bold uppercase tracking-[0.25em] mb-6 flex items-center gap-2.5 ${dark ? 'text-white/40' : 'text-slate-400'}`}>
            <Clock size={14} className="text-primary" />
            Time Performance
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Allocated time</span>
              <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>{Math.floor(evaluation.expected_answer_time / 60)}m {evaluation.expected_answer_time % 60}s</p>
            </div>
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Actual time used</span>
              <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>
                {evaluation.time_spent_sec != null && Number.isFinite(Number(evaluation.time_spent_sec)) ? `${Math.floor(evaluation.time_spent_sec / 60)}m ${evaluation.time_spent_sec % 60}s` : 'Not recorded'}
              </p>
            </div>
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Allocated time used</span>
              <div className="flex items-center gap-2">
                {evaluation.time_spent_sec != null && Number.isFinite(Number(evaluation.time_spent_sec)) ? (
                  <>
                    <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>
                      {Math.round((evaluation.time_spent_sec / evaluation.expected_answer_time) * 100)}%
                    </p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      (evaluation.time_spent_sec / evaluation.expected_answer_time) <= 1.0
                        ? 'bg-slate-100 text-slate-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {evaluation.time_spent_sec / evaluation.expected_answer_time <= 1.0 ? 'Within limit' : 'Over limit'}
                    </span>
                  </>
                ) : (
                  <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>N/A</p>
                )}
              </div>
            </div>
          </div>
          {evaluation.time_spent_sec != null && Number.isFinite(Number(evaluation.time_spent_sec)) && (
            <div className="mt-6 space-y-2">
              <div className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, (evaluation.time_spent_sec / evaluation.expected_answer_time) * 100)}%` }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                  className={`h-full rounded-full ${
                    (evaluation.time_spent_sec / evaluation.expected_answer_time) <= 0.5
                      ? 'bg-amber-500'
                      : (evaluation.time_spent_sec / evaluation.expected_answer_time) <= 1.0
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                  }`}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Semantic Concept Coverage ────────────────────────────────────────── */}
      <div className={`rounded-2xl border p-6 sm:p-8 ${dark ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-white'}`}>
        <h3 className={`mb-6 flex items-center gap-2 text-sm font-medium ${dark ? 'text-white/70' : 'text-slate-700'}`}>
          <Brain size={16} className="text-primary" />
          Concept coverage
        </h3>

        <div className="space-y-6">
          {evaluation.concept_coverage != null && Number.isFinite(Number(evaluation.concept_coverage)) && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className={dark ? 'text-white/80' : 'text-slate-700'}>Concept alignment</span>
                <span className="font-mono text-primary">{Math.max(0, Math.min(100, Number(evaluation.concept_coverage)))}% match</span>
              </div>
              <div className={`h-2 overflow-hidden rounded-full ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
                <div
                  style={{ width: `${Math.max(0, Math.min(100, Number(evaluation.concept_coverage)))}%` }}
                  className="h-full rounded-full bg-primary"
                />
              </div>
            </div>
          )}

          {/* Tags Lists: expected, covered, missing */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            {/* Expected Concepts */}
            <div className="space-y-3">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                <Activity size={10} className="text-slate-450" /> Expected Concepts
              </p>
              <div className="flex flex-wrap gap-2">
                {evaluation.expected_concepts && evaluation.expected_concepts.length > 0 ? (
                  evaluation.expected_concepts.map((concept, i) => (
                    <span key={i} className={`text-xs px-3 py-1.5 rounded-xl font-medium border ${dark ? 'bg-white/5 border-white/10 text-white/80' : 'bg-slate-50 border-slate-100 text-slate-600'}`}>
                      {concept}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Not provided</span>
                )}
              </div>
            </div>

            {/* Covered Concepts */}
            <div className="space-y-3">
              <p className="text-[10px] font-black text-emerald-500 dark:text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                <Check size={10} /> Covered Concepts
              </p>
              <div className="flex flex-wrap gap-2">
                {evaluation.covered_concepts && evaluation.covered_concepts.length > 0 ? (
                  evaluation.covered_concepts.map((concept, i) => (
                    <span key={i} className={`text-xs px-3 py-1.5 rounded-xl font-medium border flex items-center gap-1 bg-emerald-50/50 border-emerald-100/60 text-emerald-700 dark:bg-emerald-950/10 dark:border-emerald-900/30 dark:text-emerald-400`}>
                      <Check size={10} />
                      {concept}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Not provided</span>
                )}
              </div>
            </div>

            {/* Missing Concepts */}
            <div className="space-y-3">
              <p className="text-[10px] font-black text-rose-500 dark:text-rose-400 uppercase tracking-widest flex items-center gap-1.5">
                <X size={10} /> Missing Concepts
              </p>
              <div className="flex flex-wrap gap-2">
                {evaluation.missing_concepts && evaluation.missing_concepts.length > 0 ? (
                  evaluation.missing_concepts.map((concept, i) => (
                    <span key={i} className={`text-xs px-3 py-1.5 rounded-xl font-medium border flex items-center gap-1 bg-rose-50/50 border-rose-100/60 text-rose-700 dark:bg-rose-950/10 dark:border-rose-900/30 dark:text-rose-400`}>
                      <X size={10} />
                      {concept}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Not provided</span>
                )}
              </div>
            </div>
          </div>

          {/* Incorrect Concepts / Mistakes */}
          {evaluation.incorrect_concepts && evaluation.incorrect_concepts.length > 0 && (
            <div className="border-t border-slate-100 dark:border-white/5 pt-5 space-y-3">
              <p className="text-[10px] font-black text-amber-500 dark:text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                <AlertTriangle size={12} /> Technical Mistakes Identified
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {evaluation.incorrect_concepts.map((errText, i) => (
                  <div key={i} className={`text-xs p-4 rounded-2xl border leading-relaxed font-medium ${dark ? 'bg-amber-950/10 border-amber-900/20 text-amber-300/90' : 'bg-amber-50/40 border-amber-100/60 text-amber-800'}`}>
                    {errText}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Category Progress Bars ───────────────────────────────────────────── */}
      <div className={`rounded-spatial p-8 transition-all border duration-300 ${dark ? 'bg-white/5 border-white/10 shadow-spatial' : 'glass-card border-slate-150'}`}>
        <h3 className={`text-xs font-bold uppercase tracking-[0.25em] mb-6 flex items-center gap-2.5 ${dark ? 'text-white/40' : 'text-slate-400'}`}>
          <Target size={14} className="text-primary" />
          Competency Breakdown
        </h3>
        <div className="space-y-5">
          {CATEGORIES.map(({ key, label, color, weight }, i) => (
            <CategoryBar
              key={key}
              label={label}
              value={evaluation[key]}
              color={color}
              weight={weight}
              delay={i}
              dark={dark}
            />
          ))}
        </div>
      </div>

      {/* ── Strengths / Weaknesses / Improvements ────────────────────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <BulletSection
          title="Strengths"
          items={evaluation.strengths}
          icon={CheckCircle}
          iconColor={dark ? "text-emerald-400" : "text-emerald-600"}
          bgColor={dark ? "bg-emerald-950/10 border-emerald-900/30" : "bg-emerald-50/50 border-emerald-100/60"}
          borderColor=""
          dark={dark}
        />
        <BulletSection
          title="Areas for Development"
          items={evaluation.weaknesses}
          icon={XCircle}
          iconColor={dark ? "text-amber-400" : "text-amber-600"}
          bgColor={dark ? "bg-amber-950/10 border-amber-900/30" : "bg-amber-50/50 border-amber-100/60"}
          borderColor=""
          dark={dark}
        />
        <BulletSection
          title="Missing Concepts"
          items={evaluation.missing_topics}
          icon={AlertTriangle}
          iconColor={dark ? "text-rose-400" : "text-rose-600"}
          bgColor={dark ? "bg-rose-950/10 border-rose-900/30" : "bg-rose-50/50 border-rose-100/60"}
          borderColor=""
          dark={dark}
        />
        <BulletSection
          title="Actionable Guidance"
          items={evaluation.improvements}
          icon={Lightbulb}
          iconColor={dark ? "text-indigo-400" : "text-indigo-600"}
          bgColor={dark ? "bg-indigo-950/10 border-indigo-900/30" : "bg-indigo-50/50 border-indigo-100/60"}
          borderColor=""
          dark={dark}
        />
      </div>

      {/* ── Ideal Answer Comparison ──────────────────────────────────────────── */}
      <div className={`rounded-spatial overflow-hidden border transition-all duration-300 ${dark ? 'bg-white/5 border-white/10' : 'glass-card border-slate-150'}`}>
        <button
          onClick={() => setShowIdeal(s => !s)}
          className={`w-full flex items-center justify-between p-6 transition-colors ${dark ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}
        >
          <div className="flex items-center gap-3">
            <BookOpen size={16} className="text-primary" />
            <span className={`text-sm font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>Ideal Answer Comparison</span>
            {evaluation.evaluation_status === 'FAILED' ? (
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                dark ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-red-50 text-red-600 border border-red-100'
              }`}>
                Reference answer unavailable
              </span>
            ) : (
              <span className={`rounded-md border px-3 py-1 text-xs font-medium ${
                similarityValue == null
                  ? (dark ? 'border-white/10 bg-white/5 text-white/60' : 'border-slate-200 bg-slate-50 text-slate-600')
                  : similarityValue >= 80
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : similarityValue >= 60
                      ? 'border-slate-200 bg-slate-100 text-slate-700'
                      : 'border-amber-200 bg-amber-50 text-amber-700'
              }`}>
                {similarityValue == null ? 'Similarity unavailable' : `${Math.round(similarityValue)}% match`}
              </span>
            )}
          </div>
          {showIdeal ? <ChevronUp size={16} className={dark ? "text-white/40" : "text-slate-400"} /> : <ChevronDown size={16} className={dark ? "text-white/40" : "text-slate-400"} />}
        </button>
 
        <AnimatePresence>
          {showIdeal && (
            <motion.div
              initial={{ height: 0 }}
              animate={{ height: 'auto' }}
              exit={{ height: 0 }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="overflow-hidden"
            >
              <div className={`px-6 pb-6 space-y-4 border-t pt-5 ${dark ? 'border-white/10' : 'border-slate-100'}`}>
                {evaluation.evaluation_status === 'FAILED' ? (
                  <div className={`rounded-2xl p-5 relative overflow-hidden ${dark ? 'bg-red-500/5 border border-red-500/10' : 'bg-red-500/[0.02] border border-red-500/10'}`}>
                    <p className="text-xs font-medium text-red-600 mb-3 flex items-center gap-2">
                      <Star size={12} className="fill-red-500 text-red-500" /> Reference answer unavailable
                    </p>
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap font-medium ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                      An expected reference answer was not available, so a semantic comparison could not be performed.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Similarity bar */}
                    {similarityValue != null && (
                      <div>
                        <div className="mb-2 flex justify-between">
                          <span className={`text-xs font-medium ${dark ? 'text-white/60' : 'text-slate-500'}`}>Similarity alignment</span>
                          <span className="text-xs font-medium text-primary">{Math.round(similarityValue)}%</span>
                        </div>
                        <div className={`h-2 overflow-hidden rounded-full ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
                          <div className="h-full rounded-full bg-primary" style={{ width: `${similarityValue}%` }} />
                        </div>
                      </div>
                    )}

                    {/* Ideal answer text */}
                    <div className={`rounded-2xl p-5 relative overflow-hidden ${dark ? 'bg-white/5 border border-white/10' : 'bg-primary/[0.02] border border-primary/10'}`}>
                      <p className="text-[10px] font-bold text-primary uppercase tracking-[0.25em] mb-4 flex items-center gap-2">
                        <Star size={12} className="fill-primary" /> Exemplar Solution
                      </p>
                      <p className={`text-sm leading-relaxed whitespace-pre-wrap font-medium ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                        {evaluation.ideal_answer || 'No reference answer was returned for this question.'}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── Follow-up Question ──────────────────────────────────────────────── */}
      {((evaluation.follow_up_question) || (evaluation.follow_up_questions && evaluation.follow_up_questions.length > 0)) && (
        <div className={`rounded-spatial p-8 border transition-all duration-300 ${dark ? 'bg-white/5 border-white/10 shadow-spatial' : 'glass-card border-slate-150'}`}>
          <h3 className={`text-xs font-bold uppercase tracking-[0.25em] mb-5 flex items-center gap-2.5 ${dark ? 'text-white/40' : 'text-slate-400'}`}>
            <MessageSquare size={14} className="text-primary" />
            Suggested Follow-up Question
          </h3>
          <div className="space-y-3.5">
            {evaluation.follow_up_question ? (
              <div className={`p-4.5 rounded-2xl border flex gap-3 text-left transition-colors ${
                dark 
                  ? 'bg-white/5 border-white/10 hover:bg-white/10' 
                  : 'bg-primary/[0.01] border-primary/5 hover:bg-primary/[0.03]'
              }`}>
                <p className={`text-sm font-medium leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                  {evaluation.follow_up_question}
                </p>
              </div>
            ) : (
              evaluation.follow_up_questions.map((q, idx) => (
                <div key={idx} className={`p-4.5 rounded-2xl border flex gap-3 text-left transition-colors ${
                  dark 
                    ? 'bg-white/5 border-white/10 hover:bg-white/10' 
                    : 'bg-primary/[0.01] border-primary/5 hover:bg-primary/[0.03]'
                }`}>
                  <span className="text-primary font-bold text-sm shrink-0">0{idx + 1}.</span>
                  <p className={`text-sm font-medium leading-relaxed ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                    {q}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── Next Question Button ──────────────────────────────────────────────── */}
      {onNext && (
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNext}
          disabled={nextLoading}
          data-testid="next-question-button"
          className="w-full btn-primary py-5 rounded-2xl text-base font-bold flex items-center justify-center gap-3 disabled:opacity-60 shadow-glow-primary transition-all"
        >
          {nextLoading ? (
            <>
              <svg className="animate-spin w-5 h-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Moving to next question…
            </>
          ) : questionIndex >= totalQuestions ? (
            <>
              <Award size={20} />
              Submit Interview
            </>
          ) : (
            <>
              <TrendingUp size={20} />
              Next question ({questionIndex + 1} of {totalQuestions})
            </>
          )}
        </motion.button>
      )}
    </motion.div>
  );
}

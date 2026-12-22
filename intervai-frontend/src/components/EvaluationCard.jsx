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

import { useState, useEffect } from 'react';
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
  { key: 'technical_accuracy',    label: 'Technical Accuracy',  color: '#10B981', weight: '50%' },
  { key: 'problem_solving',       label: 'Problem Solving',     color: '#4F46E5', weight: '20%' },
  { key: 'answer_structure',      label: 'Answer Structure',    color: '#7C3AED', weight: '15%' },
  { key: 'real_world_knowledge',  label: 'Real-world Knowledge',color: '#F59E0B', weight: '15%' },
];

// ── Animated counting number ──────────────────────────────────────────────────
function CountUp({ target, duration = 1200, suffix = '' }) {
  const [current, setCurrent] = useState(0);
  useEffect(() => {
    const start = performance.now();
    const tick = (now) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out-cubic
      setCurrent(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [target, duration]);
  return <>{current}{suffix}</>;
}

// ── Large circular score indicator ───────────────────────────────────────────
function ScoreCircle({ score, grade, dark = false }) {
  const style = GRADE_STYLES[grade] || DEFAULT_GRADE_STYLE;
  const radius = 54;
  const circ   = 2 * Math.PI * radius;
  const pct    = Math.min(100, Math.max(0, score)) / 100;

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
        <span className={`font-display text-4xl font-black leading-none ${dark ? 'text-white' : 'text-slate-900'}`}>
          <CountUp target={Math.round(score)} duration={1200} />
        </span>
        <span className={`text-xs font-medium ${dark ? 'text-white/40' : 'text-slate-400'}`}>/ 100</span>
      </div>
    </div>
  );
}

// ── Category progress bar ─────────────────────────────────────────────────────
function CategoryBar({ label, value, color, weight, delay = 0, dark = false }) {
  const pct = (value / 10) * 100;
  return (
    <div>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2">
          <span className={`text-sm font-medium ${dark ? 'text-white/80' : 'text-slate-700'}`}>{label}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full ${dark ? 'bg-white/5 border border-white/10 text-white/50' : 'bg-slate-50 text-slate-400'}`}>{weight}</span>
        </div>
        <span className="text-sm font-bold" style={{ color }}>
          <CountUp target={Number(value.toFixed(1)) * 10} duration={900 + delay * 100} />/100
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
            {(items || []).map((point, i) => (
              <li key={i} className={`flex items-start gap-3 text-sm leading-relaxed ${dark ? 'text-white/80' : 'text-slate-700'}`}>
                <span className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${iconColor.replace('text-', 'bg-')}`} />
                <span>{point}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function EvaluationCard({ evaluation, questionIndex, totalQuestions, onNext, nextLoading, dark = false }) {
  const [showIdeal, setShowIdeal] = useState(false);

  if (!evaluation) return null;

  const rawGradeStyle = GRADE_STYLES[evaluation.grade] || DEFAULT_GRADE_STYLE;
  
  // Custom dark-mode grade badge class overrides
  const badgeStyleClass = dark 
    ? `${rawGradeStyle.bg.replace('bg-', 'bg-')}/10 border border-${rawGradeStyle.text.replace('text-', 'border-')}/20 ${rawGradeStyle.text}`
    : `${rawGradeStyle.bg} ${rawGradeStyle.text}`;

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
              No expected answer was found for this question in the database. A semantic similarity comparison could not be calculated, and placeholder/fallback values have been applied.
            </p>
          </div>
        </div>
      )}

      {/* ── Hero: Score + Grade ─────────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-spatial bg-gradient-premium p-8 text-white shadow-spatial">
        <div className="absolute inset-0 bg-mesh-premium opacity-20 -z-10" />
        <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 blur-[80px] -z-10" />
        
        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-8">
          {/* Circular score */}
          <div className="bg-white/10 backdrop-blur-2xl border border-white/20 rounded-spatial p-4 shrink-0">
            <ScoreCircle score={evaluation.overall_score} grade={evaluation.grade} dark={true} />
          </div>

          <div className="flex-1 text-center sm:text-left space-y-4">
            <p className="text-white/60 text-xs font-bold uppercase tracking-[0.3em]">Evaluation Outcome</p>

            {/* Grade, Recommendation & Classification badges */}
            <div className="flex flex-wrap items-center gap-3 justify-center sm:justify-start">
              <span className={`inline-flex items-center gap-2 font-display font-black text-3xl px-6 py-2 rounded-2xl bg-white text-slate-900 shadow-xl`}>
                <Award size={24} className="text-primary" />
                {evaluation.grade}
              </span>
              {evaluation.answer_classification && (
                <span className="inline-flex items-center gap-2 font-display font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-2xl bg-white/20 border border-white/20 text-white shadow-xl">
                  {evaluation.answer_classification.replace(/_/g, ' ')}
                </span>
              )}
              {evaluation.hiring_recommendation && (
                <span className="inline-flex items-center gap-2 font-display font-bold text-xs uppercase tracking-widest px-5 py-3 rounded-2xl bg-white/20 border border-white/20 text-white shadow-xl">
                  Rec: {evaluation.hiring_recommendation}
                </span>
              )}
            </div>

            {/* Interviewer comment */}
            <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10">
              <p className="text-[10px] font-bold text-white/50 uppercase tracking-[0.25em] mb-2.5 flex items-center gap-2">
                <MessageSquare size={12} className="text-white/70" /> Interviewer Comment
              </p>
              <p className="text-sm text-white/90 leading-relaxed font-medium">"{evaluation.interviewer_comment}"</p>
            </div>
          </div>
        </div>
      </div>
 
      {/* ── Time Performance ────────────────────────────────────────── */}
      {evaluation.expected_answer_time && (
        <div className={`rounded-spatial p-8 transition-all border duration-300 ${dark ? 'bg-white/5 border-white/10 shadow-spatial' : 'glass-card border-slate-150'}`}>
          <h3 className={`text-xs font-bold uppercase tracking-[0.25em] mb-6 flex items-center gap-2.5 ${dark ? 'text-white/40' : 'text-slate-400'}`}>
            <Clock size={14} className="text-primary" />
            Time Performance
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Allocated Time</span>
              <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>{Math.floor(evaluation.expected_answer_time / 60)}m {evaluation.expected_answer_time % 60}s</p>
            </div>
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Actual Time Used</span>
              <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>
                {evaluation.time_spent_sec ? `${Math.floor(evaluation.time_spent_sec / 60)}m ${evaluation.time_spent_sec % 60}s` : 'N/A'}
              </p>
            </div>
            <div className="space-y-1">
              <span className={`text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-white/40' : 'text-slate-400'}`}>Time Efficiency</span>
              <div className="flex items-center gap-2">
                {evaluation.time_spent_sec ? (
                  <>
                    <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>
                      {Math.round((evaluation.time_spent_sec / evaluation.expected_answer_time) * 100)}%
                    </p>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      (evaluation.time_spent_sec / evaluation.expected_answer_time) <= 1.0
                        ? 'bg-emerald-500/10 text-emerald-500'
                        : 'bg-rose-500/10 text-rose-500'
                    }`}>
                      {evaluation.time_spent_sec / evaluation.expected_answer_time <= 1.0 ? 'Optimal' : 'Overtime'}
                    </span>
                  </>
                ) : (
                  <p className={`text-xl font-bold ${dark ? 'text-white' : 'text-slate-800'}`}>N/A</p>
                )}
              </div>
            </div>
          </div>
          {evaluation.time_spent_sec && (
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
      <div className={`rounded-spatial p-8 transition-all border duration-300 ${dark ? 'bg-white/5 border-white/10 shadow-spatial' : 'glass-card border-slate-150'}`}>
        <h3 className={`text-xs font-bold uppercase tracking-[0.25em] mb-6 flex items-center gap-2.5 ${dark ? 'text-white/40' : 'text-slate-400'}`}>
          <Brain size={14} className="text-primary" />
          Semantic Concept Coverage
        </h3>

        <div className="space-y-6">
          {/* Concept Coverage progress bar */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs font-bold">
              <span className={dark ? 'text-white/80' : 'text-slate-700'}>Concept Alignment</span>
              <span className="text-primary font-mono">{evaluation.concept_coverage ?? 0}% Match</span>
            </div>
            <div className={`h-2 rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-100'}`}>
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${evaluation.concept_coverage ?? 0}%` }}
                transition={{ duration: 1, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full"
              />
            </div>
          </div>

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
                  <span className="text-xs text-slate-400 font-medium">None defined</span>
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
                  <span className="text-xs text-slate-400 font-medium">None covered</span>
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
                  <span className="text-xs text-slate-400 font-medium">None missed</span>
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
              value={evaluation[key] ?? 0}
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
              <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                evaluation.similarity_percentage >= 80
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : evaluation.similarity_percentage >= 60
                    ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
              }`}>
                {Math.round(evaluation.similarity_percentage)}% match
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
                    <p className="text-[10px] font-bold text-red-500 uppercase tracking-[0.25em] mb-3 flex items-center gap-2">
                      <Star size={12} className="fill-red-500 text-red-500" /> Reference answer unavailable
                    </p>
                    <p className={`text-sm leading-relaxed whitespace-pre-wrap font-medium ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                      Unable to perform semantic comparison because no expected reference answer was generated for this question.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Similarity bar */}
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className={`text-xs font-medium ${dark ? 'text-white/40' : 'text-slate-400'}`}>Similarity alignment</span>
                        <span className="text-xs font-bold text-primary">{Math.round(evaluation.similarity_percentage)}%</span>
                      </div>
                      <div className={`h-2.5 rounded-full overflow-hidden ${dark ? 'bg-white/5 border border-white/10' : 'bg-slate-150'}`}>
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-accent"
                          initial={{ width: 0 }}
                          animate={{ width: `${evaluation.similarity_percentage}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                    </div>

                    {/* Ideal answer text */}
                    <div className={`rounded-2xl p-5 relative overflow-hidden ${dark ? 'bg-white/5 border border-white/10' : 'bg-primary/[0.02] border border-primary/10'}`}>
                      <p className="text-[10px] font-bold text-primary uppercase tracking-[0.25em] mb-4 flex items-center gap-2">
                        <Star size={12} className="fill-primary" /> Exemplar Solution
                      </p>
                      <p className={`text-sm leading-relaxed whitespace-pre-wrap font-medium ${dark ? 'text-slate-200' : 'text-slate-700'}`}>
                        {evaluation.ideal_answer}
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
              Processing Link...
            </>
          ) : questionIndex >= totalQuestions ? (
            <>
              <Award size={20} />
              Finalize Session & Analyze Outcomes
            </>
          ) : (
            <>
              <TrendingUp size={20} />
              Next Phase ({questionIndex + 1} of {totalQuestions})
            </>
          )}
        </motion.button>
      )}
    </motion.div>
  );
}

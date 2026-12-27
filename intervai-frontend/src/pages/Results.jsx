/**
 * Results.jsx — Interview report and session history.
 * Uses the existing interview, evaluation, resume, and report API contracts.
 */
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer
} from 'recharts';
import {
  Download, Brain, Activity, ArrowRight, ChevronDown, Play
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import CodingResults from '../components/CodingResults';
import EvaluationCard from '../components/EvaluationCard';
import IntegrityResultsSection from '../components/IntegrityResultsSection';
import ResumeReview from '../components/ResumeReview';
import { useToast } from '../hooks/useToast';
import {
  getHistory, getScores, downloadPDF
} from '../services/interviewService';
import { getSessionEvaluations } from '../services/evaluationService';
import api from '../services/api';

export default function Results() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [scores, setScores] = useState(null);
  const [evaluations, setEvaluations] = useState(null);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  
  const [loadedSessionId, setLoadedSessionId] = useState(null);
  const loading = loadedSessionId !== sessionId;
  const [downloading, setDownloading] = useState(false);

  // ─── Fetch All Data ────────────────────────────────────────────────────────
  useEffect(() => {
    let active = true;

    const fetchAll = async () => {
      try {
        const promises = [getHistory()];
        if (sessionId) {
          promises.push(getScores(sessionId).catch(() => null));
          promises.push(getSessionEvaluations(sessionId).catch(() => null));
          promises.push(api.get(`/resume/analysis/${sessionId}`).then(response => response.data).catch(() => null));
        }
        const [sessions, scoresData, evaluationsData, resumeAnalysisData] = await Promise.all(promises);
        if (!active) return;
        setHistory(sessions ?? []);
        setScores(scoresData ?? null);
        setEvaluations(evaluationsData ?? null);
        setResumeAnalysis(resumeAnalysisData ?? null);
      } catch (err) {
        if (active) toast.error(err.message || 'Failed to load results.');
      } finally {
        if (active) setLoadedSessionId(sessionId);
      }
    };

    void fetchAll();
    return () => {
      active = false;
    };
  }, [sessionId, toast]);

  const handlePDF = async () => {
    if (!sessionId) return;
    setDownloading(true);
    try {
      await downloadPDF(sessionId);
      toast.success('Performance report downloaded!');
    } catch {
      toast.error('Failed to export PDF.');
    } finally {
      setDownloading(false);
    }
  };

  // ─── Data calculations ──────────────────────────────────────────────────────
  const overallScoreVal = evaluations?.average_score != null
    ? Number(evaluations.average_score)
    : (scores?.overall != null ? Number(scores.overall) * 10 : null);

  const percentScore = overallScoreVal != null && Number.isFinite(overallScoreVal)
    ? Math.max(0, Math.min(100, Math.round(overallScoreVal)))
    : 0;

  const metricDefinitions = [
    ['Technical accuracy', 'technical_accuracy'],
    ['Problem solving', 'problem_solving'],
    ['Answer structure', 'answer_structure'],
    ['Real-world knowledge', 'real_world_knowledge'],
  ];
  const radarData = metricDefinitions.flatMap(([subject, key]) => {
    const values = (evaluations?.questions ?? [])
      .map((question) => question?.[key])
      .filter((value) => value != null && Number.isFinite(Number(value)));
    if (!values.length) return [];
    const average = values.reduce((sum, value) => sum + Number(value), 0) / values.length;
    return [{ subject, value: Math.max(0, Math.min(100, Math.round(average * 10))) }];
  });
  const conceptCoverageValues = (evaluations?.questions ?? [])
    .map((question) => question?.concept_coverage)
    .filter((value) => value != null && Number.isFinite(Number(value)));
  const averageConceptCoverage = conceptCoverageValues.length
    ? Math.round(conceptCoverageValues.reduce((sum, value) => sum + Number(value), 0) / conceptCoverageValues.length)
    : null;

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-slate-50 font-sans text-slate-900">
      <Sidebar />

      {loading && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-50" role="status" aria-live="polite">
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-700 shadow-sm">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-200 border-t-primary" aria-hidden="true" />
            Loading interview report
          </div>
        </div>
      )}

      {/* ─── Main Content ────────────────────────────────────────────────────── */}
      <main className="relative z-10 h-screen flex-1 overflow-y-auto hide-scrollbar">


        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 sm:px-8">
          <div>
            <p className="font-mono text-xs text-slate-500">Interview report</p>
            <h1 className="text-xl font-semibold text-slate-900">{sessionId ? 'Session results' : 'Performance history'}</h1>
          </div>
          <div className="flex items-center gap-3">
            {sessionId && (
              <button
                onClick={handlePDF}
                disabled={downloading}
                className="btn-glass px-4 py-2.5 text-sm flex items-center gap-2 border-slate-200"
              >
                <Download size={14} />
                {downloading ? 'Exporting…' : 'Export PDF'}
              </button>
            )}
            <Link to="/setup" className="btn-primary px-4 py-2.5 text-sm flex items-center gap-2">
              <Play size={14} className="fill-white" />
              New Interview
            </Link>
          </div>
        </header>

        {/* Container */}
        <div className="relative z-10 mx-auto max-w-7xl space-y-10 p-6 sm:p-8">

          {!sessionId ? (
            /* ─── Journey Overview ────────────────────────────────────────── */
            <div className="space-y-8">
              <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Interview history</h2>
              <div className="grid gap-6">
                {history.map((s, i) => (
                  <GlassPanel
                    key={s.id}
                    variant="flat"
                    delay={i * 0.05}
                    className="flex cursor-pointer items-center justify-between border-slate-200 p-5 transition-colors hover:border-primary/40"
                    onClick={() => navigate(`/results/${s.id}`)}
                  >
                    <div className="flex items-center gap-8">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                        <Activity className="h-5 w-5 text-slate-600" />
                      </div>
                      <div>
                        <p className="text-base font-semibold capitalize tracking-tight text-slate-900">{s.domain} Mock Interview</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {new Date(s.started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} • {s.difficulty}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-10">
                      <div className="text-right">
                        <p className="text-2xl font-semibold tabular-nums text-slate-900">{s.score != null && Number.isFinite(Number(s.score)) ? Number(s.score).toFixed(1) : '—'}</p>
                        <p className="text-xs text-slate-500">Score / 10</p>
                      </div>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500">
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </GlassPanel>
                ))}
              </div>
            </div>
          ) : (
            /* ─── Detailed interview report ───────────────────────────────── */
            <div className="space-y-10">

              {/* Interview score */}
              <section
                className="relative flex w-full flex-col items-center justify-center px-6 py-10"
              >
                <div className="relative flex aspect-square w-56 max-w-full items-center justify-center">
                  {/* Progress Ring */}
                  <svg className="absolute w-[110%] h-[110%] -rotate-90" viewBox="0 0 200 200">
                    <circle className="stroke-slate-100" cx="100" cy="100" r="92" strokeWidth="5" fill="none" />
                    <motion.circle
                      className="stroke-primary"
                      cx="100" cy="100" r="92" strokeWidth="5" fill="none"
                      strokeDasharray="578"
                      initial={{ strokeDashoffset: 578 }}
                      animate={{ strokeDashoffset: 578 - (percentScore / 100) * 578 }}
                      transition={{ duration: 2, ease: 'easeOut' }}
                      strokeLinecap="round"
                    />
                  </svg>

                  <div className="relative z-10 text-center">
                    <p className="font-mono text-xs text-slate-500">Overall score</p>
                    <p className="mt-2 text-5xl font-semibold tabular-nums tracking-tight text-slate-900">{overallScoreVal != null && Number.isFinite(overallScoreVal) ? overallScoreVal.toFixed(1) : '—'}</p>
                    <p className="mt-1 text-sm text-slate-500">{overallScoreVal != null ? 'out of 100' : 'Score unavailable'}</p>
                  </div>
                </div>

                {/* Subtext info */}
                <div className="mx-auto mt-8 max-w-xl space-y-3 text-center">
                  <h2 className="text-2xl font-semibold tracking-tight text-slate-900">Interview performance</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Scores and metrics are shown only when they were returned for this session.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-2">
                    {evaluations?.final_grade && <span className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">Grade: {evaluations.final_grade}</span>}
                    {overallScoreVal != null && Number.isFinite(overallScoreVal) && <span className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">Overall score: {overallScoreVal.toFixed(1)}/100</span>}
                    {averageConceptCoverage != null && (
                      <span className="flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700">
                        <Brain size={14} /> Concept Match: {averageConceptCoverage}%
                      </span>
                    )}
                  </div>
                </div>
              </section>

              {/* Resume Analysis Defense Scorecard */}
              {resumeAnalysis && (
                <section className="animate-fade-in">
                  <ResumeReview analysis={resumeAnalysis} />
                </section>
              )}

              {/* Session metrics */}
              {scores && (
                <section className="space-y-8 rounded-2xl border border-slate-200 bg-white p-6 text-left sm:p-8">
                  
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center">
                    <div className="space-y-1">
                      <h3 className="text-xl font-semibold tracking-tight text-slate-900">Interview metrics</h3>
                      <p className="text-xs text-slate-500">
                        Session activity and time metrics
                      </p>
                    </div>
                    <span className="w-fit rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      Session metrics
                    </span>
                  </div>

                  {/* Metrics grid */}
                  <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
                    
                    {/* Metric: Total Time */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Total Duration</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {scores.time_spent_sec != null ? `${Math.floor(scores.time_spent_sec / 60)}m ${scores.time_spent_sec % 60}s` : '—'}
                      </p>
                      <span className="text-xs text-slate-500">Total time logged</span>
                    </div>

                    {/* Metric: Questions Answered */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Questions Answered</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {evaluations?.questions?.length ?? '—'} / {scores?.question_count ?? '—'}
                      </p>
                      <span className="text-xs text-slate-500">Recorded answers</span>
                    </div>

                    {/* Metric: Coding time */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Coding time</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {scores.coding_time_sec != null ? `${Math.floor(scores.coding_time_sec / 60)}m ${scores.coding_time_sec % 60}s` : 'Not recorded'}
                      </p>
                      <span className="text-xs text-slate-500">Coding time recorded</span>
                    </div>

                    {/* Metric: Avg response time */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Avg Response Time</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {scores.average_time_per_question 
                          ? `${Math.floor(scores.average_time_per_question / 60)}m ${Math.round(scores.average_time_per_question % 60)}s` 
                          : '—'
                        }
                      </p>
                      <span className="text-xs text-slate-500">Recorded average</span>
                    </div>

                    {/* Metric: Efficiency */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Interview Efficiency</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {scores.time_spent_sec > 0 && scores.idle_time_sec != null
                          ? `${Math.max(0, Math.min(100, Math.round((1 - (scores.idle_time_sec / scores.time_spent_sec)) * 100)))}%`
                          : '—'
                        }
                      </p>
                      <span className="text-xs text-slate-500">Active focus ratio</span>
                    </div>

                    {/* Metric: Idle time */}
                    <div className="space-y-1">
                      <span className="block text-xs text-slate-500">Idle time</span>
                      <p className="text-2xl font-semibold tabular-nums tracking-tight text-slate-900">
                        {scores.idle_time_sec != null ? `${Math.floor(scores.idle_time_sec / 60)}m ${scores.idle_time_sec % 60}s` : '—'}
                      </p>
                      <span className="mt-1 block text-xs text-slate-500">Recorded idle duration</span>
                    </div>

                  </div>

                  {/* Ratio charts & security behavior logs */}
                  <div className="grid gap-8 border-t border-slate-200 pt-6 md:grid-cols-2">
                    
                    {/* Left: Time breakdown speaking vs thinking vs coding vs idle */}
                    <div className="space-y-6">
                      <p className="flex items-center gap-2 text-sm font-medium text-slate-700">
                        <Activity size={14} className="text-primary" /> Activity breakdown
                      </p>
                      {[
                        { label: 'Speaking', value: scores.speaking_time_sec },
                        { label: 'Thinking', value: scores.thinking_time_sec },
                        { label: 'Coding', value: scores.coding_time_sec },
                        { label: 'Idle', value: scores.idle_time_sec },
                      ].filter((ratio) => Number.isFinite(Number(ratio.value)) && ratio.value != null && Number(ratio.value) >= 0).length > 0 ? (
                        <div className="space-y-4">
                          {(() => {
                            const ratios = [
                              { label: 'Speaking', value: scores.speaking_time_sec },
                              { label: 'Thinking', value: scores.thinking_time_sec },
                              { label: 'Coding', value: scores.coding_time_sec },
                              { label: 'Idle', value: scores.idle_time_sec },
                            ].filter((ratio) => ratio.value != null && Number.isFinite(Number(ratio.value)) && Number(ratio.value) >= 0);
                            const total = ratios.reduce((sum, ratio) => sum + Number(ratio.value), 0);
                            if (total <= 0) return <p className="text-sm text-slate-500">No activity breakdown was recorded.</p>;
                            return ratios.map((ratio) => {
                              const seconds = Number(ratio.value);
                              const percentage = Math.round((seconds / total) * 100);
                              return (
                                <div key={ratio.label}>
                                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-slate-600">
                                    <span>{ratio.label}</span>
                                    <span>{percentage}% · {Math.round(seconds / 60)}m</span>
                                  </div>
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                    <div className="h-full rounded-full bg-primary" style={{ width: `${percentage}%` }} />
                                  </div>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      ) : (
                        <p className="text-sm text-slate-500">No activity breakdown was recorded.</p>
                      )}
                    </div>

                    {/* Right: Security & Integrity Metrics */}
                    <div className="flex flex-col justify-between space-y-5 rounded-xl border border-slate-200 bg-slate-50 p-5">
                      <div className="space-y-4">
                        <p className="text-sm font-medium text-slate-700">
                          Integrity monitoring
                        </p>
                        
                        <div className="space-y-3 text-sm text-slate-600">
                          <div className="flex items-center justify-between">
                            <span>Camera active time:</span>
                            <span className="font-medium text-slate-900">{scores.camera_active_sec != null ? `${Math.round(scores.camera_active_sec / 60)} mins` : 'Not recorded'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Fullscreen active time:</span>
                            <span className="font-medium text-slate-900">{scores.fullscreen_active_sec != null ? `${Math.round(scores.fullscreen_active_sec / 60)} mins` : 'Not recorded'}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Tab switches:</span>
                            <span className={`font-bold ${scores.tab_switch_count > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
                              {scores.tab_switch_count != null ? `${scores.tab_switch_count} switches` : 'Not recorded'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Warnings:</span>
                            <span className={`font-bold ${scores.warning_count > 0 ? 'text-rose-700 font-medium' : 'text-slate-900'}`}>
                              {scores.warning_count != null ? `${scores.warning_count} warnings` : 'Not recorded'}
                            </span>
                          </div>
                        </div>
                      </div>


                    </div>

                  </div>
                </section>
              )}

              {/* Breakdown Grid */}
              <div className="grid grid-cols-12 gap-6">

                {/* Skill scores and summary */}
                <div className="col-span-12 flex flex-col gap-6 lg:col-span-7">
                  {/* Competency Chart */}
                  <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                    <h3 className="text-2xl font-bold text-slate-800">Skill breakdown</h3>
                    {radarData.length > 0 ? (
                      <div className="relative h-[320px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                            <PolarGrid stroke="#E2E8F0" />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748B', fontSize: 11, fontWeight: 500 }} />
                            <Radar name="Skills" dataKey="value" stroke="#315A7D" strokeWidth={2} fill="#315A7D" fillOpacity={0.12} />
                          </RadarChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <p className="flex min-h-48 items-center justify-center text-sm text-slate-500">No competency scores were returned for this session.</p>
                    )}
                  </div>

                </div>

                <aside className="col-span-12 flex flex-col gap-4 lg:col-span-5">
                  <section className="rounded-2xl border border-slate-200 bg-white p-6">
                    <h3 className="text-base font-semibold text-slate-900">Skill summary</h3>
                    <dl className="mt-5 space-y-4">
                      <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                        <dt className="text-sm text-slate-500">Strongest area</dt>
                        <dd className="text-right text-sm font-medium text-slate-900">{evaluations?.best_skill || 'Not available'}</dd>
                      </div>
                      <div className="flex items-start justify-between gap-4">
                        <dt className="text-sm text-slate-500">Growth area</dt>
                        <dd className="text-right text-sm font-medium text-slate-900">{evaluations?.weakest_skill || 'Not available'}</dd>
                      </div>
                    </dl>
                  </section>
                  {evaluations?.verdict && (
                    <section className="flex-1 rounded-2xl border border-slate-200 bg-white p-6">
                      <h3 className="text-base font-semibold text-slate-900">Evaluation summary</h3>
                      <p className="mt-3 text-sm leading-6 text-slate-600">{evaluations.verdict}</p>
                    </section>
                  )}
                </aside>
              </div>

              {/* ─── Integrity Monitoring Audit Report ────────────────────────── */}
              <IntegrityResultsSection sessionId={sessionId} />

              {/* ─── Detailed Question-by-Question Analysis ───────────────────── */}
              {evaluations?.questions && evaluations.questions.length > 0 && (
                <section className="space-y-5 pt-4">
                  <h3 className="flex items-center gap-2.5 text-xl font-semibold text-slate-900">
                    <Brain className="text-primary" size={20} />
                    Answer-by-answer review
                  </h3>
                  <div className="space-y-4">
                    {evaluations.questions.map((q, idx) => {
                      const isExpanded = expandedQuestion === idx;
                      return (
                        <div key={idx} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                          {/* Accordion header */}
                          <button
                            onClick={() => setExpandedQuestion(isExpanded ? null : idx)}
                            className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-5 min-w-0">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-medium text-slate-700">
                                Q{idx + 1}
                              </div>
                              <div className="min-w-0 pr-4">
                                <h4 className="text-base font-bold text-slate-900 truncate leading-tight">{q.question_text}</h4>
                                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                  <span>Score: {q.overall_score != null ? `${Math.round(q.overall_score)}/100` : 'Not scored'}</span>
                                  <span>•</span>
                                  <span>Grade: {q.grade || 'Not graded'}</span>
                                  {q.hiring_recommendation && (
                                    <>
                                      <span>•</span>
                                      <span className="text-indigo-650 font-bold">{q.hiring_recommendation}</span>
                                    </>
                                  )}
                                  {q.time_spent_sec != null && q.expected_answer_time != null && (
                                    <>
                                      <span>•</span>
                                      <span className={q.time_spent_sec <= q.expected_answer_time ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
                                        Time: {q.time_spent_sec}s / {q.expected_answer_time}s
                                      </span>
                                    </>
                                  )}
                                </div>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-3 text-slate-500">
                              <ChevronDown size={20} className={`transition-transform duration-300 ${isExpanded ? 'rotate-180 text-indigo-600' : ''}`} />
                            </div>
                          </button>

                          {/* Accordion content */}
                          <AnimatePresence>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0 }}
                                animate={{ height: 'auto' }}
                                exit={{ height: 0 }}
                                transition={{ duration: 0.3, ease: 'easeInOut' }}
                                className="overflow-hidden"
                              >
                                <div className="space-y-6 border-t border-slate-200 bg-slate-50/60 px-5 pb-6 pt-5">
                                  {/* Candidate Transcript */}
                                  {q.transcript && (
                                    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
                                      <p className="text-xs text-slate-500">Candidate response</p>
                                      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">"{q.transcript}"</p>
                                    </div>
                                  )}
                                  
                                  {/* Deep Evaluation Rubric breakdown */}
                                  <div className="border-t border-slate-200 pt-5">
                                    <EvaluationCard
                                      evaluation={q}
                                      questionIndex={idx}
                                      totalQuestions={evaluations.questions.length}
                                      dark={false}
                                    />
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Coding assessment results */}
              {scores && scores.coding_time_sec > 0 && (
                <div className="pt-12">
                  <CodingResults sessionId={sessionId} />
                </div>
              )}

              <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                  <div className="max-w-xl space-y-2">
                    <h2 className="text-xl font-semibold text-slate-900">Continue your interview practice</h2>
                    <p className="text-sm leading-6 text-slate-600">Review this report when you plan your next practice session.</p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button onClick={handlePDF} disabled={downloading} className="btn-glass inline-flex items-center gap-2 px-4 py-2.5 text-sm">
                      <Download size={16} />
                      {downloading ? 'Exporting…' : 'Export PDF'}
                    </button>
                    <Link to="/setup" className="btn-primary inline-flex items-center gap-2 px-4 py-2.5 text-sm">
                      <Play size={14} />
                      New interview
                    </Link>
                  </div>
                </div>
              </section>

            </div>
          )}

        </div>

        <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500">
          <p>IntervAI · Interview practice workspace</p>
        </footer>
      </main>
    </div>
  );
}

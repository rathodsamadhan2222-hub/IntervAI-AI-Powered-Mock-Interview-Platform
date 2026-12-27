/**
 * CodingResults.jsx — Cinematic performance report card for Coding Rounds.
 * Displays aggregate coding grades, complexity matches, side-by-side Monaco code
 * review comparisons, and optimal exemplar solutions for completed sessions.
 */
import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, Code, AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';

import { getCodingReport } from '../services/codingService';

export default function CodingResults({ sessionId, dark = false }) {
  const [loading, setLoading] = useState(true);
  const [reportData, setReportData] = useState(null);
  const [expandedIdx, setExpandedIdx] = useState(null);
  const [activeTabMap, setActiveTabMap] = useState({}); // { [questionIdx]: 'review' | 'candidate' | 'ideal' }

  // Clean up window.define on unmount
  useEffect(() => {
    return () => {
      if (window.define && window.define.amd) {
        try {
          window.define = undefined;
        } catch {
          // Monaco may have already replaced or locked the AMD loader.
        }
      }
    };
  }, []);

  const handleEditorMount = () => {
    if (window.define && window.define.amd) {
      try {
        window.define = undefined;
      } catch {
          // Monaco may have already replaced or locked the AMD loader.
        }
    }
  };

  useEffect(() => {
    if (!sessionId) return;
    const fetchReport = async () => {
      try {
        const data = await getCodingReport(sessionId);
        setReportData(data);
      } catch (err) {
        console.error('Failed to load coding round report:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchReport();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="py-12 text-center text-slate-400">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
          className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full mx-auto mb-4"
        />
        <p className="text-sm font-medium">Loading coding report…</p>
      </div>
    );
  }

  if (!reportData || !reportData.report) {
    return (
      <div className="py-8 text-center text-slate-400 select-none">
        <AlertTriangle size={32} className="mx-auto mb-3 text-amber-400" />
        <p className="text-sm font-medium">Coding round report is unavailable for this session.</p>
      </div>
    );
  }

  const { report, questions } = reportData;
  const codingQuestions = Array.isArray(questions) ? questions : [];

  return (
    <div className="space-y-8 max-w-4xl w-full mx-auto select-none">
      
      {/* ─── Coding Round Hero Card ────────────────────────────────────────── */}
      <div className={`rounded-2xl border p-6 sm:p-8 ${dark ? 'border-white/10 bg-[#19191b] text-white' : 'border-slate-200 bg-white text-slate-900'}`}>
        <div className="flex flex-col items-center gap-6 text-left md:flex-row">
          
          {/* Big Score Ring */}
          <div className={`flex h-32 w-32 shrink-0 flex-col items-center justify-center rounded-full border ${dark ? 'border-white/15 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
            <span className="text-3xl font-semibold tabular-nums">{report.overall_coding_score != null && Number.isFinite(Number(report.overall_coding_score)) ? Math.round(Number(report.overall_coding_score)) : '—'}</span>
            <span className={`text-xs ${dark ? 'text-white/60' : 'text-slate-500'}`}>Coding score</span>
          </div>

          <div className="flex-1 space-y-4">
            <p className={`text-xs ${dark ? 'text-white/60' : 'text-slate-500'}`}>Coding performance report</p>
            
            <div className="flex flex-wrap items-center gap-3">
              {report.final_grade && <span className={`rounded-lg border px-4 py-2 text-lg font-semibold ${dark ? 'border-white/10 bg-white/5 text-white' : 'border-slate-200 bg-slate-50 text-slate-900'}`}>Grade: {report.final_grade}</span>}
              <span className={`rounded-lg border px-3 py-2 text-xs ${dark ? 'border-white/10 bg-white/5 text-white/70' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>Evaluation report</span>
            </div>

            {/* Verdict summary */}
            <div className={`rounded-xl border p-4 ${dark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-slate-50'}`}>
              <p className={`mb-2 flex items-center gap-2 text-xs font-medium ${dark ? 'text-white/60' : 'text-slate-500'}`}>
                <Brain size={14} /> Reviewer summary
              </p>
              <p className={`whitespace-pre-line text-sm leading-relaxed ${dark ? 'text-white/80' : 'text-slate-700'}`}>
                {report.summary_feedback || 'No summary feedback was returned for this coding round.'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Question Breakdown list ───────────────────────────────────────── */}
      <div className="space-y-4 text-left">
        <h3 className={`text-xs font-black uppercase tracking-[0.25em] mb-4 flex items-center gap-2 ${dark ? 'text-white/40' : 'text-slate-450'}`}>
          <Code size={14} className="text-indigo-500" />
          Challenge Analysis Details
        </h3>

        {codingQuestions.map((q, idx) => {
          const isExpanded = expandedIdx === idx;
          const currentTab = activeTabMap[idx] || 'review';
          const sub = q.submission;
          
          const setTab = (tab) => {
            setActiveTabMap((prev) => ({ ...prev, [idx]: tab }));
          };

          return (
            <div
              key={idx}
              className={`rounded-[28px] border transition-all duration-300 overflow-hidden ${
                dark
                  ? 'bg-white/5 border-white/10 shadow-spatial'
                  : 'bg-white border-slate-100 shadow-premium-sm'
              }`}
            >
              {/* Expandable Header */}
              <button
                onClick={() => setExpandedIdx(isExpanded ? null : idx)}
                className="w-full text-left p-6.5 flex items-center justify-between hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors"
              >
                <div className="flex items-center gap-5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-white/5 flex items-center justify-center shrink-0 text-indigo-600 dark:text-white/60 font-bold text-sm">
                    Q{idx + 1}
                  </div>
                  <div className="min-w-0 pr-4">
                    <h4 className="text-base font-bold text-slate-800 dark:text-white truncate leading-tight">
                      {q.title}
                    </h4>
                    <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider">
                      <span className={(q.difficulty || '').toLowerCase() === 'easy' ? 'text-emerald-700' : 'text-slate-500'}>
                        {q.difficulty || 'Difficulty not specified'}
                      </span>
                      <span>•</span>
                      <span>Score: {sub?.evaluation?.overall_score != null && Number.isFinite(Number(sub.evaluation.overall_score)) ? `${Math.round(Number(sub.evaluation.overall_score))}/100` : 'Not scored'}</span>
                      {sub && (
                        <>
                          <span>•</span>
                          <span>Passed: {sub.test_cases_passed}/{sub.total_test_cases} cases</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                {isExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
              </button>

              {/* Expandable Content Container */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: 'auto' }}
                    exit={{ height: 0 }}
                    transition={{ duration: 0.3, ease: 'easeInOut' }}
                    className="overflow-hidden border-t border-slate-100 dark:border-white/5 bg-slate-50/20 dark:bg-white/1"
                  >
                    <div className="p-6.5 space-y-6">
                      
                      {/* Description & Complexity Constraints */}
                      <div className="space-y-3 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 p-6 rounded-2xl">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Question Specification</p>
                        <p className="text-sm text-slate-650 dark:text-white/80 leading-relaxed font-medium whitespace-pre-line">
                          {q.description}
                        </p>
                        <div className="flex flex-wrap gap-3 mt-3 text-xs font-bold text-slate-400">
                          <span>EXPECTED TIME: {q.expected_time_complexity}</span>
                          <span>|</span>
                          <span>EXPECTED SPACE: {q.expected_space_complexity}</span>
                        </div>
                      </div>

                      {/* No Submission case */}
                      {!sub ? (
                        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/10 border border-amber-100 dark:border-amber-900/30 text-amber-800 dark:text-amber-400 text-sm font-medium">
                          No solution code submitted for this challenge during the interview.
                        </div>
                      ) : (
                        <div className="space-y-5">
                          {/* Inner Tabs: Review, Candidate Code, Ideal Solution */}
                          <div className="flex items-center gap-2 bg-slate-100/50 dark:bg-white/5 p-1 rounded-xl w-fit">
                            <button
                              onClick={() => setTab('review')}
                              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                                currentTab === 'review'
                                  ? 'bg-white dark:bg-[#1e1e1e] text-indigo-600 dark:text-white shadow-sm'
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              Code review
                            </button>
                            <button
                              onClick={() => setTab('candidate')}
                              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                                currentTab === 'candidate'
                                  ? 'bg-white dark:bg-[#1e1e1e] text-indigo-600 dark:text-white shadow-sm'
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              Submitted Code ({sub.language})
                            </button>
                            <button
                              onClick={() => setTab('ideal')}
                              className={`px-4 py-2 text-xs font-bold rounded-lg transition-all ${
                                currentTab === 'ideal'
                                  ? 'bg-white dark:bg-[#1e1e1e] text-indigo-600 dark:text-white shadow-sm'
                                  : 'text-slate-400 hover:text-slate-600'
                              }`}
                            >
                              Optimal solution
                            </button>
                          </div>

                          {/* Tab Contents: AI Review details */}
                          {currentTab === 'review' && sub.evaluation && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="space-y-5 text-sm font-medium"
                            >
                              {/* Evaluated scores metrics block */}
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-4 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Test Case Score</div>
                                  <div className="text-lg font-black text-slate-800 dark:text-white">{sub.evaluation.test_case_score}/70</div>
                                </div>
                                <div className="p-4 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Time Complexity</div>
                                  <div className="text-lg font-black text-slate-800 dark:text-white">{sub.evaluation.time_complexity}</div>
                                </div>
                                <div className="p-4 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Complexity Score</div>
                                  <div className="text-lg font-black text-slate-800 dark:text-white">{sub.evaluation.complexity_score}/20</div>
                                </div>
                                <div className="p-4 bg-white dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                  <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Code Quality</div>
                                  <div className="text-lg font-black text-slate-800 dark:text-white">{sub.evaluation.code_quality_score}/10</div>
                                </div>
                              </div>

                              {/* Feedback comments */}
                              <div className="space-y-2 text-left">
                                <h5 className="text-[10px] font-black text-slate-450 uppercase tracking-widest">Review Comments</h5>
                                <p className="leading-relaxed text-slate-655 dark:text-white/70 bg-white dark:bg-white/5 p-4.5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                  "{sub.evaluation.feedback}"
                                </p>
                              </div>

                              {/* Optimization Suggestions */}
                              {sub.evaluation.optimization_suggestions && (
                                <div className="space-y-2 text-left">
                                  <h5 className="text-[10px] font-black text-slate-450 uppercase tracking-widest">Suggestions for Optimization</h5>
                                  <p className="leading-relaxed text-slate-655 dark:text-white/70 bg-white dark:bg-white/5 p-4.5 border border-slate-100 dark:border-white/5 rounded-2xl">
                                    {sub.evaluation.optimization_suggestions}
                                  </p>
                                </div>
                              )}
                            </motion.div>
                          )}

                          {/* Tab Contents: Candidate code (Read Only Monaco) */}
                          {currentTab === 'candidate' && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="h-[280px] rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10"
                            >
                              <Editor
                                height="100%"
                                language={sub.language === 'cpp' ? 'cpp' : sub.language}
                                theme="vs-dark"
                                value={sub.source_code}
                                onMount={handleEditorMount}
                                options={{
                                  readOnly: true,
                                  minimap: { enabled: false },
                                  fontSize: 13,
                                  lineNumbers: 'on',
                                }}
                              />
                            </motion.div>
                          )}

                          {/* Tab Contents: Ideal Solution Code (Read Only Monaco) */}
                          {currentTab === 'ideal' && (
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="h-[280px] rounded-2xl overflow-hidden border border-slate-150 dark:border-white/10"
                            >
                              <Editor
                                height="100%"
                                language={sub.language === 'cpp' ? 'cpp' : sub.language}
                                theme="vs-dark"
                                value={q.optimal_solution[sub.language] || Object.values(q.optimal_solution)[0] || ''}
                                onMount={handleEditorMount}
                                options={{
                                  readOnly: true,
                                  minimap: { enabled: false },
                                  fontSize: 13,
                                  lineNumbers: 'on',
                                }}
                              />
                            </motion.div>
                          )}

                        </div>
                      )}

                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>

    </div>
  );
}

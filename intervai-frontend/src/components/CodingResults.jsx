/**
 * CodingResults.jsx — Cinematic performance report card for Coding Rounds.
 * Displays aggregate coding grades, complexity matches, side-by-side Monaco code
 * review comparisons, and optimal exemplar solutions for completed sessions.
 */
import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Code, CheckCircle, AlertTriangle, Sparkles, TrendingUp, ChevronDown, ChevronUp, Clock, Shield
} from 'lucide-react';
import GlassPanel from './GlassPanel';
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
        } catch (e) {}
      }
    };
  }, []);

  const handleEditorMount = () => {
    if (window.define && window.define.amd) {
      try {
        window.define = undefined;
      } catch (e) {}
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
        <p className="text-sm font-medium">Extracting compiler reports...</p>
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

  return (
    <div className="space-y-8 max-w-4xl w-full mx-auto select-none">
      
      {/* ─── Coding Round Hero Card ────────────────────────────────────────── */}
      <div className="relative overflow-hidden rounded-[36px] bg-gradient-to-br from-indigo-900 to-slate-950 p-8 text-white shadow-xl">
        <div className="absolute inset-0 bg-mesh-premium opacity-10 -z-10" />
        <div className="absolute top-0 right-0 w-72 h-72 bg-indigo-500/10 blur-[80px] -z-10" />
        
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8 text-left">
          
          {/* Big Score Ring */}
          <div className="w-32 h-32 rounded-full border-4 border-white/15 bg-white/5 flex flex-col items-center justify-center shrink-0 shadow-lg shadow-black/25">
            <span className="text-3xl font-black tracking-tight">{Math.round(report.overall_coding_score)}</span>
            <span className="text-[10px] font-black text-white/50 uppercase tracking-widest">Coding Score</span>
          </div>

          <div className="flex-1 space-y-4">
            <p className="text-white/50 text-[10px] font-black uppercase tracking-[0.3em]">Coding Performance Report</p>
            
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 font-display font-black text-2xl px-5 py-1.5 rounded-2xl bg-white text-slate-900 shadow-xl">
                Grade: {report.final_grade}
              </span>
              <span className="inline-flex items-center gap-2 font-display font-bold text-xs uppercase tracking-widest px-4 py-2.5 rounded-2xl bg-white/10 border border-white/10 text-white shadow-xl">
                Hybrid Evaluation Completed
              </span>
            </div>

            {/* Verdict summary */}
            <div className="bg-white/5 backdrop-blur-md rounded-2xl p-4.5 border border-white/10">
              <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.25em] mb-2 flex items-center gap-1.5">
                <Brain size={12} className="text-white/60" /> Reviewer Summary
              </p>
              <p className="text-sm text-white/80 leading-relaxed font-medium whitespace-pre-line">
                {report.summary_feedback || 'Submission evaluation completed.'}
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

        {questions.map((q, idx) => {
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
                      <span className={q.difficulty.toLowerCase() === 'easy' ? 'text-emerald-500' : 'text-amber-500'}>
                        {q.difficulty}
                      </span>
                      <span>•</span>
                      <span>Score: {sub?.evaluation ? Math.round(sub.evaluation.overall_score) : 0}/100</span>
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
                              AI Code Review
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

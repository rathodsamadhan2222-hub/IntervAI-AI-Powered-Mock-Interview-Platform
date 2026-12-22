/**
 * CodingRound.jsx — Cinematic split-screen coding editor workspace.
 * Progressive question reveal: only one question is shown at a time.
 * Question 2 is never sent to the browser until Question 1 is submitted.
 */
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, Code, Play, Send, ChevronRight, AlertTriangle, CheckCircle, Terminal, HelpCircle, ArrowRight, Lock
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import CodingEditor from '../components/CodingEditor';
import CodingTimer from '../components/CodingTimer';
import CodingProgress from '../components/CodingProgress';
import CustomCursor from '../components/CustomCursor';
import { useToast } from '../hooks/useToast';
import { useIntegrity } from '../context/IntegrityProvider';
import InterviewIntegrityBadge from '../components/InterviewIntegrityBadge';
import InterviewMonitoringPanel from '../components/InterviewMonitoringPanel';
import IntegrityWarnings from '../components/IntegrityWarnings';
import { getSession, updateSessionAnalytics } from '../services/interviewService';
import useOverallTimer from '../hooks/useOverallTimer';
import InterviewHeader from '../components/InterviewHeader';
import InterviewStageIndicator from '../components/InterviewStageIndicator';
import {
  generateCodingQuestions,
  getActiveQuestion,
  runCode,
  submitCode,
  completeCodingRound,
  getCodingProgress,
} from '../services/codingService';


const DOMAIN_NAMES = {
  dsa: 'Data Structures & Algorithms',
  os: 'Operating Systems',
  dbms: 'Database Management Systems',
  cn: 'Computer Networks',
  system_design: 'System Design & Architecture',
  hr: 'Behavioral & Leadership',
  oops: 'Object-Oriented Programming',
  web: 'Web Development',
};

export default function CodingRound() {
  const { startMonitoring, stopMonitoring, mediaStream } = useIntegrity();
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [loading, setLoading] = useState(true);

  // ─── Progressive question state: ONE question at a time ────────────────────
  // activeQuestion: the current visible question (fetched from /coding/active)
  // nextQuestion: the unlocked-but-not-yet-shown Q2, received in submit response
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [nextQuestion, setNextQuestion] = useState(null); // held until user clicks Next
  const [progress, setProgress] = useState({ current: 1, total: 2 });
  const [isLastQuestion, setIsLastQuestion] = useState(false);

  const [session, setSession] = useState(null);
  const [isTimedOut, setIsTimedOut] = useState(false);

  const handleGlobalTimeout = useCallback(async () => {
    setIsTimedOut(true);
    toast.error("⏱ Assessment time expired! Finalizing session...");
    try {
      await completeCodingRound(sessionId);
    } catch {}
    navigate(`/results/${sessionId}`);
  }, [sessionId, navigate, toast]);

  const handleWarningAlert = useCallback((mins) => {
    if (mins === 10) {
      toast.warn("⏱ 10 minutes remaining! Finalize your solution code.");
    } else if (mins === 5) {
      toast.warn("⏱ 5 minutes remaining! Hidden test case execution starting soon.");
    } else if (mins === 1) {
      toast.error("⏱ 1 minute remaining! Final submission pending.");
    }
  }, [toast]);

  const { 
    timeLeft: overallTimeLeft, 
    progress: overallProgress, 
    tier: overallTier, 
    showScreenGlow, 
    formattedTime: overallFormattedTime 
  } = useOverallTimer({
    sessionId,
    startedAt: session?.started_at,
    totalDurationSec: session?.total_duration_sec || 3600,
    onTimeUp: handleGlobalTimeout,
    onWarning: handleWarningAlert,
  });

  // activeQuestion is held in state — see useState above

  // Compiler/Runner states
  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState(null);
  const [activeConsoleTab, setActiveConsoleTab] = useState('description'); // description | console | submission

  // Latest submission outcome for active question
  const [lastSubmission, setLastSubmission] = useState(null);

  // ─── Integrity Monitoring ──────────────────────────────────────────────────
  useEffect(() => {
    startMonitoring(sessionId);
    return () => stopMonitoring();
  }, [sessionId]);

  // ─── Analytics Tracking ───────────────────────────────────────────────────
  const analyticsRef = useRef({
    time_spent_sec: 0,
    coding_time_sec: 0,
    speaking_time_sec: 0,
    thinking_time_sec: 0,
    idle_time_sec: 0,
    camera_active_sec: 0,
    fullscreen_active_sec: 0,
    tab_switch_count: 0,
    warning_count: 0,
  });

  useEffect(() => {
    if (loading || !session) return;

    analyticsRef.current.time_spent_sec = session.time_spent_sec || 0;
    analyticsRef.current.coding_time_sec = session.coding_time_sec || 0;
    analyticsRef.current.speaking_time_sec = session.speaking_time_sec || 0;
    analyticsRef.current.thinking_time_sec = session.thinking_time_sec || 0;
    analyticsRef.current.idle_time_sec = session.idle_time_sec || 0;
    analyticsRef.current.camera_active_sec = session.camera_active_sec || 0;
    analyticsRef.current.fullscreen_active_sec = session.fullscreen_active_sec || 0;
    analyticsRef.current.tab_switch_count = session.tab_switch_count || 0;
    analyticsRef.current.warning_count = session.warning_count || 0;

    const timer = setInterval(() => {
      analyticsRef.current.time_spent_sec += 1;
      analyticsRef.current.coding_time_sec += 1;

      if (document.fullscreenElement || window.innerHeight === window.screen.height) {
        analyticsRef.current.fullscreen_active_sec += 1;
      }

      if (mediaStream && mediaStream.getVideoTracks().some(t => t.readyState === 'live')) {
        analyticsRef.current.camera_active_sec += 1;
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        analyticsRef.current.tab_switch_count += 1;
        toast.warn("⚠️ Security warning: Focus switch detected! Recruiter notification logged.");
        analyticsRef.current.warning_count += 1;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [mediaStream, loading, session, toast]);

  useEffect(() => {
    if (loading || !session) return;

    const pushTimer = setInterval(() => {
      const metrics = analyticsRef.current;
      updateSessionAnalytics(sessionId, {
        time_spent_sec: metrics.time_spent_sec,
        average_time_per_question: metrics.time_spent_sec / (progress.total || 1),
        coding_time_sec: metrics.coding_time_sec,
        speaking_time_sec: metrics.speaking_time_sec,
        thinking_time_sec: metrics.thinking_time_sec,
        idle_time_sec: metrics.idle_time_sec,
        camera_active_sec: metrics.camera_active_sec,
        fullscreen_active_sec: metrics.fullscreen_active_sec,
        tab_switch_count: metrics.tab_switch_count,
        warning_count: metrics.warning_count,
      }).catch(() => {});
    }, 10000);

    return () => clearInterval(pushTimer);
  }, [sessionId, loading, session, progress]);

  // ─── Fetch / Generate Coding Questions (Progressive Reveal) ─────────────────
  useEffect(() => {
    if (!sessionId) return;

    const initCodingRound = async () => {
      setLoading(true);
      try {
        // Step 1: Get session info
        const sess = await getSession(sessionId);
        setSession(sess);

        // Step 2: Ensure questions are generated on the server
        await generateCodingQuestions(sessionId);

        // Step 3: Fetch ONLY the active (first unlocked) question — never preload Q2
        const q = await getActiveQuestion(sessionId);
        setActiveQuestion(q);

        // Step 4: Fetch progress (e.g. { current: 1, total: 2 })
        const prog = await getCodingProgress(sessionId);
        setProgress(prog);
        setIsLastQuestion(prog.current >= prog.total);
      } catch (err) {
        toast.error('Failed to load coding round challenges.');
      } finally {
        setLoading(false);
      }
    };

    initCodingRound();
  }, [sessionId, toast]);

  // ─── Reset submission states when active question changes ────────────────────
  useEffect(() => {
    setConsoleLogs(null);
    setLastSubmission(null);
    setNextQuestion(null);
    setActiveConsoleTab('description');
  }, [activeQuestion?.id]);

  // ─── Run Code (Visible test cases only) ────────────────────────────────────
  const handleRunCode = async (lang, code) => {
    if (!activeQuestion) return;
    setRunLoading(true);
    setActiveConsoleTab('console');
    setConsoleLogs({ title: 'Compiling & Running Visible Test Cases...', text: 'Executing...' });

    try {
      const res = await runCode(sessionId, activeQuestion.id, lang, code);
      setConsoleLogs(res);
    } catch (err) {
      toast.error('Compilation call failed.');
      setConsoleLogs({
        success: false,
        blocked: false,
        error: err.message || 'Execution error.'
      });
    } finally {
      setRunLoading(false);
    }
  };

  // ─── Submit Code (All test cases + AI evaluation) ─────────────────────────
  const handleSubmitCode = async (lang, code) => {
    if (!activeQuestion) return;
    setSubmitLoading(true);
    setActiveConsoleTab('submission');

    try {
      const res = await submitCode(sessionId, activeQuestion.id, lang, code);
      setLastSubmission(res);
      toast.success('Solution submitted successfully!');

      // If backend returned the next unlocked question, store it (but DON'T display yet)
      // The user must click "Next Question" to see it
      if (res.next_question) {
        setNextQuestion(res.next_question);
        setIsLastQuestion(false);
      } else {
        setIsLastQuestion(true);
      }

      // Refresh progress counter
      try {
        const prog = await getCodingProgress(sessionId);
        setProgress(prog);
      } catch {}
    } catch (err) {
      toast.error('Submission request failed.');
      setLastSubmission({
        error: err.message || 'Submission error.'
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  // ─── Complete Coding Round ──────────────────────────────────────────────────
  const handleCompleteRound = async () => {
    try {
      await completeCodingRound(sessionId);
      toast.success('Coding interview completed!');
      navigate(`/results/${sessionId}`);
    } catch (err) {
      toast.error('Failed to finalize interview report.');
    }
  };

  // ─── Load Next Question ─────────────────────────────────────────────────────
  // The next question data is already stored in `nextQuestion` state
  // (received from submit response). Show it when user clicks the button.
  const handleNextQuestion = () => {
    if (!nextQuestion) return;
    setActiveQuestion(nextQuestion);
    setNextQuestion(null);
    setIsLastQuestion(true); // Q2 is always the last
    setProgress(prev => ({ ...prev, current: prev.total }));
    setActiveConsoleTab('description');
    setConsoleLogs(null);
    setLastSubmission(null);
  };

  if (loading) {
    return (
      <div className="flex h-screen bg-slate-900 text-white items-center justify-center">
        <div className="text-center space-y-6">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
            className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto"
          />
          <h2 className="text-2xl font-bold tracking-tight">Synchronizing Coding Playground...</h2>
          <p className="text-slate-400 text-xs tracking-widest uppercase">Fetching coding specifications</p>
        </div>
      </div>
    );
  }

  if (!activeQuestion) {
    return (
      <div className="flex h-screen bg-slate-905 text-white items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle size={48} className="text-amber-500 mx-auto" />
          <h2 className="text-2xl font-bold">No Coding Challenges Configured</h2>
          <p className="text-slate-400">Unable to load coding round for this domain.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-150 overflow-x-hidden transition-all duration-500 ${
      showScreenGlow ? 'ring-[12px] ring-rose-500 ring-inset animate-pulse' : ''
    }`}>
      {/* Timeout Overlay Screen */}
      <AnimatePresence>
        {isTimedOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center text-white"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center space-y-6 max-w-md p-8"
            >
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
                <CheckCircle size={32} />
              </div>
              <h2 className="text-3xl font-black tracking-tight">Interview Completed</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Your answers and session metrics have been securely saved. Please wait while our AI models compile the detailed report...
              </p>
              <div className="flex justify-center items-center gap-3 text-xs text-indigo-400 font-bold uppercase tracking-widest animate-pulse">
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                Generating AI Evaluation...
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <CustomCursor />
      <InterviewIntegrityBadge />
      <InterviewMonitoringPanel />
      <IntegrityWarnings />
      <Sidebar />

      {/* Main split dashboard panel */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden relative z-10">

        {/* Sticky Premium Header */}
        <InterviewHeader 
          interviewName={session?.domain === 'resume' ? 'Resume-Based Technical Interview' : (DOMAIN_NAMES[session?.domain] || 'Technical Assessment')}
          currentQuestionIndex={progress.current}
          totalQuestions={progress.total}
          currentStage="Coding Challenge"
          formattedTime={overallFormattedTime}
          timerProgress={overallProgress}
          timerTier={overallTier}
        />

        {/* Stage Indicator */}
        <InterviewStageIndicator currentStageIdx={session?.domain === 'resume' ? 2 : 2} />

        {/* Cinematic split-screen container */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden bg-slate-50/50 p-6 gap-6">

          {/* Left panel: Description & Output details */}
          <div className="flex-1 lg:flex-[4] flex flex-col gap-6 lg:h-full lg:overflow-hidden min-h-[400px]">
            <GlassPanel variant="flat" className="flex-1 flex flex-col bg-white border-slate-100 overflow-hidden shadow-premium-sm p-0 rounded-[32px]">

              {/* Tab Selector */}
              <div className="flex items-center gap-2 border-b border-slate-100 px-6 py-4 bg-slate-50/40 select-none">
                <button
                  onClick={() => setActiveConsoleTab('description')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeConsoleTab === 'description'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  Description
                </button>
                <button
                  onClick={() => setActiveConsoleTab('console')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeConsoleTab === 'console'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <Terminal size={12} />
                  Run Output
                </button>
                <button
                  onClick={() => setActiveConsoleTab('submission')}
                  className={`px-4 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 ${activeConsoleTab === 'submission'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                    }`}
                >
                  <CheckCircle size={12} />
                  Submission Status
                </button>
              </div>

              {/* Tab Contents */}
              <div className="flex-1 overflow-y-auto p-8 min-h-0">
                <AnimatePresence mode="wait">

                  {/* Tab: Description */}
                  {activeConsoleTab === 'description' && (
                    <motion.div
                      key="description"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-6 text-left"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h2 className="text-2xl font-black text-slate-800 tracking-tight">{activeQuestion.title}</h2>
                          <span className={`text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-lg ${
                            activeQuestion.difficulty === 'easy' 
                              ? 'bg-emerald-50 text-emerald-550 border border-emerald-100' 
                              : activeQuestion.difficulty === 'hard'
                                ? 'bg-rose-50 text-rose-550 border border-rose-100'
                                : 'bg-indigo-50 text-primary border border-indigo-100'
                          }`}>
                            {activeQuestion.difficulty}
                          </span>
                        </div>
                        <span className="inline-block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                          EXPECTED COMPLEXITY: TIME: {activeQuestion.expected_time_complexity} | SPACE: {activeQuestion.expected_space_complexity}
                        </span>
                      </div>

                      <p className="text-sm text-slate-650 leading-relaxed font-medium whitespace-pre-line">
                        {activeQuestion.description}
                      </p>

                      {/* Constraints */}
                      {activeQuestion.constraints && (
                        <div className="space-y-3 border-t border-slate-100 pt-6">
                          <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Constraints</h4>
                          <ul className="space-y-2 list-disc list-inside text-sm text-slate-600 font-medium">
                            {activeQuestion.constraints.map((c, i) => (
                              <li key={i}>{c}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Tab: Console logs (Run Code) */}
                  {activeConsoleTab === 'console' && (
                    <motion.div
                      key="console"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full flex flex-col text-left"
                    >
                      {consoleLogs ? (
                        <div className="space-y-6">
                          <h3 className="text-base font-bold text-slate-800">Test Execution Results</h3>

                          {consoleLogs.results ? (
                            <div className="space-y-4">
                              {consoleLogs.results.map((r, i) => (
                                <div
                                  key={i}
                                  className={`p-5 rounded-2xl border text-sm leading-relaxed font-medium ${r.status === 'PASSED'
                                      ? 'bg-emerald-50/50 border-emerald-100/60 text-emerald-800'
                                      : 'bg-rose-50/50 border-rose-100/60 text-rose-800'
                                    }`}
                                >
                                  <div className="flex items-center justify-between mb-2">
                                    <span className="font-bold text-xs uppercase tracking-wider">Test case #{i + 1}</span>
                                    <span className="font-bold text-xs">{r.status}</span>
                                  </div>
                                  <div className="font-mono text-xs space-y-1 bg-white/40 p-3.5 rounded-xl border border-black/5 mt-1 text-slate-700">
                                    <p><strong>Input:</strong> {r.input}</p>
                                    <p><strong>Expected Output:</strong> {r.expected_output}</p>
                                    <p><strong>Actual Output:</strong> {r.actual_output || 'N/A'}</p>
                                    {r.error_message && <p className="text-rose-600"><strong>Error:</strong> {r.error_message}</p>}
                                    <p className="text-[10px] text-slate-400 mt-1">Execution time: {r.execution_time}s</p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <pre className="font-mono text-xs bg-slate-900 text-slate-200 p-4 rounded-xl overflow-x-auto">
                              {consoleLogs.text || consoleLogs.error || 'Running compile test...'}
                            </pre>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 select-none">
                          <Terminal size={32} className="text-slate-300 mb-3" />
                          <p className="text-sm font-medium">Click "Run Code" to compile and check visible test cases.</p>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Tab: Submissions outcome (Submit Code) */}
                  {activeConsoleTab === 'submission' && (
                    <motion.div
                      key="submission"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="h-full flex flex-col text-left"
                    >
                      {submitLoading ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-4">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ repeat: Infinity, duration: 1.2, ease: 'linear' }}
                            className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full mx-auto"
                          />
                          <p className="text-sm font-bold text-slate-650">Evaluating hidden test cases & analyzing code quality...</p>
                        </div>
                      ) : lastSubmission ? (
                        <div className="space-y-6">
                          <h3 className="text-lg font-bold text-slate-800">Final Submission Outcome</h3>

                          {lastSubmission.evaluation ? (
                            <div className="space-y-6">
                              {/* Overall score card */}
                              <div className="p-6 rounded-3xl bg-indigo-50/50 border border-indigo-100/60 flex items-center justify-between">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aggregate Rating</div>
                                  <div className="text-3xl font-black text-indigo-700">{lastSubmission.evaluation.overall_score}/100</div>
                                  <div className="text-xs font-bold text-slate-450 uppercase">GRADE: {lastSubmission.evaluation.grade}</div>
                                </div>
                                <div className="text-right space-y-1 text-xs font-bold text-slate-600">
                                  <p>Test Cases Passed: {lastSubmission.test_cases_passed}/{lastSubmission.total_test_cases}</p>
                                  <p>Test Case Score: {lastSubmission.evaluation.test_case_score}/70</p>
                                  <p>Time Complexity Score: {lastSubmission.evaluation.complexity_score}/20</p>
                                  <p>Code Quality Score: {lastSubmission.evaluation.code_quality_score}/10</p>
                                </div>
                              </div>

                              {/* AI Feedback */}
                              <div className="space-y-3.5 border-t border-slate-100 pt-5">
                                <h4 className="text-xs font-black text-slate-450 uppercase tracking-widest">AI Code Review & Analysis</h4>
                                <div className="grid grid-cols-2 gap-4 text-xs font-bold text-slate-500 mb-2">
                                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                                    Analyzed Time Complexity: <span className="text-indigo-650">{lastSubmission.evaluation.time_complexity}</span>
                                  </div>
                                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                                    Analyzed Space Complexity: <span className="text-indigo-650">{lastSubmission.evaluation.space_complexity}</span>
                                  </div>
                                </div>
                                <p className="text-sm leading-relaxed text-slate-650 font-medium whitespace-pre-wrap bg-slate-50 border border-slate-100 p-4.5 rounded-2xl">
                                  "{lastSubmission.evaluation.feedback}"
                                </p>
                              </div>

                              {/* Suggestions */}
                              {lastSubmission.evaluation.optimization_suggestions && (
                                <div className="space-y-2 border-t border-slate-100 pt-5">
                                  <h4 className="text-xs font-black text-slate-450 uppercase tracking-widest">Optimization Recommendations</h4>
                                  <p className="text-sm leading-relaxed text-slate-650 font-medium whitespace-pre-wrap">
                                    {lastSubmission.evaluation.optimization_suggestions}
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-100 text-rose-800 text-sm font-medium">
                              <p><strong>Submission Error:</strong> {lastSubmission.error || 'Code failed compilation check. Please check run console logs.'}</p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 select-none">
                          <CheckCircle size={32} className="text-slate-300 mb-3" />
                          <p className="text-sm font-medium">Click "Submit Solution" to compile, run hidden test cases, and trigger code review.</p>
                        </div>
                      )}
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

              {/* Bottom Nav: Proceed buttons */}
              {lastSubmission && lastSubmission.evaluation && (
                <div className="p-6 border-t border-slate-100 flex justify-between items-center shrink-0 bg-slate-50/20 select-none">
                  {/* Progress label */}
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                    Question {progress.current} of {progress.total}
                  </span>
                  <div>
                    {nextQuestion ? (
                      // Q1 done — next question was unlocked in the submit response
                      <button
                        onClick={handleNextQuestion}
                        className="btn-primary px-6 py-3 text-xs rounded-xl font-bold flex items-center gap-2 shadow-glow-primary"
                      >
                        Next Coding Problem
                        <ChevronRight size={14} />
                      </button>
                    ) : (
                      // All questions done — end the round
                      <button
                        onClick={handleCompleteRound}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-500/20 px-8 py-3 text-xs rounded-xl font-bold flex items-center gap-2.5 transition-all active:scale-95"
                      >
                        Complete Coding Round
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </GlassPanel>
          </div>

          {/* Right panel: Editor Workspace (Monaco) */}
          <div className="flex-1 lg:flex-[6] h-full overflow-hidden flex flex-col min-h-[500px]">
            <CodingEditor
              key={activeQuestion.id}
              sessionId={sessionId}
              activeQuestionId={activeQuestion.id}
              starterCodes={activeQuestion.starter_code}
              onRun={handleRunCode}
              onSubmit={handleSubmitCode}
              runLoading={runLoading}
              submitLoading={submitLoading}
            />
          </div>

        </div>

      </main>
    </div>
  );
}


/**
 * CodingRound.jsx — Cinematic split-screen coding editor workspace.
 * The candidate can navigate all coding questions and submit the complete test once.
 */
import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ChevronRight,
  AlertTriangle,
  CheckCircle,
  Terminal,
  ArrowRight,
} from 'lucide-react';

import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import CodingEditor from '../components/CodingEditor';
import { useToast } from '../hooks/useToast';
import { useIntegrity } from '../context/integrityContext';
import InterviewIntegrityBadge from '../components/InterviewIntegrityBadge';
import InterviewMonitoringPanel from '../components/InterviewMonitoringPanel';
import IntegrityWarnings from '../components/IntegrityWarnings';
import {
  getSession,
  updateSessionAnalytics,
} from '../services/interviewService';
import useOverallTimer from '../hooks/useOverallTimer';
import InterviewHeader from '../components/InterviewHeader';
import InterviewStageIndicator from '../components/InterviewStageIndicator';
import {
  generateCodingQuestions,
  getCodingQuestions,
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

  const [loadedSessionId, setLoadedSessionId] = useState(null);
  const loading = loadedSessionId !== sessionId;

  // Whole-test question state
  const [codingQuestions, setCodingQuestions] = useState([]);
  const [activeQuestionIndex, setActiveQuestionIndex] = useState(0);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [progress, setProgress] = useState({ current: 1, total: 2 });

  const [session, setSession] = useState(null);
  const [isTimedOut, setIsTimedOut] = useState(false);

  const submitWholeTestRef = useRef(null);
  const submittingWholeTestRef = useRef(false);

  const [runLoading, setRunLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [consoleLogs, setConsoleLogs] = useState(null);
  const [activeConsoleTab, setActiveConsoleTab] = useState('description');

  const [lastSubmission, setLastSubmission] = useState(null);
  const [finalSubmitProgress, setFinalSubmitProgress] = useState({
    current: 0,
    total: 0,
  });

  const handleGlobalTimeout = useCallback(async () => {
    setIsTimedOut(true);
    toast.error(
      'Assessment time expired. Submitting the complete coding test...',
    );

    try {
      if (submitWholeTestRef.current) {
        await submitWholeTestRef.current({ skipConfirm: true });
      } else {
        await completeCodingRound(sessionId);
        navigate(`/results/${sessionId}`);
      }
    } catch {
      console.warn(
        '[CodingRound] Whole-test submission failed after timeout; finalizing with saved submissions.',
      );

      try {
        await completeCodingRound(sessionId);
      } catch {
        console.warn(
          '[CodingRound] Backend could not finalize the timed-out coding round.',
        );
      }

      navigate(`/results/${sessionId}`);
    }
  }, [sessionId, navigate, toast]);

  const handleWarningAlert = useCallback((mins) => {
    if (mins === 10) {
      toast.warn('⏱ 10 minutes remaining! Finalize your solution code.');
    } else if (mins === 5) {
      toast.warn('⏱ 5 minutes remaining! Hidden test case execution starting soon.');
    } else if (mins === 1) {
      toast.error('⏱ 1 minute remaining! Final submission pending.');
    }
  }, [toast]);

  const {
    progress: overallProgress,
    tier: overallTier,
    showScreenGlow,
    formattedTime: overallFormattedTime,
  } = useOverallTimer({
    sessionId,
    startedAt: session?.started_at,
    totalDurationSec: session?.total_duration_sec || 3600,
    onTimeUp: handleGlobalTimeout,
    onWarning: handleWarningAlert,
  });

  // Integrity monitoring
  useEffect(() => {
    startMonitoring(sessionId);
    return () => stopMonitoring();
  }, [sessionId, startMonitoring, stopMonitoring]);

  // Analytics tracking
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

      if (
        document.fullscreenElement ||
        window.innerHeight === window.screen.height
      ) {
        analyticsRef.current.fullscreen_active_sec += 1;
      }

      if (
        mediaStream &&
        mediaStream.getVideoTracks().some((track) => track.readyState === 'live')
      ) {
        analyticsRef.current.camera_active_sec += 1;
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        analyticsRef.current.tab_switch_count += 1;
        toast.warn(
          'Focus change detected. Please return to the assessment window.',
        );
        analyticsRef.current.warning_count += 1;
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener(
        'visibilitychange',
        handleVisibilityChange,
      );
    };
  }, [mediaStream, loading, session, toast]);

  useEffect(() => {
    if (loading || !session) return;

    const pushTimer = setInterval(() => {
      const metrics = analyticsRef.current;

      updateSessionAnalytics(sessionId, {
        time_spent_sec: metrics.time_spent_sec,
        average_time_per_question:
          metrics.time_spent_sec / (progress.total || 1),
        coding_time_sec: metrics.coding_time_sec,
        speaking_time_sec: metrics.speaking_time_sec,
        thinking_time_sec: metrics.thinking_time_sec,
        idle_time_sec: metrics.idle_time_sec,
        camera_active_sec: metrics.camera_active_sec,
        fullscreen_active_sec: metrics.fullscreen_active_sec,
        tab_switch_count: metrics.tab_switch_count,
        warning_count: metrics.warning_count,
      }).catch((error) => {
        console.warn(
          '[CodingRound] Failed to persist coding analytics:',
          error,
        );
      });
    }, 10000);

    return () => clearInterval(pushTimer);
  }, [sessionId, loading, session, progress]);

  // Fetch and generate coding questions
  useEffect(() => {
    if (!sessionId) return undefined;

    let active = true;

    const initCodingRound = async () => {
      try {
        const sess = await getSession(sessionId);
        if (!active) return;

        setSession(sess);

        await generateCodingQuestions(sessionId);
        if (!active) return;

        const [allQuestions, prog] = await Promise.all([
          getCodingQuestions(sessionId),
          getCodingProgress(sessionId),
        ]);

        if (!active) return;

        if (!Array.isArray(allQuestions) || allQuestions.length === 0) {
          throw new Error(
            'No coding questions were generated for this session.',
          );
        }

        setCodingQuestions(allQuestions);

        const initialIndex = Math.min(
          Math.max((Number(prog?.current) || 1) - 1, 0),
          allQuestions.length - 1,
        );

        setActiveQuestionIndex(initialIndex);
        setActiveQuestion(allQuestions[initialIndex]);

        setProgress({
          current: initialIndex + 1,
          total: allQuestions.length,
        });
      } catch (error) {
        console.error('[CodingRound] Failed to initialize coding round:', error);

        if (active) {
          toast.error('Failed to load coding round challenges.');
        }
      } finally {
        if (active) {
          setLoadedSessionId(sessionId);
        }
      }
    };

    void initCodingRound();

    return () => {
      active = false;
    };
  }, [sessionId, toast]);

  // Run code
  const handleRunCode = async (lang, code) => {
    if (!activeQuestion) return;

    setRunLoading(true);
    setActiveConsoleTab('console');

    setConsoleLogs({
      title: 'Compiling & Running Visible Test Cases...',
      text: 'Executing...',
    });

    try {
      const res = await runCode(
        sessionId,
        activeQuestion.id,
        lang,
        code,
      );

      setConsoleLogs(res);
    } catch (err) {
      toast.error('Compilation call failed.');

      setConsoleLogs({
        success: false,
        blocked: false,
        error: err.message || 'Execution error.',
      });
    } finally {
      setRunLoading(false);
    }
  };

  // Submit the complete coding assessment
  const handleSubmitWholeTest = useCallback(
    async ({ skipConfirm = false } = {}) => {
      if (submittingWholeTestRef.current || submitLoading) return;

      if (!skipConfirm) {
        const confirmed = window.confirm(
          'Submit the entire coding test? All coding answers will be evaluated and you will not be able to edit them afterward.',
        );

        if (!confirmed) return;
      }

      submittingWholeTestRef.current = true;
      setSubmitLoading(true);
      setActiveConsoleTab('submission');
      setLastSubmission(null);

      try {
        const questions = codingQuestions.length
          ? codingQuestions
          : await getCodingQuestions(sessionId);

        if (!Array.isArray(questions) || questions.length === 0) {
          throw new Error('No coding questions are available to submit.');
        }

        const supportedLanguages = [
          'python',
          'javascript',
          'java',
          'cpp',
        ];

        const total = questions.length;

        for (let index = 0; index < total; index += 1) {
          const question = questions[index];

          const codeStorageKey = `interv_save_${sessionId}_${question.id}`;
          const languageStorageKey = `interv_lang_${sessionId}_${question.id}`;

          const starterCodes =
            typeof question.starter_code === 'string'
              ? JSON.parse(question.starter_code)
              : question.starter_code || {};

          let savedCodeMap = {};

          try {
            const savedDraft = window.localStorage.getItem(codeStorageKey);

            if (savedDraft) {
              const parsed = JSON.parse(savedDraft);

              if (
                parsed &&
                typeof parsed === 'object' &&
                !Array.isArray(parsed)
              ) {
                savedCodeMap = parsed;
              }
            }
          } catch (storageError) {
            console.warn(
              `[CodingRound] Could not read draft for question ${question.id}:`,
              storageError,
            );
          }

          let language = 'python';

          try {
            const storedLanguage =
              window.localStorage.getItem(languageStorageKey);

            if (supportedLanguages.includes(storedLanguage)) {
              language = storedLanguage;
            } else {
              const editedLanguage = supportedLanguages.find(
                (candidate) =>
                  typeof savedCodeMap[candidate] === 'string' &&
                  typeof starterCodes[candidate] === 'string' &&
                  savedCodeMap[candidate] !== starterCodes[candidate],
              );

              if (editedLanguage) {
                language = editedLanguage;
              }
            }
          } catch (storageError) {
            console.warn(
              `[CodingRound] Could not read language for question ${question.id}:`,
              storageError,
            );
          }

          const sourceCode =
            typeof savedCodeMap[language] === 'string'
              ? savedCodeMap[language]
              : starterCodes[language] || '';

          const result = await submitCode(
            sessionId,
            question.id,
            language,
            sourceCode,
          );

          setLastSubmission(result);

          setFinalSubmitProgress({
            current: index + 1,
            total,
          });
        }

        await completeCodingRound(sessionId);

        toast.success(
          'Coding test submitted successfully. Your report is ready.',
        );

        navigate(`/results/${sessionId}`);
      } catch (error) {
        const message =
          error?.response?.data?.detail ||
          error?.message ||
          'Could not submit the complete coding test.';

        toast.error(message);

        if (skipConfirm) throw error;
      } finally {
        submittingWholeTestRef.current = false;
        setSubmitLoading(false);
      }
    },
    [sessionId, codingQuestions, submitLoading, toast, navigate],
  );

  // Make the same whole-test flow available to the assessment timeout.
  useEffect(() => {
    submitWholeTestRef.current = handleSubmitWholeTest;
  }, [handleSubmitWholeTest]);

  // Navigate between questions
  const handleQuestionChange = (nextIndex) => {
    if (
      nextIndex < 0 ||
      nextIndex >= codingQuestions.length
    ) {
      return;
    }

    setActiveQuestionIndex(nextIndex);
    setActiveQuestion(codingQuestions[nextIndex]);

    setProgress({
      current: nextIndex + 1,
      total: codingQuestions.length,
    });

    setActiveConsoleTab('description');
    setConsoleLogs(null);
    setLastSubmission(null);
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900 text-white">
        <div className="space-y-6 text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{
              repeat: Infinity,
              duration: 1.2,
              ease: 'linear',
            }}
            className="mx-auto h-12 w-12 rounded-full border-4 border-indigo-500 border-t-transparent"
          />

          <h2 className="text-2xl font-bold tracking-tight">
            Loading coding assessment
          </h2>

          <p className="text-xs uppercase tracking-widest text-slate-400">
            Loading coding questions
          </p>
        </div>
      </div>
    );
  }

  if (!activeQuestion) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-900 text-white">
        <div className="space-y-4 text-center">
          <AlertTriangle
            size={48}
            className="mx-auto text-amber-500"
          />

          <h2 className="text-2xl font-bold">
            No coding questions available
          </h2>

          <p className="text-slate-400">
            Unable to load coding round for this domain.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex min-h-screen overflow-x-hidden bg-white font-sans text-slate-900 selection:bg-indigo-150 transition-all duration-500 ${
        showScreenGlow
          ? 'ring-[12px] ring-inset ring-rose-500'
          : ''
      }`}
    >
      {/* Timeout overlay */}
      <AnimatePresence>
        {isTimedOut && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950/85 text-white backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-md space-y-6 p-8 text-center"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/20 text-emerald-400">
                <CheckCircle size={32} />
              </div>

              <h2 className="text-3xl font-black tracking-tight">
                Coding assessment completed
              </h2>

              <p className="text-sm leading-relaxed text-slate-400">
                Your responses have been submitted. The session report is being prepared.
              </p>

              <div className="flex items-center justify-center gap-3 text-xs font-bold uppercase tracking-widest text-indigo-400">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-400 border-t-transparent" />
                Preparing assessment report…
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <InterviewIntegrityBadge />

      {/* Compact floating webcam monitoring panel */}
      <div className="fixed bottom-4 right-4 z-[40] w-[240px] max-w-[calc(100vw-2rem)]">
        <InterviewMonitoringPanel />
      </div>

      <IntegrityWarnings />
      <Sidebar />

      {/* Main dashboard */}
      <main className="relative z-10 flex h-screen flex-1 flex-col overflow-hidden">

        {/* Header: timer and Submit Coding Test button */}
        <InterviewHeader
          interviewName={
            session?.domain === 'resume'
              ? 'Resume-Based Technical Interview'
              : DOMAIN_NAMES[session?.domain] || 'Technical Assessment'
          }
          currentQuestionIndex={progress.current}
          totalQuestions={progress.total}
          currentStage="Coding Challenge"
          formattedTime={overallFormattedTime}
          timerProgress={overallProgress}
          timerTier={overallTier}
          submitAction={
            <button
              type="button"
              onClick={() => handleSubmitWholeTest()}
              disabled={submitLoading || runLoading}
              data-testid="submit-coding-test-button"
              aria-label="Submit the complete coding test"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#24445F] focus:outline-none focus:ring-4 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Submitting...
                </>
              ) : (
                <>
                  Submit Coding Test
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          }
        />

        {/* Stage indicator */}
        <InterviewStageIndicator currentStageIdx={2} />

        {/* Coding workspace */}
        <div className="flex flex-1 flex-col gap-6 overflow-y-auto bg-slate-50/50 p-6 lg:flex-row lg:overflow-hidden">

          {/* Left panel: Question and output */}
          <div className="flex min-h-[400px] flex-1 flex-col gap-6 lg:h-full lg:flex-[4] lg:overflow-hidden">
            <GlassPanel
              variant="flat"
              className="flex flex-1 flex-col overflow-hidden rounded-[32px] border-slate-100 bg-white p-0 shadow-premium-sm"
            >

              {/* Tab selector */}
              <div className="flex select-none items-center gap-2 border-b border-slate-100 bg-slate-50/40 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setActiveConsoleTab('description')}
                  className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    activeConsoleTab === 'description'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  Description
                </button>

                <button
                  type="button"
                  onClick={() => setActiveConsoleTab('console')}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    activeConsoleTab === 'console'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <Terminal size={12} />
                  Run Output
                </button>

                <button
                  type="button"
                  onClick={() => setActiveConsoleTab('submission')}
                  className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
                    activeConsoleTab === 'submission'
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <CheckCircle size={12} />
                  Whole Test Submission
                </button>
              </div>

              {/* Tab contents */}
              <div className="min-h-0 flex-1 overflow-y-auto p-8">
                <AnimatePresence mode="wait">

                  {/* Description tab */}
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
                          <h2 className="text-2xl font-black tracking-tight text-slate-800">
                            {activeQuestion.title}
                          </h2>

                          <span
                            className={`rounded-lg border px-2.5 py-1 text-[9px] font-black uppercase tracking-widest ${
                              activeQuestion.difficulty === 'easy'
                                ? 'border-emerald-100 bg-emerald-50 text-emerald-550'
                                : activeQuestion.difficulty === 'hard'
                                  ? 'border-rose-100 bg-rose-50 text-rose-550'
                                  : 'border-indigo-100 bg-indigo-50 text-primary'
                            }`}
                          >
                            {activeQuestion.difficulty}
                          </span>
                        </div>

                        <span className="inline-block text-[10px] font-black uppercase tracking-widest text-slate-400">
                          EXPECTED COMPLEXITY: TIME: {activeQuestion.expected_time_complexity} | SPACE: {activeQuestion.expected_space_complexity}
                        </span>
                      </div>

                      <p className="whitespace-pre-line text-sm font-medium leading-relaxed text-slate-650">
                        {activeQuestion.description}
                      </p>

                      {activeQuestion.constraints && (
                        <div className="space-y-3 border-t border-slate-100 pt-6">
                          <h4 className="text-xs font-black uppercase tracking-widest text-slate-400">
                            Constraints
                          </h4>

                          <ul className="list-inside list-disc space-y-2 text-sm font-medium text-slate-600">
                            {activeQuestion.constraints.map((constraint, index) => (
                              <li key={index}>{constraint}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Run output tab */}
                  {activeConsoleTab === 'console' && (
                    <motion.div
                      key="console"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex h-full flex-col text-left"
                    >
                      {consoleLogs ? (
                        <div className="space-y-6">
                          <h3 className="text-base font-bold text-slate-800">
                            Test Execution Results
                          </h3>

                          {consoleLogs.results ? (
                            <div className="space-y-4">
                              {consoleLogs.results.map((result, index) => (
                                <div
                                  key={index}
                                  className={`rounded-2xl border p-5 text-sm font-medium leading-relaxed ${
                                    result.status === 'PASSED'
                                      ? 'border-emerald-100/60 bg-emerald-50/50 text-emerald-800'
                                      : 'border-rose-100/60 bg-rose-50/50 text-rose-800'
                                  }`}
                                >
                                  <div className="mb-2 flex items-center justify-between">
                                    <span className="text-xs font-bold uppercase tracking-wider">
                                      Test case #{index + 1}
                                    </span>
                                    <span className="text-xs font-bold">
                                      {result.status}
                                    </span>
                                  </div>

                                  <div className="mt-1 space-y-1 rounded-xl border border-black/5 bg-white/40 p-3.5 font-mono text-xs text-slate-700">
                                    <p>
                                      <strong>Input:</strong> {result.input}
                                    </p>
                                    <p>
                                      <strong>Expected Output:</strong> {result.expected_output}
                                    </p>
                                    <p>
                                      <strong>Actual Output:</strong> {result.actual_output || 'N/A'}
                                    </p>

                                    {result.error_message && (
                                      <p className="text-rose-600">
                                        <strong>Error:</strong> {result.error_message}
                                      </p>
                                    )}

                                    <p className="mt-1 text-[10px] text-slate-400">
                                      Execution time: {result.execution_time}s
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <pre className="overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-200">
                              {consoleLogs.text || consoleLogs.error || 'Running compile test...'}
                            </pre>
                          )}
                        </div>
                      ) : (
                        <div className="flex h-full select-none flex-col items-center justify-center text-slate-400">
                          <Terminal size={32} className="mb-3 text-slate-300" />
                          <p className="text-sm font-medium">
                            Click "Run Code" to compile and check visible test cases.
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* Whole-test submission tab */}
                  {activeConsoleTab === 'submission' && (
                    <motion.div
                      key="submission"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex h-full flex-col text-left"
                    >
                      {submitLoading ? (
                        <div className="flex h-full flex-col items-center justify-center space-y-4 text-slate-400">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{
                              repeat: Infinity,
                              duration: 1.2,
                              ease: 'linear',
                            }}
                            className="mx-auto h-10 w-10 rounded-full border-4 border-indigo-500 border-t-transparent"
                          />

                          <p className="text-sm font-bold text-slate-650">
                            Submitting question {finalSubmitProgress.current || 1} of {finalSubmitProgress.total || progress.total}...
                          </p>
                        </div>
                      ) : lastSubmission ? (
                        <div className="space-y-6">
                          <h3 className="text-lg font-bold text-slate-800">
                            Latest Question Evaluation
                          </h3>

                          {lastSubmission.evaluation ? (
                            <div className="space-y-6">

                              {/* Overall score */}
                              <div className="flex items-center justify-between rounded-3xl border border-indigo-100/60 bg-indigo-50/50 p-6">
                                <div className="space-y-1">
                                  <div className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                    Aggregate Rating
                                  </div>

                                  <div className="text-3xl font-black text-indigo-700">
                                    {lastSubmission.evaluation.overall_score}/100
                                  </div>

                                  <div className="text-xs font-bold uppercase text-slate-450">
                                    GRADE: {lastSubmission.evaluation.grade}
                                  </div>
                                </div>

                                <div className="space-y-1 text-right text-xs font-bold text-slate-600">
                                  <p>
                                    Test Cases Passed: {lastSubmission.test_cases_passed}/{lastSubmission.total_test_cases}
                                  </p>
                                  <p>
                                    Test Case Score: {lastSubmission.evaluation.test_case_score}/70
                                  </p>
                                  <p>
                                    Time Complexity Score: {lastSubmission.evaluation.complexity_score}/20
                                  </p>
                                  <p>
                                    Code Quality Score: {lastSubmission.evaluation.code_quality_score}/10
                                  </p>
                                </div>
                              </div>

                              {/* AI feedback */}
                              <div className="space-y-3.5 border-t border-slate-100 pt-5">
                                <h4 className="text-xs font-black uppercase tracking-widest text-slate-450">
                                  AI Code Review & Analysis
                                </h4>

                                <div className="mb-2 grid grid-cols-2 gap-4 text-xs font-bold text-slate-500">
                                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                                    Analyzed Time Complexity:{' '}
                                    <span className="text-indigo-650">
                                      {lastSubmission.evaluation.time_complexity}
                                    </span>
                                  </div>

                                  <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                                    Analyzed Space Complexity:{' '}
                                    <span className="text-indigo-650">
                                      {lastSubmission.evaluation.space_complexity}
                                    </span>
                                  </div>
                                </div>

                                <p className="whitespace-pre-wrap rounded-2xl border border-slate-100 bg-slate-50 p-4.5 text-sm font-medium leading-relaxed text-slate-650">
                                  "{lastSubmission.evaluation.feedback}"
                                </p>
                              </div>

                              {/* Optimization suggestions */}
                              {lastSubmission.evaluation.optimization_suggestions && (
                                <div className="space-y-2 border-t border-slate-100 pt-5">
                                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-450">
                                    Optimization Recommendations
                                  </h4>

                                  <p className="whitespace-pre-wrap text-sm font-medium leading-relaxed text-slate-650">
                                    {lastSubmission.evaluation.optimization_suggestions}
                                  </p>
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5 text-sm font-medium text-rose-800">
                              <p>
                                <strong>Submission Error:</strong>{' '}
                                {lastSubmission.error || 'Code failed compilation check. Please check run console logs.'}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex h-full select-none flex-col items-center justify-center text-slate-400">
                          <CheckCircle size={32} className="mb-3 text-slate-300" />
                          <p className="text-sm font-medium">
                            Click "Submit Coding Test" when you finish. All coding questions will be evaluated together.
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

              {/* Question navigation */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/20 p-5 select-none">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                  Question {progress.current} of {progress.total}
                </span>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuestionChange(activeQuestionIndex - 1)}
                    disabled={activeQuestionIndex === 0 || submitLoading}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuestionChange(activeQuestionIndex + 1)}
                    disabled={
                      activeQuestionIndex >= codingQuestions.length - 1 ||
                      submitLoading
                    }
                    className="btn-primary flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next Question
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            </GlassPanel>
          </div>

          {/* Right panel: Monaco editor */}
          <div className="flex min-h-[500px] flex-1 flex-col overflow-hidden lg:flex-[6]">
            <CodingEditor
              key={activeQuestion.id}
              sessionId={sessionId}
              activeQuestionId={activeQuestion.id}
              starterCodes={activeQuestion.starter_code}
              onRun={handleRunCode}
              runLoading={runLoading}
            />
          </div>

        </div>
      </main>
    </div>
  );
}

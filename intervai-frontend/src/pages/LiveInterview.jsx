/**
 * LiveInterview.jsx — compact live interview workspace.
 * Keeps the existing speech-recognition, answer-submission, evaluation,
 * integrity-monitoring, timer, and next-question flows.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, Send, RotateCcw, ChevronRight, Check
} from 'lucide-react';
import { getSession, getNextQuestion, endSession, updateSessionAnalytics } from '../services/interviewService';
import { useToast } from '../hooks/useToast';
import api from '../services/api';
import EvaluationCard from '../components/EvaluationCard';
import { useIntegrity } from '../context/integrityContext';
import InterviewIntegrityBadge from '../components/InterviewIntegrityBadge';
import InterviewMonitoringPanel from '../components/InterviewMonitoringPanel';
import IntegrityWarnings from '../components/IntegrityWarnings';
import useInterviewTimer from '../hooks/useInterviewTimer';
import useOverallTimer from '../hooks/useOverallTimer';
import InterviewHeader from '../components/InterviewHeader';
import InterviewStageIndicator from '../components/InterviewStageIndicator';

const WAVEFORM_BARS = Array.from({ length: 32 }, (_, index) => ({
  height: 10 + ((index * 17) % 45),
  opacity: 0.4 + ((index * 7) % 6) / 10,
  duration: 0.35 + ((index * 11) % 30) / 100,
}));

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

export default function LiveInterview() {
  const { startMonitoring, stopMonitoring, mediaStream } = useIntegrity();
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [session, setSession] = useState(null);
  const [question, setQuestion] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);

  const [recordingState, setRecordingState] = useState('idle'); // idle, recording, recorded, submitting
  const recordingStateRef = useRef('idle');

  const setAndRefRecordingState = useCallback((state) => {
    recordingStateRef.current = state;
    setRecordingState(state);
  }, []);

  const [liveTranscript, setLiveTranscript] = useState('');
  const [finalTranscript, setFinalTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [feedback, setFeedback] = useState(null);
  const [evaluation, setEvaluation] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);
  const [nextLoading, setNextLoading] = useState(false);
  const [finalSubmitLoading, setFinalSubmitLoading] = useState(false);
  const finalSubmitLockRef = useRef(false);
  const finalAnswerSubmittedRef = useRef(false);

  const recognitionRef = useRef(null);
  const accumulatedRef = useRef('');
  const handleTimeUpRef = useRef(null);

  const stopRecognition = useCallback(() => {
    try {
      recognitionRef.current?.abort();
    } catch {
      // The browser may have already stopped the recognition session.
    }
    recognitionRef.current = null;
  }, []);

  const { elapsed, reset } = useInterviewTimer({
    totalSeconds: question?.expected_answer_time || 120,
    isRunning: recordingState === 'recording',
    onTimeUp: () => handleTimeUpRef.current?.(),
    onWarning: () => undefined, // hidden per-question warning
  });

  const [isTimedOut, setIsTimedOut] = useState(false);

  const handleGlobalTimeout = useCallback(async () => {
    setIsTimedOut(true);
    toast.error("⏱ Assessment time expired! Finalizing session...");
    stopRecognition();
    setAndRefRecordingState('recorded');

    const text = accumulatedRef.current.trim();
    if (text) {
      try {
        await api.post(`/interviews/${sessionId}/answer-text`, {
          transcript: text,
          duration: elapsed,
        });
      } catch (e) {
        console.warn("Failed to auto-submit final answer on timeout", e);
      }
    }

    try {
      await endSession(sessionId);
    } catch {
      console.warn('[LiveInterview] Session finalization request failed after timeout.');
    }
    navigate(`/results/${sessionId}`);
  }, [sessionId, elapsed, navigate, toast, stopRecognition, setAndRefRecordingState]);

  const handleWarningAlert = useCallback((mins) => {
    if (mins === 10) {
      toast.warn("⏱ 10 minutes remaining! Pace your responses.");
    } else if (mins === 5) {
      toast.warn("⏱ 5 minutes remaining! Almost done.");
    } else if (mins === 1) {
      toast.error("⏱ 1 minute remaining! Finalize your current answer.");
    }
  }, [toast]);

  const { 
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

  // ─── Integrity Monitoring ──────────────────────────────────────────────────
  useEffect(() => {
    startMonitoring(sessionId);
    return () => stopMonitoring();
  }, [sessionId, startMonitoring, stopMonitoring]);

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
    if (pageLoading) return;

    const timer = setInterval(() => {
      analyticsRef.current.time_spent_sec += 1;

      if (document.fullscreenElement || window.innerHeight === window.screen.height) {
        analyticsRef.current.fullscreen_active_sec += 1;
      }

      if (mediaStream && mediaStream.getVideoTracks().some(t => t.readyState === 'live')) {
        analyticsRef.current.camera_active_sec += 1;
      }

      if (recordingState === 'recording') {
        analyticsRef.current.speaking_time_sec += 1;
      } else {
        analyticsRef.current.idle_time_sec += 1;
      }
    }, 1000);

    const handleVisibilityChange = () => {
      if (document.hidden) {
        analyticsRef.current.tab_switch_count += 1;
        toast.warn('Focus change detected. Please return to the interview window.');
        analyticsRef.current.warning_count += 1;
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [mediaStream, recordingState, pageLoading, toast]);

  useEffect(() => {
    if (pageLoading) return;

    const pushTimer = setInterval(() => {
      const metrics = analyticsRef.current;
      updateSessionAnalytics(sessionId, {
        time_spent_sec: metrics.time_spent_sec,
        average_time_per_question: questionIndex > 0 ? metrics.time_spent_sec / questionIndex : 0.0,
        coding_time_sec: metrics.coding_time_sec,
        speaking_time_sec: metrics.speaking_time_sec,
        thinking_time_sec: metrics.thinking_time_sec,
        idle_time_sec: metrics.idle_time_sec,
        camera_active_sec: metrics.camera_active_sec,
        fullscreen_active_sec: metrics.fullscreen_active_sec,
        tab_switch_count: metrics.tab_switch_count,
        warning_count: metrics.warning_count,
      }).catch((error) => {
        console.warn('[LiveInterview] Failed to persist interview analytics:', error);
      });
    }, 10000);

    return () => clearInterval(pushTimer);
  }, [sessionId, pageLoading, questionIndex]);

  // ─── Session Initialization ───────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const [sess, q] = await Promise.all([getSession(sessionId), getNextQuestion(sessionId)]);
        if (cancelled) return;
        setSession(sess);
        setTotalQuestions(sess.question_count || 10);
        if (q.done) {
          if (sess.status === 'completed') {
            navigate(`/results/${sessionId}`, { replace: true });
          } else {
            navigate(`/interview/${sessionId}/coding`, { replace: true });
          }
          return;
        }
        setQuestion(q);
        setQuestionIndex(q.order_index || 1);
      } catch (err) {
        if (!cancelled) toast.error(err.message || 'Failed to load session.');
      } finally {
        if (!cancelled) setPageLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
      stopRecognition();
    };
  }, [sessionId, navigate, toast, stopRecognition]);

  // ─── Web Speech Recording Handlers ─────────────────────────────────────────
  const startRecording = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast.error('Your browser does not support Speech Recognition.');
      return;
    }
    accumulatedRef.current = '';
    finalAnswerSubmittedRef.current = false;
    setLiveTranscript('');
    setInterimText('');
    setFeedback(null);
    setEvaluation(null);

    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onstart = () => setAndRefRecordingState('recording');
    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const txt = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          accumulatedRef.current += txt + ' ';
        } else {
          interim += txt;
        }
      }
      setLiveTranscript(accumulatedRef.current.trim());
      setInterimText(interim);
    };
    rec.onend = () => {
      if (recordingStateRef.current === 'recording') {
        try {
          rec.start();
        } catch {
        // Speech recognition can become inactive between browser callbacks.
      }
      }
    };
    recognitionRef.current = rec;
    try {
      rec.start();
    } catch {
      toast.error('Failed to open microphone.');
    }
  }, [toast, setAndRefRecordingState]);

  const stopRecording = useCallback(() => {
    stopRecognition();
    setFinalTranscript(accumulatedRef.current.trim());
    setAndRefRecordingState('recorded');
  }, [setAndRefRecordingState, stopRecognition]);

  const handleSubmit = useCallback(async () => {
    const text = finalTranscript.trim() || accumulatedRef.current.trim();
    if (!text) {
      toast.warn('Answer transcript is empty. Please speak first.');
      return;
    }
    setAndRefRecordingState('submitting');
    try {
      const res = await api.post(`/interviews/${sessionId}/answer-text`, {
        transcript: text,
        duration: elapsed,
      });
      setFeedback(res.data);
      if (res.data.evaluation) {
        setEvaluation(res.data.evaluation);
      }
      setAndRefRecordingState('idle');
    } catch {
      toast.error('Failed to submit answer.');
      setAndRefRecordingState('recorded');
    }
  }, [finalTranscript, elapsed, sessionId, toast, setAndRefRecordingState]);

  const handleSubmitInterview = useCallback(async () => {
    if (finalSubmitLockRef.current || recordingStateRef.current === 'submitting') return;

    finalSubmitLockRef.current = true;
    setFinalSubmitLoading(true);

    const currentState = recordingStateRef.current;
    const currentAnswerNeedsSubmission = currentState === 'recording' || currentState === 'recorded';
    const currentText = finalTranscript.trim() || accumulatedRef.current.trim();

    // Stop speech recognition before finalizing so it cannot restart in the background.
    setAndRefRecordingState('submitting');
    stopRecognition();

    try {
      // Submit the currently captured answer only when it has not already been sent.
      if (currentAnswerNeedsSubmission && currentText && !finalAnswerSubmittedRef.current) {
        await api.post(`/interviews/${sessionId}/answer-text`, {
          transcript: currentText,
          duration: elapsed,
        });
        finalAnswerSubmittedRef.current = true;
      }

      // endSession aggregates every answer already stored for this interview session.
      await endSession(sessionId);
      toast.success('Interview submitted successfully.');
      navigate(`/interview/${sessionId}/coding`);
    } catch (error) {
      finalSubmitLockRef.current = false;
      setFinalSubmitLoading(false);
      setAndRefRecordingState(currentAnswerNeedsSubmission && currentText ? 'recorded' : 'idle');
      const detail = error?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Failed to submit the interview. Please try again.');
    }
  }, [
    finalTranscript,
    elapsed,
    sessionId,
    navigate,
    toast,
    stopRecognition,
    setAndRefRecordingState,
  ]);

  const handleNext = useCallback(async () => {
    setNextLoading(true);
    try {
      const q = await getNextQuestion(sessionId);
      if (q.done) {
        await endSession(sessionId);
        navigate(`/interview/${sessionId}/coding`);
        return;
      }
      setQuestion(q);
      setQuestionIndex(q.order_index || 1);
      finalAnswerSubmittedRef.current = false;
      setFeedback(null);
      setEvaluation(null);
      setAndRefRecordingState('idle');
      reset(q.expected_answer_time || 120);
      setFinalTranscript('');
    } catch {
      toast.error('Could not retrieve the next question.');
    } finally {
      setNextLoading(false);
    }
  }, [sessionId, navigate, toast, setAndRefRecordingState, reset]);

  const handleTimeUp = useCallback(async () => {
    toast.info("Time is up! Submitting your answer automatically.");
    
    stopRecognition();
    setAndRefRecordingState('recorded');

    const text = accumulatedRef.current.trim();
    if (!text) {
      toast.warn("No response was recorded. Moving to next question.");
      handleNext();
      return;
    }

    setAndRefRecordingState('submitting');
    try {
      const res = await api.post(`/interviews/${sessionId}/answer-text`, {
        transcript: text,
        duration: question?.expected_answer_time || 120,
      });
      setFeedback(res.data);
      if (res.data.evaluation) {
        setEvaluation(res.data.evaluation);
      }
      setAndRefRecordingState('idle');
    } catch {
      toast.error('Failed to submit answer.');
      setAndRefRecordingState('recorded');
    }
  }, [sessionId, toast, handleNext, question, stopRecognition, setAndRefRecordingState]);

  useEffect(() => {
    handleTimeUpRef.current = handleTimeUp;
  }, [handleTimeUp]);

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white gap-4 font-display">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-black uppercase tracking-widest text-slate-400">Loading interview…</p>
      </div>
    );
  }

  const activePercent = totalQuestions > 0 ? (questionIndex / totalQuestions) * 100 : 30;

  return (
    <div className={`relative flex h-[100svh] min-h-[640px] w-full flex-col overflow-x-hidden bg-[#F8FAFC] font-sans text-slate-900 selection:bg-blue-100 transition-all duration-500 ${
      showScreenGlow ? 'ring-[12px] ring-rose-500 ring-inset' : ''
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
                <Check size={32} />
              </div>
              <h2 className="text-3xl font-black tracking-tight">Interview Completed</h2>
              <p className="text-slate-400 text-sm leading-relaxed">
                Your interview time has ended. The session is being prepared for review.
              </p>
              <div className="flex justify-center items-center gap-3 text-xs text-indigo-400 font-bold uppercase tracking-widest animate-pulse">
                <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                Preparing interview report…
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <InterviewIntegrityBadge />
      <IntegrityWarnings />

      {/* Sticky Premium Header */}
      <InterviewHeader 
        interviewName={session?.domain === 'resume' ? 'Resume-Based Technical Interview' : (DOMAIN_NAMES[session?.domain] || 'Technical Assessment')}
        currentQuestionIndex={questionIndex}
        totalQuestions={totalQuestions}
        currentStage={session?.domain === 'resume' ? 'Resume Interview' : 'Technical Interview'}
        formattedTime={overallFormattedTime}
        timerProgress={overallProgress}
        timerTier={overallTier}
      />

      {/* Stage Indicator */}
      <InterviewStageIndicator currentStageIdx={1} />

      {/* Whole-interview submit action — positioned in the top-right action area. */}
      <div className="fixed right-4 top-[155px] z-[45] w-[190px] max-w-[calc(100vw-2rem)] sm:right-8 xl:right-12">
        <button
          type="button"
          onClick={handleSubmitInterview}
          disabled={finalSubmitLoading || recordingState === 'submitting' || nextLoading}
          data-testid="submit-interview-button"
          aria-label="Submit the complete interview"
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-white shadow-none transition-colors hover:bg-[#24445F] focus:outline-none focus:ring-4 focus:ring-slate-300 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {finalSubmitLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Submitting...
            </>
          ) : (
            <>
              <Send size={16} /> Submit Interview
            </>
          )}
        </button>
      </div>

      {/* Main Content Area — compact, single-screen interview workspace */}
      <div className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-4 px-4 pt-14 pb-4 sm:px-6 lg:px-8">
        {/* Question */}
        <section className="shrink-0 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:px-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Question {String(questionIndex).padStart(2, '0')} of {String(totalQuestions).padStart(2, '0')}
              </span>
              <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-500"
                  style={{ width: `${activePercent}%` }}
                />
              </div>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-semibold text-slate-600">
              {question?.topic || DOMAIN_NAMES[session?.domain] || 'Technical interview'}
            </span>
          </div>

          <h1
            id="question-text"
            className="max-h-32 overflow-y-auto text-xl font-semibold leading-snug tracking-tight text-slate-900 sm:text-2xl"
          >
            {question?.question_text || 'Explain your past technical leadership experiences.'}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            {question?.topic
              ? `Focus topic: ${question.topic}`
              : session?.domain
                ? `Give a clear, structured answer demonstrating your understanding of ${DOMAIN_NAMES[session.domain] || session.domain.toUpperCase()}.`
                : 'Give a clear, structured answer with relevant examples.'
            }
          </p>
        </section>

        {/* Answer workspace */}
        <main className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-y-auto md:grid-cols-[minmax(0,1fr)_280px] md:overflow-hidden">
          {/* Transcript and recording status */}
          <section className="flex min-h-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Your answer</h2>
                <p className="mt-0.5 text-xs text-slate-500">Speak naturally. Your transcript appears here.</p>
              </div>
              <span className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
                recordingState === 'recording'
                  ? 'bg-rose-50 text-rose-700'
                  : recordingState === 'submitting'
                    ? 'bg-blue-50 text-blue-700'
                    : recordingState === 'recorded'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-600'
              }`}>
                <span className={`h-2 w-2 rounded-full ${
                  recordingState === 'recording'
                    ? 'animate-pulse bg-rose-500'
                    : recordingState === 'submitting'
                      ? 'animate-pulse bg-blue-500'
                      : recordingState === 'recorded'
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                }`} />
                {recordingState === 'recording'
                  ? 'Recording'
                  : recordingState === 'submitting'
                    ? 'Submitting'
                    : recordingState === 'recorded'
                      ? 'Ready to submit'
                      : 'Not recording'}
              </span>
            </div>

            <div
              id="waveform"
              aria-label={recordingState === 'recording' ? 'Audio recording in progress' : 'Recording status'}
              className="my-4 flex h-14 shrink-0 items-center justify-center gap-1 rounded-xl bg-slate-50 px-3"
            >
              {recordingState === 'recording' ? (
                <AnimatePresence>
                  {WAVEFORM_BARS.slice(0, 24).map(({ height, opacity, duration }, index) => (
                    <motion.div
                      key={index}
                      animate={{ height: [6, height, 6], opacity: [0.2, opacity, 0.2] }}
                      transition={{ duration, repeat: Infinity, delay: index * 0.025 }}
                      className="w-1 rounded-full bg-blue-600"
                    />
                  ))}
                </AnimatePresence>
              ) : (
                <p className="text-center text-xs font-medium text-slate-500">
                  {recordingState === 'recorded'
                    ? 'Answer captured. Review the transcript, then submit.'
                    : recordingState === 'submitting'
                      ? 'Submitting your answer for AI evaluation…'
                      : 'Start recording when you are ready.'}
                </p>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              {(recordingState === 'recording' ? `${liveTranscript} ${interimText}`.trim() : finalTranscript) ? (
                <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                  {recordingState === 'recording' ? `${liveTranscript} ${interimText}`.trim() : finalTranscript}
                </p>
              ) : (
                <p className="text-sm leading-6 text-slate-400">
                  Your recognized speech will appear here after you start speaking.
                </p>
              )}
            </div>
          </section>

          {/* Recording controls and camera monitoring share the right column. */}
          <div className="flex min-h-0 flex-col gap-4 overflow-y-auto md:pr-1">
          {/* One functional microphone and explicit submit action */}
          <section className="shrink-0 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
            <p className="text-sm font-semibold text-slate-900">Recording controls</p>
            <p className="mt-1 max-w-[190px] text-xs leading-5 text-slate-500">
              {recordingState === 'idle'
                ? 'Tap the microphone to start your answer.'
                : recordingState === 'recording'
                  ? 'Select stop when you have finished speaking.'
                  : recordingState === 'recorded'
                    ? 'Your transcript is ready to submit.'
                    : 'Please wait while your answer is evaluated.'}
            </p>

            <div className="mt-5 flex min-h-[116px] w-full items-center justify-center">
              <AnimatePresence mode="wait">
                {recordingState === 'idle' && (
                  <motion.button
                    key="start-recording"
                    type="button"
                    aria-label="Start recording answer"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={startRecording}
                    data-testid="start-recording-button"
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-colors hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
                  >
                    <Mic size={30} aria-hidden="true" />
                  </motion.button>
                )}

                {recordingState === 'recording' && (
                  <motion.button
                    key="stop-recording"
                    type="button"
                    aria-label="Stop recording answer"
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={stopRecording}
                    data-testid="stop-recording-button"
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-rose-600 text-white shadow-md shadow-rose-600/20 transition-colors hover:bg-rose-700 focus:outline-none focus:ring-4 focus:ring-rose-200"
                  >
                    <span className="h-6 w-6 rounded-sm bg-white" />
                  </motion.button>
                )}

                {recordingState === 'recorded' && (
                  <motion.div
                    key="answer-actions"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex w-full flex-col gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setFinalTranscript('');
                        setLiveTranscript('');
                        setInterimText('');
                        accumulatedRef.current = '';
                        setAndRefRecordingState('idle');
                      }}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-50"
                    >
                      <RotateCcw size={15} /> Record again
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      data-testid="submit-answer-button"
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-200"
                    >
                      <Send size={16} /> Submit answer
                    </button>
                  </motion.div>
                )}

                {recordingState === 'submitting' && (
                  <motion.div
                    key="submitting"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex h-20 w-20 items-center justify-center rounded-full bg-blue-50"
                    role="status"
                    aria-label="Submitting answer"
                  >
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <p className="mt-3 text-[11px] font-medium text-slate-400">
              {recordingState === 'idle' && 'Microphone is ready'}
              {recordingState === 'recording' && 'Recording in progress'}
              {recordingState === 'recorded' && 'Check your transcript before submitting'}
              {recordingState === 'submitting' && 'Processing answer…'}
            </p>

          </section>

            <InterviewMonitoringPanel />
          </div>
        </main>

      {/* ─── Feedback modal / panel state layer ──────────────────────────────── */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="max-w-3xl w-full max-h-[90vh] overflow-y-auto bg-white rounded-[40px] p-10 border border-slate-100 shadow-2xl relative scrollbar-thin"
            >
              {evaluation ? (
                <EvaluationCard
                  evaluation={evaluation}
                  questionIndex={questionIndex}
                  totalQuestions={totalQuestions}
                  onNext={handleNext}
                  nextLoading={nextLoading}
                />
              ) : (
                <div className="space-y-6">
                  <div className="flex items-start justify-between gap-6">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-slate-500">Answer evaluation</p>
                      <h3 className="text-2xl font-semibold text-slate-900">Response feedback</h3>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-4xl font-semibold tabular-nums text-slate-900">
                        {feedback.score != null && Number.isFinite(Number(feedback.score)) ? Number(feedback.score).toFixed(1) : '—'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">Overall score</p>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-3">
                      <p className="text-sm font-medium text-slate-700">Feedback</p>
                      <p className="text-sm leading-6 text-slate-600">
                        {feedback.ai_feedback || 'No written feedback was returned for this answer.'}
                      </p>
                    </div>
                    <div className="space-y-4">
                      <p className="text-sm font-medium text-slate-700">Scored dimensions</p>
                      {['technical', 'communication', 'confidence', 'relevance', 'structure']
                        .filter((key) => feedback.scores?.[key] != null && Number.isFinite(Number(feedback.scores[key])))
                        .map((key) => {
                          const value = Math.max(0, Math.min(10, Number(feedback.scores[key])));
                          return (
                            <div key={key}>
                              <div className="mb-1 flex justify-between text-xs text-slate-600">
                                <span className="capitalize">{key.replace(/_/g, ' ')}</span>
                                <span className="tabular-nums">{Math.round(value * 10)}/100</span>
                              </div>
                              <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${value * 10}%` }} />
                              </div>
                            </div>
                          );
                        })}
                      {['technical', 'communication', 'confidence', 'relevance', 'structure']
                        .every((key) => feedback.scores?.[key] == null || !Number.isFinite(Number(feedback.scores[key]))) && (
                          <p className="text-sm text-slate-500">No metric scores were returned for this answer.</p>
                        )}
                    </div>
                  </div>
                  <button
                    onClick={handleNext}
                    disabled={nextLoading}
                    data-testid="next-question-button"
                    className="w-full btn-primary py-4.5 rounded-2xl flex items-center justify-center gap-2 group text-base font-bold shadow-glow-primary"
                  >
                    {nextLoading ? 'Processing...' : (questionIndex >= totalQuestions ? 'Finalize Session' : 'Next Question')}
                    <ChevronRight size={18} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
  );
}

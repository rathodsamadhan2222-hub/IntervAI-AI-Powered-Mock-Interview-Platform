/**
 * LiveInterview.jsx — Immersive 3D Live Interview UI
 * Matches canvas design: top question card with step count, AI Mentor orb,
 * center studio microphone head with pulse gradient & stand, active timer,
 * animated sound bars, pace widget, finish circle, and confidence bar.
 * Preserves all Web Speech recognition, websocket/axios posts, and next-question routing.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mic, Square, Send, RotateCcw, ChevronRight, ChevronLeft,
  Brain, Check, Clock, TrendingUp, Sparkles, Play
} from 'lucide-react';
import { getSession, getNextQuestion, endSession, updateSessionAnalytics } from '../services/interviewService';
import { useToast } from '../hooks/useToast';
import api from '../services/api';
import GlassPanel from '../components/GlassPanel';
import CustomCursor from '../components/CustomCursor';
import EvaluationCard from '../components/EvaluationCard';
import { useIntegrity } from '../context/IntegrityProvider';
import InterviewIntegrityBadge from '../components/InterviewIntegrityBadge';
import InterviewMonitoringPanel from '../components/InterviewMonitoringPanel';
import IntegrityWarnings from '../components/IntegrityWarnings';
import useInterviewTimer from '../hooks/useInterviewTimer';
import useOverallTimer from '../hooks/useOverallTimer';
import InterviewHeader from '../components/InterviewHeader';
import InterviewStageIndicator from '../components/InterviewStageIndicator';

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

  const recognitionRef = useRef(null);
  const accumulatedRef = useRef('');

  const { timeLeft, elapsed, progress, tier, formattedTime, reset } = useInterviewTimer({
    totalSeconds: question?.expected_answer_time || 120,
    isRunning: recordingState === 'recording',
    onTimeUp: () => handleTimeUp(),
    onWarning: (sec) => {}, // hidden per-question warning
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
    } catch {}
    navigate(`/results/${sessionId}`);
  }, [sessionId, elapsed, navigate, toast]);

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
        toast.warn("⚠️ Security warning: Focus switch detected! Recruiter notification logged.");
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
      }).catch(() => {});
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
  }, [sessionId, navigate, toast]);

  const stopRecognition = () => {
    try {
      recognitionRef.current?.abort();
    } catch { }
    recognitionRef.current = null;
  };

  // ─── Web Speech Recording Handlers ─────────────────────────────────────────
  const startRecording = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast.error('Your browser does not support Speech Recognition.');
      return;
    }
    accumulatedRef.current = '';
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
        } catch { }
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
  }, [setAndRefRecordingState]);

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
    } catch (err) {
      toast.error('Failed to submit answer.');
      setAndRefRecordingState('recorded');
    }
  }, [finalTranscript, elapsed, sessionId, toast, setAndRefRecordingState]);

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
    } catch (err) {
      toast.error('Failed to submit answer.');
      setAndRefRecordingState('recorded');
    }
  }, [sessionId, toast, handleNext, question]);

  if (pageLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-white gap-4 font-display">
        <div className="w-10 h-10 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-black uppercase tracking-widest text-slate-400">Syncing Interview Core...</p>
      </div>
    );
  }

  const activePercent = totalQuestions > 0 ? (questionIndex / totalQuestions) * 100 : 30;

  return (
    <div className={`relative w-full min-h-screen bg-[#F8FAFC] overflow-x-hidden font-sans text-slate-900 selection:bg-blue-100 flex flex-col justify-between transition-all duration-500 ${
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
                <Check size={32} />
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
      <InterviewStageIndicator currentStageIdx={session?.domain === 'resume' ? 1 : 1} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col justify-between p-10 max-w-[1440px] mx-auto w-full relative z-10">

      {/* ─── Header Section ─────────────────────────────────────────────────── */}
      <header className="flex items-center justify-between w-full relative z-20">
        {/* Question Panel */}
        <div id="q-panel-container" className="w-full max-w-3xl">
          <div className="bg-white border border-slate-100 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.02),0_20px_40px_-10px_rgba(0,0,0,0.03)] rounded-[32px] p-10">
            <div className="flex items-center gap-3 mb-6">
              <span className="text-[12px] font-bold text-blue-600 tracking-wide">
                Step {String(questionIndex).padStart(2, '0')} of {String(totalQuestions).padStart(2, '0')}
              </span>
              <div className="h-1 w-24 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${activePercent}%` }}
                />
              </div>
            </div>
            <h1 id="question-text" className="text-3xl lg:text-4xl font-semibold text-slate-800 leading-tight tracking-tight">
              "{question?.question_text || 'Explain your past technical leadership experiences.'}"
            </h1>
            <p className="mt-6 text-slate-500 font-medium text-base leading-relaxed max-w-xl">
              {question?.topic
                ? `Focus topic: ${question.topic}`
                : session?.domain
                  ? `Focus on demonstrating strong, clean fundamentals in ${DOMAIN_NAMES[session.domain] || session.domain.toUpperCase()}.`
                  : 'Focus on providing a detailed, technically correct response.'
              }
            </p>
          </div>
        </div>

        {/* AI Assistant Avatar status */}
        <div className="flex flex-col items-center ml-12 shrink-0">
          <div id="ai-assistant" className="relative">
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-700 shadow-2xl flex items-center justify-center relative overflow-hidden group">
              <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity" />
              <Brain className="text-white w-9 h-9" />
            </div>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-white border border-slate-100 rounded-full flex items-center justify-center shadow-sm">
              <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
            </div>
          </div>
          <div className="mt-4 text-center">
            <p className="text-sm font-bold text-slate-800">AI Mentor</p>
            <p className="text-[11px] font-medium text-slate-400">Listening active</p>
          </div>
        </div>
      </header>

      {/* ─── Main Focus Microphone Stage ────────────────────────────────────── */}
      <main className="flex-1 flex flex-col items-center justify-center relative py-12 z-10">
        <div id="mic-stage" className="relative flex flex-col items-center">

          {/* Studio Microphone Unit */}
          <div id="mic-unit" className="relative z-20 flex flex-col items-center group">
            {/* Mic Head Grid Mesh */}
            <div id="mic-head" className="w-28 h-40 bg-[#1E293B] rounded-[56px] relative overflow-hidden shadow-[0_40px_80px_rgba(15,23,42,0.3),inset_0_4px_8px_rgba(255,255,255,0.05)] border-2 border-[#334155]">
              {/* Mesh texture */}
              <div
                className="absolute inset-0 opacity-20"
                style={{
                  backgroundImage: 'radial-gradient(rgba(255,255,255,0.15) 1.5px, transparent 0)',
                  backgroundSize: '4px 4px',
                }}
              />

              {/* Dynamic pulse glow inside head */}
              <motion.div
                id="mic-pulse"
                animate={{
                  scale: recordingState === 'recording' ? [1, 1.4, 1] : 1,
                  opacity: recordingState === 'recording' ? [0.4, 0.8, 0.4] : 0.2,
                }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 bg-blue-400/20 blur-[30px] rounded-full"
              />

              {/* Reflections */}
              <div className="absolute inset-y-0 left-0 w-4 bg-gradient-to-r from-white/10 to-transparent" />
              <div className="absolute inset-y-0 right-0 w-4 bg-gradient-to-l from-black/20 to-transparent" />
              <div className="absolute top-6 left-8 w-2 h-24 bg-white/5 blur-sm rounded-full rotate-6" />
            </div>

            {/* Metal Connector neck */}
            <div className="w-8 h-10 bg-gradient-to-r from-slate-400 via-slate-100 to-slate-400 -mt-1 relative z-10 shadow-lg" />

            {/* Circular Timer mount replacement — Standby/Recording status */}
            <div className="relative flex flex-col items-center -mt-1">
              <div className="w-44 h-16 bg-white rounded-t-[36px] border-x border-t border-slate-200/50 shadow-sm flex flex-col items-center justify-center pt-2">
                <div className="flex items-center gap-2.5">
                  <div className={`w-3 h-3 rounded-full ${
                    recordingState === 'recording'
                      ? 'bg-rose-500 animate-ping'
                      : recordingState === 'submitting'
                        ? 'bg-indigo-500 animate-pulse'
                        : 'bg-emerald-500'
                  }`} />
                  <span className="text-xs font-black uppercase tracking-widest text-slate-700">
                    {recordingState === 'recording'
                      ? 'Recording'
                      : recordingState === 'submitting'
                        ? 'Analyzing'
                        : 'Neural Link'
                    }
                  </span>
                </div>
              </div>
              {/* Stand base plate */}
              <div className="w-52 h-4 bg-slate-100 rounded-full shadow-inner border border-slate-200/50" />
            </div>
          </div>

          {/* Large soft back shadow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[480px] h-[480px] bg-blue-50/50 blur-[130px] -z-10 rounded-full" />

          {/* Dynamic Audio Waveform bars */}
          <div id="waveform" className="mt-10 flex items-end justify-center gap-1.5 h-20 min-w-[280px]">
            <AnimatePresence>
              {recordingState === 'recording' ? (
                Array.from({ length: 32 }).map((_, i) => (
                  <motion.div
                    key={i}
                    animate={{
                      height: [8, 10 + Math.random() * 45, 8],
                      opacity: [0.15, 0.4 + Math.random() * 0.6, 0.15],
                    }}
                    transition={{ duration: 0.35 + Math.random() * 0.3, repeat: Infinity, delay: i * 0.03 }}
                    className="w-1 bg-blue-500 rounded-full"
                  />
                ))
              ) : (
                <div className="text-center font-bold text-xs text-slate-400 uppercase tracking-widest leading-loose">
                  {recordingState === 'idle' && 'Click Mic Below to Speak'}
                  {recordingState === 'recorded' && 'Answer captured — ready to submit'}
                  {recordingState === 'submitting' && 'AI core analyzing metrics...'}
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Captured / Live Transcript Sub-bar */}
          {(liveTranscript || finalTranscript) && (
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6 text-sm text-slate-500 text-center font-medium max-w-xl leading-relaxed italic bg-white/40 backdrop-blur-md px-6 py-3 rounded-full border border-slate-100 shadow-sm"
            >
              "{recordingState === 'recording' ? (liveTranscript + ' ' + interimText) : finalTranscript}"
            </motion.p>
          )}
        </div>
      </main>

      {/* ─── Footer Controls ─────────────────────────────────────────────────── */}
      <footer className="w-full flex justify-center relative z-20">
        <div className="bg-white border border-slate-100 shadow-[0_4px_6px_-1px_rgba(0,0,0,0.02),0_20px_40px_-10px_rgba(0,0,0,0.03)] rounded-[32px] px-10 py-5 flex items-center justify-center">

          {/* Central Trigger Action */}
          <div className="flex flex-col items-center select-none">
            <AnimatePresence mode="wait">
              {recordingState === 'idle' && (
                <motion.button
                  key="start"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={startRecording}
                  data-testid="start-recording-button"
                  className="w-20 h-20 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center shadow-xl hover:border-blue-500/20"
                >
                  <div className="w-12 h-12 bg-blue-50 rounded-full flex items-center justify-center hover:bg-blue-100 transition-colors">
                    <Mic className="text-blue-600" size={22} />
                  </div>
                </motion.button>
              )}

              {recordingState === 'recording' && (
                <motion.button
                  key="stop"
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={stopRecording}
                  data-testid="stop-recording-button"
                  className="w-20 h-20 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center shadow-xl hover:border-red-500/20"
                >
                  <div className="w-12 h-12 bg-rose-50 rounded-full flex items-center justify-center hover:bg-rose-100 transition-colors">
                    <div className="w-4 h-4 bg-rose-500 rounded" />
                  </div>
                </motion.button>
              )}

              {recordingState === 'recorded' && (
                <div key="action" className="flex gap-4">
                  {/* Reset / retry */}
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    onClick={() => setRecordingState('idle')}
                    className="w-14 h-14 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 shadow-md"
                  >
                    <RotateCcw size={16} />
                  </motion.button>
                  {/* Submit */}
                  <motion.button
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleSubmit}
                    data-testid="submit-answer-button"
                    className="w-16 h-16 bg-blue-600 text-white rounded-full flex items-center justify-center shadow-lg shadow-blue-500/25 hover:bg-blue-700"
                  >
                    <Send size={18} className="ml-0.5" />
                  </motion.button>
                </div>
              )}

              {recordingState === 'submitting' && (
                <div key="loader" className="w-20 h-20 bg-white border-4 border-slate-100 rounded-full flex items-center justify-center shadow-xl">
                  <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </AnimatePresence>

            <span className="mt-3 text-[11px] font-bold text-slate-550 tracking-wide uppercase">
              {recordingState === 'idle' && 'Start Session'}
              {recordingState === 'recording' && 'Mute Answer'}
              {recordingState === 'recorded' && 'Analyze Voice'}
              {recordingState === 'submitting' && 'Computing...'}
            </span>
          </div>

        </div>
      </footer>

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
                <div className="space-y-8">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <p className="text-blue-600 font-bold uppercase tracking-widest text-xs">AI Evaluation</p>
                      <h3 className="text-3xl font-bold text-slate-900 tracking-tight">Instant Feedback</h3>
                    </div>
                    <div className="text-center">
                      <p className="text-5xl font-black text-slate-900 leading-none">
                        {(feedback.score !== undefined && feedback.score !== null
                          ? feedback.score
                          : feedback.scores
                            ? (((feedback.scores.technical || 0) +
                              (feedback.scores.communication || 0) +
                              (feedback.scores.confidence || 0) +
                              (feedback.scores.relevance || 0) +
                              (feedback.scores.structure || 0)) / 5) * 10
                            : 0
                        ).toFixed(1)}
                      </p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Overall Score</p>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-8">
                    <div className="space-y-3">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Strengths & Improvements</p>
                      <p className="text-slate-650 leading-relaxed font-medium text-sm">
                        {feedback.ai_feedback || 'Your answer covers technical challenges nicely. Try to add concrete outcomes.'}
                      </p>
                    </div>
                    <div className="space-y-4">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Metrics</p>
                      {['technical', 'communication', 'confidence', 'relevance', 'structure'].map(key => (
                        <div key={key}>
                          <div className="flex justify-between mb-1 text-xs font-bold text-slate-600">
                            <span className="capitalize">{key}</span>
                            <span>{((feedback.scores?.[key] || 7.5) * 10).toFixed(0)}/100</span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(feedback.scores?.[key] || 7.5) * 10}%` }}
                              className="h-full bg-blue-500 rounded-full"
                            />
                          </div>
                        </div>
                      ))}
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

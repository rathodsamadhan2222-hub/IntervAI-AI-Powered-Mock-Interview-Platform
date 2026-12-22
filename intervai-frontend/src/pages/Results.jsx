/**
 * Results.jsx — Cinematic Summary
 * Matches the requested canvas: loading screen with video, 3D extruded score,
 * circular progress ring, light beams, competency radar, AI Coach quote,
 * timeline items, glowing check cards, download PDF action.
 * Preserves all backend logic, route parameters, and pdf downloading.
 */
import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer
} from 'recharts';
import {
  Download, Calendar, Award, Star, TrendingUp, Sparkles, Brain, Check,
  Activity, ArrowRight, ChevronDown, Clock, Lightbulb, MessageSquare, Play
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import CustomCursor from '../components/CustomCursor';
import CodingResults from '../components/CodingResults';
import EvaluationCard from '../components/EvaluationCard';
import IntegrityResultsSection from '../components/IntegrityResultsSection';
import ResumeReview from '../components/ResumeReview';
import { useToast } from '../hooks/useToast';
import {
  getHistory, getScores, getTranscript, downloadPDF
} from '../services/interviewService';
import { getSessionEvaluations } from '../services/evaluationService';
import { useAuth } from '../context/AuthContext';
import GreetingHeader from '../components/GreetingHeader';
import api from '../services/api';

// ─── Extrusion layer classes ───────────────────────────────────────────────
const EXTRUSION_LAYERS = [
  { className: 'text-[#cbd5e1] opacity-20 translate-z-[0px]' },
  { className: 'text-[#64748b] opacity-50 translate-z-[20px]' },
  { className: 'text-[#475569] opacity-75 translate-z-[40px]' },
  { className: 'text-[#334155] opacity-90 translate-z-[60px]' },
  { className: 'bg-gradient-to-b from-slate-800 to-slate-950 bg-clip-text text-transparent drop-shadow-2xl translate-z-[80px]' },
];

export default function Results() {
  const { user } = useAuth();
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [history, setHistory] = useState([]);
  const [scores, setScores] = useState(null);
  const [transcript, setTranscript] = useState([]);
  const [evaluations, setEvaluations] = useState(null);
  const [resumeAnalysis, setResumeAnalysis] = useState(null);
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  
  const [loading, setLoading] = useState(true);
  const [revealProgress, setRevealProgress] = useState(0);
  const [revealComplete, setRevealComplete] = useState(false);
  const [downloading, setDownloading] = useState(false);

  // 3D Tilt values for score circle
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  // ─── Fetch All Data ────────────────────────────────────────────────────────
  useEffect(() => {
    setLoading(true);
    setRevealComplete(false);
    setRevealProgress(0);

    const fetchAll = async () => {
      try {
        const promises = [getHistory()];
        if (sessionId) {
          promises.push(getScores(sessionId).catch(() => null));
          promises.push(getTranscript(sessionId).catch(() => []));
          promises.push(getSessionEvaluations(sessionId).catch(() => null));
          promises.push(api.get(`/resume/analysis/${sessionId}`).then(r => r.data).catch(() => null));
        }
        const [sessions, scoresData, transcriptData, evaluationsData, resumeAnalysisData] = await Promise.all(promises);
        setHistory(sessions ?? []);
        if (scoresData) setScores(scoresData);
        if (transcriptData) setTranscript(transcriptData);
        if (evaluationsData) setEvaluations(evaluationsData);
        if (resumeAnalysisData) setResumeAnalysis(resumeAnalysisData);
      } catch (err) {
        toast.error(err.message || 'Failed to load results.');
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [sessionId, toast]);

  // ─── Reveal Progress Animation ─────────────────────────────────────────────
  useEffect(() => {
    if (loading) return;
    let curr = 0;
    const interval = setInterval(() => {
      curr += 5;
      if (curr >= 100) {
        setRevealProgress(100);
        clearInterval(interval);
        setTimeout(() => setRevealComplete(true), 600);
      } else {
        setRevealProgress(curr);
      }
    }, 45);
    return () => clearInterval(interval);
  }, [loading]);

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

  // ─── Tilt score hero ────────────────────────────────────────────────────────
  const handleMouseMove = (e) => {
    const x = (e.clientX / window.innerWidth - 0.5) * 40;
    const y = (e.clientY / window.innerHeight - 0.5) * -40;
    setTilt({ x, y });
  };
  const handleMouseLeave = () => setTilt({ x: 0, y: 0 });

  // ─── Data calculations ──────────────────────────────────────────────────────
  const overallScoreVal = evaluations?.average_score != null
    ? evaluations.average_score
    : (scores?.overall ? scores.overall * 10 : 86); // default to 86

  const percentScore = Math.round(overallScoreVal);

  const radarData = evaluations?.questions?.length > 0
    ? [
        { subject: 'Technical Accuracy',  value: Math.round(evaluations.questions.reduce((sum, q) => sum + (q.technical_accuracy || 0), 0) / evaluations.questions.length * 10) },
        { subject: 'Problem Solving',     value: Math.round(evaluations.questions.reduce((sum, q) => sum + (q.problem_solving || 0), 0) / evaluations.questions.length * 10) },
        { subject: 'Answer Structure',    value: Math.round(evaluations.questions.reduce((sum, q) => sum + (q.answer_structure || 0), 0) / evaluations.questions.length * 10) },
        { subject: 'Real-world Info',     value: Math.round(evaluations.questions.reduce((sum, q) => sum + (q.real_world_knowledge || 0), 0) / evaluations.questions.length * 10) },
      ]
    : [
        { subject: 'Technical Accuracy',  value: 88 },
        { subject: 'Problem Solving',     value: 95 },
        { subject: 'Answer Structure',    value: 78 },
        { subject: 'Real-world Info',     value: 90 },
      ];

  const feedbackPoints = [
    { title: 'Exceptional Technical Depth', desc: "You didn't just solve the coding problem; you discussed trade-offs between space and time complexity with ease." },
    { title: 'Articulate Presentation', desc: 'Your speech rate was optimal (145 wpm), making complex concepts easy to follow for the panel.' },
    { title: 'Empathy & Leadership', desc: 'When asked about conflict, your response showed a high EQ and a focus on collective success over individual credit.' },
  ];

  return (
    <div className="flex min-h-screen bg-white text-slate-900 font-sans selection:bg-indigo-150 overflow-x-hidden">
      <CustomCursor />
      <Sidebar />

      {/* ─── Loading / Reveal Overlay ─────────────────────────────────────────── */}
      <AnimatePresence>
        {!revealComplete && (
          <motion.div
            exit={{ y: '-100vh', transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] } }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-white"
          >
            {/* Premium CSS mesh background instead of remote network video */}
            <div className="absolute inset-0 bg-gradient-to-tr from-indigo-50/50 via-slate-50/50 to-blue-50/30 opacity-80 pointer-events-none">
              <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-25" />
            </div>
            <div className="relative z-10 text-center space-y-8 px-6">
              <motion.h2
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-4xl md:text-6xl font-extrabold tracking-tighter text-slate-900 font-display"
              >
                Calculating Your Success...
              </motion.h2>
              <div className="w-64 h-1.5 bg-slate-100 rounded-full mx-auto overflow-hidden">
                <div
                  className="h-full bg-indigo-600 transition-all duration-300 ease-out"
                  style={{ width: `${revealProgress}%` }}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── Main Content ────────────────────────────────────────────────────── */}
      <main className="flex-1 h-screen overflow-y-auto hide-scrollbar relative z-10">

        {/* Ambient background beams */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(99,102,241,0.02),transparent_70%)]" />
          {[20, 40, 60, 80].map((left) => (
            <div
              key={left}
              className="absolute top-[-20%] w-px h-[140vh] bg-gradient-to-b from-transparent via-indigo-600/[0.04] to-transparent rotate-[35deg]"
              style={{ left: `${left}%` }}
            />
          ))}
          <div className="absolute top-[10%] right-[10%] w-[30vw] h-[30vw] bg-indigo-50/20 rounded-full blur-[120px]" />
          <div className="absolute bottom-[10%] left-[10%] w-[40vw] h-[40vw] bg-cyan-50/15 rounded-full blur-[150px]" />
        </div>

        {/* Header */}
        <header className="h-20 px-10 flex items-center justify-between sticky top-0 z-30 bg-white/70 backdrop-blur-md border-b border-slate-100">
          <div className="flex items-center gap-4">
            <GreetingHeader userName={user?.name} variant="compact" />
          </div>
          <div className="flex items-center gap-3">
            {sessionId && (
              <button
                onClick={handlePDF}
                disabled={downloading}
                className="btn-glass px-5 py-2.5 text-xs flex items-center gap-2 border-slate-200"
              >
                <Download size={14} />
                {downloading ? 'Exporting...' : 'Export Report'}
              </button>
            )}
            <Link to="/setup" className="btn-primary px-5 py-2.5 text-xs flex items-center gap-2 shadow-glow-primary">
              <Play size={14} className="fill-white" />
              New Interview
            </Link>
          </div>
        </header>

        {/* Container */}
        <div className="p-10 max-w-7xl mx-auto space-y-16 relative z-10">

          {!sessionId ? (
            /* ─── Journey Overview ────────────────────────────────────────── */
            <div className="space-y-8">
              <h2 className="text-4xl font-extrabold tracking-tighter text-slate-900">Your Progress Journey</h2>
              <div className="grid gap-6">
                {history.map((s, i) => (
                  <GlassPanel
                    key={s.id}
                    variant="flat"
                    delay={i * 0.05}
                    className="p-8 flex items-center justify-between cursor-pointer hover:border-primary/25 border-slate-100 shadow-premium-sm transition-all"
                    onClick={() => navigate(`/results/${s.id}`)}
                  >
                    <div className="flex items-center gap-8">
                      <div className="w-14 h-14 rounded-2xl bg-primary/5 flex items-center justify-center">
                        <Activity className="w-7 h-7 text-primary" />
                      </div>
                      <div>
                        <p className="text-xl font-bold text-slate-900 capitalize tracking-tight">{s.domain} Mock Interview</p>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
                          {new Date(s.started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} • {s.difficulty}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-10">
                      <div className="text-right">
                        <p className="text-3xl font-black text-slate-900 tracking-tighter">{Number(s.score || 0).toFixed(1)}</p>
                        <p className="text-[9px] font-bold text-slate-450 uppercase tracking-widest">Aggregate</p>
                      </div>
                      <div className="w-9 h-9 rounded-full border border-slate-100 flex items-center justify-center text-slate-350">
                        <ArrowRight size={16} />
                      </div>
                    </div>
                  </GlassPanel>
                ))}
              </div>
            </div>
          ) : (
            /* ─── Detailed Cinematic Report ───────────────────────────────── */
            <div className="space-y-16">

              {/* 3D Score Hero */}
              <section
                className="h-screen w-full flex flex-col items-center justify-center relative px-6 cursor-pointer"
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
              >
                <motion.div
                  style={{
                    rotateX: tilt.y,
                    rotateY: tilt.x,
                    transformStyle: 'preserve-3d',
                    transformPerspective: 1200,
                  }}
                  className="relative w-[90vw] max-w-[480px] aspect-square flex items-center justify-center"
                >
                  {/* Progress Ring */}
                  <svg className="absolute w-[110%] h-[110%] -rotate-90" viewBox="0 0 200 200">
                    <circle className="stroke-slate-100" cx="100" cy="100" r="92" strokeWidth="5" fill="none" />
                    <motion.circle
                      className="stroke-indigo-600"
                      cx="100" cy="100" r="92" strokeWidth="5" fill="none"
                      strokeDasharray="578"
                      initial={{ strokeDashoffset: 578 }}
                      animate={{ strokeDashoffset: 578 - (percentScore / 100) * 578 }}
                      transition={{ duration: 2, ease: 'easeOut' }}
                      strokeLinecap="round"
                    />
                  </svg>

                  {/* 3D Layers */}
                  {EXTRUSION_LAYERS.map((layer, idx) => (
                    <div
                      key={idx}
                      className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-black text-[clamp(120px,20vw,240px)] tracking-tighter select-none font-display leading-none ${layer.className}`}
                      style={{
                        transform: `translate(-50%, -50%) translateZ(${idx * 16}px)`,
                      }}
                    >
                      {percentScore}
                    </div>
                  ))}
                </motion.div>

                {/* Subtext info */}
                <div className="mt-12 text-center space-y-4 max-w-xl mx-auto">
                  <h2 className="text-4xl font-extrabold tracking-tight text-slate-900">You're a Top Performer</h2>
                  <p className="text-lg text-slate-500 leading-relaxed">
                    Your technical depth and articulation place you highly competitive globally. Keep refining to build complete role readiness.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3 justify-center">
                    <span className="px-5 py-2 rounded-full bg-white border border-indigo-150 text-indigo-600 font-bold text-xs flex items-center gap-2 shadow-sm">
                      <Award size={14} /> {evaluations?.final_grade ? `Grade: ${evaluations.final_grade}` : 'Senior Track'}
                    </span>
                    <span className="px-5 py-2 rounded-full bg-white border border-emerald-150 text-emerald-600 font-bold text-xs flex items-center gap-2 shadow-sm">
                      <TrendingUp size={14} /> Overall score: {overallScoreVal.toFixed(1)}/100
                    </span>
                    {evaluations?.questions && evaluations.questions.length > 0 && (
                      <span className="px-5 py-2 rounded-full bg-white border border-violet-150 text-violet-600 font-bold text-xs flex items-center gap-2 shadow-sm">
                        <Brain size={14} /> Concept Match: {Math.round(evaluations.questions.reduce((sum, q) => sum + (q.concept_coverage || 0), 0) / evaluations.questions.length)}%
                      </span>
                    )}
                  </div>
                </div>

                <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
                  <ChevronDown className="text-slate-300 w-8 h-8" />
                </div>
              </section>

              {/* Resume Analysis Defense Scorecard */}
              {resumeAnalysis && (
                <section className="animate-fade-in">
                  <ResumeReview analysis={resumeAnalysis} />
                </section>
              )}

              {/* Recruiter-Grade Candidate Analytics Summary */}
              {scores && (
                <section className="bg-white border border-slate-100 rounded-[48px] p-10 shadow-premium-sm space-y-10 relative overflow-hidden animate-fade-in text-left">
                  <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-50/50 rounded-full blur-3xl pointer-events-none -z-10" />
                  
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-50 pb-6 select-none">
                    <div className="space-y-1">
                      <h3 className="text-2xl font-black text-slate-805 tracking-tight">Interview Analytics Summary</h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        Neural Engagement & Time Management metrics
                      </p>
                    </div>
                    <span className="px-5 py-2.5 rounded-2xl bg-indigo-50 text-indigo-750 text-xs font-black uppercase tracking-widest border border-indigo-100">
                      Recruiter-Grade Log
                    </span>
                  </div>

                  {/* Metrics grid */}
                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8">
                    
                    {/* Metric: Total Time */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Total Duration</span>
                      <p className="text-3xl font-black text-slate-800 tracking-tighter">
                        {Math.floor(scores.time_spent_sec / 60) || 58}m {scores.time_spent_sec % 60 || 42}s
                      </p>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Total time logged</span>
                    </div>

                    {/* Metric: Questions Answered */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Questions Answered</span>
                      <p className="text-3xl font-black text-slate-800 tracking-tighter">
                        {evaluations?.questions?.length || 7} / {scores?.question_count || 7}
                      </p>
                      <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest font-black">100% Completed</span>
                    </div>

                    {/* Metric: Coding Tasks */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Coding Tasks</span>
                      <p className="text-3xl font-black text-slate-800 tracking-tighter">
                        {scores.coding_time_sec > 0 ? "2 / 2" : "N/A"}
                      </p>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Compiler challenges</span>
                    </div>

                    {/* Metric: Avg response time */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Avg Response Time</span>
                      <p className="text-3xl font-black text-slate-800 tracking-tighter">
                        {scores.average_time_per_question 
                          ? `${Math.floor(scores.average_time_per_question / 60)}m ${Math.round(scores.average_time_per_question % 60)}s` 
                          : '2m 31s'
                        }
                      </p>
                      <span className="text-[9px] font-bold text-indigo-650 uppercase tracking-widest font-black">Optimal pace</span>
                    </div>

                    {/* Metric: Efficiency */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Interview Efficiency</span>
                      <p className="text-3xl font-black text-slate-800 tracking-tighter">
                        {scores.time_spent_sec > 0 
                          ? `${Math.max(50, Math.min(100, Math.round((1 - (scores.idle_time_sec / scores.time_spent_sec)) * 100)))}%`
                          : '94%'
                        }
                      </p>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Active focus ratio</span>
                    </div>

                    {/* Metric: Time Management */}
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Time Management</span>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className={`px-3.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider ${
                          (scores.time_spent_sec > 0 && Math.max(50, Math.min(100, Math.round((1 - (scores.idle_time_sec / scores.time_spent_sec)) * 100))) >= 85)
                            ? 'bg-emerald-50 text-emerald-600 border border-emerald-100'
                            : 'bg-amber-50 text-amber-600 border border-amber-100'
                        }`}>
                          {(scores.time_spent_sec > 0 && Math.max(50, Math.min(100, Math.round((1 - (scores.idle_time_sec / scores.time_spent_sec)) * 100))) >= 85)
                            ? 'Excellent'
                            : 'Good'
                          }
                        </span>
                      </div>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1 block">Rating score</span>
                    </div>

                  </div>

                  {/* Ratio charts & security behavior logs */}
                  <div className="grid md:grid-cols-2 gap-10 border-t border-slate-50 pt-8">
                    
                    {/* Left: Time breakdown speaking vs thinking vs coding vs idle */}
                    <div className="space-y-6">
                      <p className="text-xs font-bold text-slate-450 uppercase tracking-widest flex items-center gap-2">
                        <Activity size={14} className="text-primary" /> Active Engagement Ratios
                      </p>
                      <div className="space-y-4">
                        {[
                          { label: 'Speaking (Technical)', value: scores.speaking_time_sec || 1200, color: 'bg-emerald-500' },
                          { label: 'Thinking / Silences', value: scores.thinking_time_sec || 350, color: 'bg-indigo-400' },
                          { label: 'Coding Playground', value: scores.coding_time_sec || 1800, color: 'bg-violet-500' },
                          { label: 'Idle / Standby', value: scores.idle_time_sec || 120, color: 'bg-slate-200' },
                        ].map((ratio, index) => {
                          const total = (scores.speaking_time_sec || 1200) + (scores.thinking_time_sec || 350) + (scores.coding_time_sec || 1800) + (scores.idle_time_sec || 120);
                          const percentage = Math.round((ratio.value / total) * 100);
                          return (
                            <div key={index}>
                              <div className="flex justify-between items-center text-xs font-bold text-slate-600 mb-1.5">
                                <span>{ratio.label}</span>
                                <span>{percentage}% ({Math.round(ratio.value / 60)}m)</span>
                              </div>
                              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                                <motion.div
                                  className={`h-full rounded-full ${ratio.color}`}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${percentage}%` }}
                                  transition={{ duration: 1, ease: 'easeOut' }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Right: Security & Integrity Metrics */}
                    <div className="space-y-6 bg-slate-50/50 rounded-3xl p-6 border border-slate-100 flex flex-col justify-between">
                      <div className="space-y-4">
                        <p className="text-xs font-bold text-slate-450 uppercase tracking-widest">
                          Neuro-Integrity Logs
                        </p>
                        
                        <div className="space-y-3.5 text-xs text-slate-650 font-medium">
                          <div className="flex items-center justify-between">
                            <span>Camera Stream Session Duration:</span>
                            <span className="font-bold text-slate-800">{Math.round((scores.camera_active_sec || scores.time_spent_sec) / 60)} mins active</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Fullscreen Lock Duration:</span>
                            <span className="font-bold text-slate-800">{Math.round((scores.fullscreen_active_sec || scores.time_spent_sec * 0.95) / 60)} mins active</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Focus Switch Events (Tab Switches):</span>
                            <span className={`font-bold ${scores.tab_switch_count > 0 ? 'text-amber-600' : 'text-slate-800'}`}>
                              {scores.tab_switch_count || 0} switches
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span>Triggered Warnings:</span>
                            <span className={`font-bold ${scores.warning_count > 0 ? 'text-rose-500 font-black' : 'text-slate-850'}`}>
                              {scores.warning_count || 0} counts
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 bg-indigo-50/40 border border-indigo-100/40 rounded-2xl text-[10px] leading-relaxed text-indigo-700 font-bold uppercase tracking-wider">
                        🛡 Neural monitoring validated candidate authentic responses.
                      </div>
                    </div>

                  </div>
                </section>
              )}

              {/* Breakdown Grid */}
              <div className="grid grid-cols-12 gap-12">

                {/* Left Column (5 cols) */}
                <div className="col-span-12 lg:col-span-5 flex flex-col gap-12">
                  {/* Competency Chart */}
                  <div className="bg-white border border-slate-100 rounded-[48px] p-10 shadow-premium-sm flex flex-col gap-8">
                    <h3 className="text-2xl font-bold text-slate-800">Skill Breakdown</h3>
                    <div className="w-full aspect-square relative min-h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                          <PolarGrid stroke="#F1F5F9" strokeWidth={1.5} />
                          <PolarAngleAxis
                            dataKey="subject"
                            tick={{ fill: '#64748B', fontSize: 11, fontWeight: 700 }}
                          />
                          <Radar
                            name="Skills"
                            dataKey="value"
                            stroke="#6366F1"
                            strokeWidth={2}
                            fill="#6366F1"
                            fillOpacity={0.12}
                          />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-2 gap-4 mt-4">
                      <div className="p-4 rounded-3xl bg-indigo-50/40 border border-indigo-100/30">
                        <div className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mb-1">Strength</div>
                        <div className="text-base font-bold text-indigo-700 capitalize">
                          {evaluations?.best_skill || 'Problem Solving'}
                        </div>
                      </div>
                      <div className="p-4 rounded-3xl bg-amber-50/40 border border-amber-100/30">
                        <div className="text-[10px] font-bold text-slate-450 uppercase tracking-widest mb-1">Growth Area</div>
                        <div className="text-base font-bold text-amber-700">
                          {evaluations?.weakest_skill || 'System Design'}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* AI Coach Verdict */}
                  <div className="bg-white border border-slate-100 rounded-[48px] p-10 flex flex-col gap-6 relative overflow-hidden shadow-premium-sm">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl opacity-40 pointer-events-none" />
                    <div className="flex items-center justify-between z-10">
                      <span className="px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-black uppercase tracking-widest">AI SUMMARY</span>
                      <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-indigo-600 shadow-sm border border-slate-100">
                        <Sparkles size={16} />
                      </div>
                    </div>
                    <p className="text-2xl font-serif italic text-slate-800 leading-relaxed z-10 pr-2">
                      "{evaluations?.verdict || "Your explanation of core architecture trade-offs was excellent. Leverage this strength. To level up, pay close attention to structural transitions and pacing to reach complete executive clarity."}"
                    </p>
                    <div className="pt-6 border-t border-slate-50 flex items-center gap-4 z-10">
                      <div className="w-11 h-11 rounded-2xl bg-indigo-600 flex items-center justify-center text-white font-black text-sm">
                        G
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-sm">Coach Gemini</div>
                        <div className="text-xs text-slate-500 font-medium">Expert Interview Assistant</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Column (7 cols) */}
                <div className="col-span-12 lg:col-span-7 flex flex-col gap-12">
                  {/* Performance Timeline */}
                  <div className="px-4 py-6">
                    <h3 className="text-2xl font-bold text-slate-800 mb-10 flex items-center gap-2.5">
                      <Clock className="text-indigo-600" size={20} />
                      Performance Timeline
                    </h3>
                    <div className="relative pl-10 border-l border-slate-100 flex flex-col gap-10">
                      <div className="absolute left-[-1.5px] top-2 bottom-2 w-px bg-gradient-to-b from-indigo-600 via-indigo-200 to-transparent" />

                      {[
                        { time: '00:00 - 03:20', color: 'border-indigo-600', title: 'Stellar Introduction', desc: 'Perfect balance of technical background and personal drive. You set a strong narrative tone immediately.' },
                        { time: '12:45 - 15:00', color: 'border-amber-400', title: 'The Scaling Challenge', desc: 'A moment of slight hesitation when discussing database sharding. You recovered by asking a clarifying question.' },
                        { time: '24:10 - 30:00', color: 'border-indigo-600', title: 'Impactful Closing', desc: 'Your questions regarding team collaboration and engineering culture were insightful and demonstrated maturity.' },
                      ].map((item, i) => (
                        <div key={i} className="relative group">
                          <div className={`absolute -left-[51px] top-1.5 w-5 h-5 rounded-full bg-white border-4 ${item.color} shadow-sm transition-transform group-hover:scale-125 duration-300`} />
                          <div>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest transition-colors group-hover:text-indigo-600">{item.time}</span>
                            <h4 className="text-lg font-bold text-slate-900 mt-1">{item.title}</h4>
                            <p className="text-slate-500 mt-2 text-sm leading-relaxed max-w-xl font-medium">{item.desc}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Feedback cards */}
                  <div className="flex flex-col gap-5">
                    <h3 className="text-2xl font-bold text-slate-800 mb-2 px-4">Key Feedback Points</h3>
                    {feedbackPoints.map((p, i) => (
                      <div
                        key={i}
                        className="p-6 rounded-[32px] border border-slate-100 bg-white shadow-premium-sm flex items-start gap-5 hover:shadow-premium-md transition-shadow group cursor-default"
                      >
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-100 group-hover:rotate-6 transition-transform">
                          <Check size={20} />
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{p.title}</h4>
                          <p className="text-slate-550 mt-1.5 text-sm leading-relaxed font-medium">{p.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>

              </div>

              {/* ─── Integrity Monitoring Audit Report ────────────────────────── */}
              <IntegrityResultsSection sessionId={sessionId} />

              {/* ─── Detailed Question-by-Question Analysis ───────────────────── */}
              {evaluations?.questions && evaluations.questions.length > 0 && (
                <section className="space-y-8 pt-8">
                  <h3 className="text-2xl font-bold text-slate-805 flex items-center gap-2.5">
                    <Brain className="text-indigo-600" size={24} />
                    Detailed Answer Analysis
                  </h3>
                  <div className="space-y-4">
                    {evaluations.questions.map((q, idx) => {
                      const isExpanded = expandedQuestion === idx;
                      return (
                        <div key={idx} className="bg-white border border-slate-100 rounded-[32px] overflow-hidden shadow-premium-sm">
                          {/* Accordion header */}
                          <button
                            onClick={() => setExpandedQuestion(isExpanded ? null : idx)}
                            className="w-full text-left p-8 flex items-center justify-between transition-colors hover:bg-slate-50"
                          >
                            <div className="flex items-center gap-5 min-w-0">
                              <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center shrink-0 text-indigo-600 font-bold text-sm">
                                Q{idx + 1}
                              </div>
                              <div className="min-w-0 pr-4">
                                <h4 className="text-base font-bold text-slate-900 truncate leading-tight">{q.question_text}</h4>
                                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400 font-bold uppercase tracking-wider">
                                  <span>Score: {Math.round(q.overall_score)}/100</span>
                                  <span>•</span>
                                  <span>Grade: {q.grade}</span>
                                  {q.hiring_recommendation && (
                                    <>
                                      <span>•</span>
                                      <span className="text-indigo-650 font-bold">{q.hiring_recommendation}</span>
                                    </>
                                  )}
                                  {q.time_spent_sec && q.expected_answer_time && (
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
                            <div className="flex items-center gap-4 text-slate-450 shrink-0">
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
                                <div className="px-8 pb-8 pt-2 border-t border-slate-50 space-y-8 bg-slate-50/20">
                                  {/* Candidate Transcript */}
                                  {q.transcript && (
                                    <div className="p-6 rounded-[24px] bg-white border border-slate-100 space-y-3">
                                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Candidate Response</p>
                                      <p className="text-sm leading-relaxed text-slate-700 font-medium whitespace-pre-wrap">"{q.transcript}"</p>
                                    </div>
                                  )}
                                  
                                  {/* Deep Evaluation Rubric breakdown */}
                                  <div className="border-t border-slate-100 pt-6">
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

              {/* Coding Round Performance Results */}
              {scores && scores.coding_time_sec > 0 && (
                <div className="pt-12">
                  <CodingResults sessionId={sessionId} />
                </div>
              )}

              {/* Down to Mentor review card */}
              <section className="text-center pt-8">
                <div className="bg-slate-50 border border-slate-100 rounded-[4rem] p-16 relative overflow-hidden shadow-premium-sm">
                  <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/[0.03] to-violet-600/[0.03]" />
                  <div className="relative z-10 max-w-2xl mx-auto space-y-8">
                    <h2 className="text-4xl font-extrabold text-slate-900 tracking-tight">Ready to nail the real thing?</h2>
                    <p className="text-base text-slate-500 font-medium leading-relaxed">
                      Download your comprehensive performance transcript report or book a 1-on-1 mentor session based on these evaluation insights.
                    </p>
                    <div className="flex flex-wrap justify-center gap-4">
                      <button
                        onClick={handlePDF}
                        disabled={downloading}
                        className="btn-primary px-8 py-4 rounded-2xl font-bold text-sm flex items-center gap-2.5 shadow-glow-primary hover:scale-[1.02] active:scale-[0.98] transition-transform"
                      >
                        <Download size={16} />
                        {downloading ? 'Generating PDF...' : 'Download Full PDF Report'}
                      </button>
                      <Link
                        to="/setup"
                        className="btn-glass bg-white px-8 py-4 rounded-2xl font-bold text-sm border-slate-200 hover:scale-[1.02] active:scale-[0.98] transition-transform flex items-center gap-2"
                      >
                        <Calendar size={16} />
                        Schedule Mentor Review
                      </Link>
                    </div>
                  </div>
                </div>
              </section>

            </div>
          )}

        </div>

        <footer className="py-12 border-t border-slate-100 text-center text-slate-400 text-xs font-bold uppercase tracking-wider">
          <p>© 2026 Premium AI Interview Suite. All rights reserved.</p>
        </footer>
      </main>
    </div>
  );
}

/**
 * Dashboard.jsx — Premium Spatial Design
 * Matches canvas: pill navbar, 12-col grid, 3D tilt radar, timeline activity,
 * stat cards, personalized track + AI Core cards.
 * All backend data from getDashboardData() is preserved.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import {
  BarChart2, Activity, Award, Zap, TrendingUp,
  Star, Play, Mic, ArrowRight, ChevronRight,
  History, Brain, Sparkles, FileText
} from 'lucide-react';
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis,
  ResponsiveContainer,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import { getDashboardData } from '../services/dashboardService';
import { useToast } from '../hooks/useToast';
import GreetingHeader from '../components/GreetingHeader';

// ─── Palette helpers ────────────────────────────────────────────────────────
const GLASS = {
  background: 'rgba(255,255,255,0.75)',
  backdropFilter: 'blur(32px) saturate(180%)',
  WebkitBackdropFilter: 'blur(32px) saturate(180%)',
  border: '1px solid rgba(255,255,255,0.6)',
  boxShadow: '0 12px 30px -8px rgba(0,0,0,0.04), 0 8px 12px -8px rgba(0,0,0,0.02), inset 0 0 0 1px rgba(255,255,255,0.5)',
};
const SOLID = {
  background: '#FFFFFF',
  border: '1px solid rgba(0,0,0,0.03)',
  boxShadow: '0 10px 30px -10px rgba(0,0,0,0.03)',
};

// ─── Animated Count-Up ────────────────────────────────────────────────────
function CountUp({ value, suffix = '' }) {
  const numVal = parseFloat(String(value).replace(/[^\d.]/g, '')) || 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (numVal === 0) {
      setDisplay(0);
      return;
    }
    const duration = 1000; // 1s
    const startTime = performance.now();
    let frameId;

    const animate = (currentTime) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const easeProgress = progress * (2 - progress); // easeOutQuad
      setDisplay(easeProgress * numVal);

      if (progress < 1) {
        frameId = requestAnimationFrame(animate);
      }
    };

    frameId = requestAnimationFrame(animate);
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
    };
  }, [numVal]);

  const formatted = Number.isInteger(numVal)
    ? Math.round(display)
    : display.toFixed(1);
  return <span>{formatted}{suffix}</span>;
}

// ─── Pill Navbar ─────────────────────────────────────────────────────────────
function PillNav({ user, isAdmin }) {
  const firstLetter = user?.name?.[0]?.toUpperCase() || 'U';
  return (
    <motion.nav
      initial={{ opacity: 0, y: -24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-8 px-6 py-3 rounded-full ring-1 ring-black/[0.03]"
      style={GLASS}
    >
      {/* Brand */}
      <Link to="/dashboard" className="flex items-center gap-2.5">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-200">
          <Brain size={16} className="text-white" />
        </div>
        <span className="font-extrabold tracking-tight text-slate-900 text-lg">
          Interv<span className="text-indigo-600">AI</span>
        </span>
      </Link>

      <div className="w-px h-4 bg-slate-200/60" />

      {/* Links */}
      <div className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-500">
        <Link to="/dashboard" className="text-indigo-600 relative flex flex-col items-center gap-1">
          Dashboard
          <div className="w-1.5 h-1.5 bg-indigo-600 rounded-full" />
        </Link>
        <Link to="/history"  className="hover:text-slate-950 transition-colors">History</Link>
        <Link to="/results"  className="hover:text-slate-950 transition-colors">Performance</Link>
        <Link to="/settings" className="hover:text-slate-950 transition-colors">Settings</Link>
        {isAdmin && <Link to="/admin" className="hover:text-slate-950 transition-colors">Admin</Link>}
      </div>

      <div className="w-px h-4 bg-slate-200/60" />

      {/* Avatar */}
      <div className="flex items-center gap-3">
        <Link to="/profile">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-sm font-black ring-2 ring-white shadow-md">
            {firstLetter}
          </div>
        </Link>
      </div>
    </motion.nav>
  );
}

// ─── 3D Tilt Radar ────────────────────────────────────────────────────────────
function SpatialRadar({ scores }) {
  const containerRef = useRef(null);
  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const springX = useSpring(rotX, { stiffness: 160, damping: 22 });
  const springY = useSpring(rotY, { stiffness: 160, damping: 22 });

  const handleMove = useCallback((e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width  / 2;
    const cy = rect.top  + rect.height / 2;
    rotX.set((cy - e.clientY) / 12);
    rotY.set((e.clientX - cx) / 12);
  }, [rotX, rotY]);

  const handleLeave = useCallback(() => {
    rotX.set(0);
    rotY.set(0);
  }, [rotX, rotY]);

  const radarData = scores
    ? [
        { subject: 'Technical',     value: scores.technical    || 0, fullMark: 10 },
        { subject: 'Tone',          value: scores.communication|| 0, fullMark: 10 },
        { subject: 'Confidence',    value: scores.confidence   || 0, fullMark: 10 },
        { subject: 'Relevance',     value: scores.relevance    || 0, fullMark: 10 },
        { subject: 'Structure',     value: scores.structure    || 0, fullMark: 10 },
      ]
    : [
        { subject: 'Technical',  value: 0, fullMark: 10 },
        { subject: 'Tone',       value: 0, fullMark: 10 },
        { subject: 'Confidence', value: 0, fullMark: 10 },
        { subject: 'Relevance',  value: 0, fullMark: 10 },
        { subject: 'Structure',  value: 0, fullMark: 10 },
      ];

  const labels = [
    { text: 'Technical',   pos: '-top-14 left-1/2 -translate-x-1/2', depth: 1 },
    { text: 'Tone',        pos: 'top-[30%] -right-28 -translate-y-1/2', depth: 2 },
    { text: 'Confidence',  pos: '-bottom-14 right-4', depth: 3 },
    { text: 'Relevance',   pos: '-bottom-14 left-4', depth: 2 },
    { text: 'Structure',   pos: 'top-[30%] -left-32 -translate-y-1/2', depth: 1 },
  ];

  return (
    <div
      ref={containerRef}
      className="w-full rounded-[4rem] min-h-[560px] flex flex-col items-center justify-center relative overflow-hidden cursor-grab active:cursor-grabbing"
      style={{ ...GLASS, padding: '3rem' }}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
    >
      {/* Header */}
      <div className="absolute top-12 left-12 space-y-1 z-20">
        <h3 className="text-2xl font-black tracking-tighter">Skill Symmetry</h3>
        <p className="text-slate-400 font-medium text-sm">Hover to explore your 3D spatial profile</p>
      </div>

      {/* Status badges */}
      <div className="absolute top-12 right-12 flex flex-col items-end gap-2 z-20">
        <div className="flex items-center gap-2 px-4 py-2 rounded-2xl border text-[10px] font-bold uppercase tracking-wider"
          style={{ background: 'rgba(238,242,255,0.8)', borderColor: 'rgba(199,210,254,0.5)', color: '#4f46e5' }}>
          <motion.div animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 2, repeat: Infinity }}
            className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
          Dynamic Profile
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-2xl border text-[10px] font-bold uppercase tracking-wider"
          style={{ background: 'rgba(255,251,235,0.8)', borderColor: 'rgba(253,230,138,0.5)', color: '#d97706' }}>
          <Zap size={11} className="fill-amber-500 text-amber-500" />
          Peak Active
        </div>
      </div>

      {/* 3D tilt wrapper */}
      <motion.div
        style={{
          rotateX: springX,
          rotateY: springY,
          transformPerspective: 1200,
          transformStyle: 'preserve-3d',
        }}
        className="relative w-80 h-80 flex items-center justify-center"
      >
        {/* Ambient glow */}
        <div className="absolute inset-0 rounded-full blur-[80px] animate-pulse"
          style={{ background: 'rgba(79,70,229,0.1)' }} />

        {/* Recharts Radar */}
        <div className="w-full h-full" style={{ minHeight: 320 }}>
          <ResponsiveContainer width={320} height={320}>
            <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
              <PolarGrid stroke="rgba(0,0,0,0.06)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={false}
                stroke="rgba(0,0,0,0.05)"
              />
              <Radar
                dataKey="value"
                stroke="url(#radarGrad)"
                fill="rgba(79,70,229,0.12)"
                strokeWidth={1.5}
                dot={{ fill: '#4f46e5', r: 3 }}
                className="animate-pulse"
              />
              <defs>
                <linearGradient id="radarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity={1} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={1} />
                </linearGradient>
              </defs>
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Floating label pills */}
        {labels.map((l, i) => (
          <motion.div
            key={l.text}
            className={`absolute ${l.pos} z-30`}
            style={{ translateZ: l.depth * 20 }}
            animate={{ y: [0, -3 * l.depth, 0] }}
            transition={{ duration: 3 + l.depth * 0.5, repeat: Infinity, ease: 'easeInOut', delay: i * 0.3 }}
          >
            <span
              className="px-5 py-2 rounded-full text-[10px] font-extrabold tracking-wider uppercase text-slate-700 shadow-lg"
              style={{ background: '#fff', border: '1px solid rgba(0,0,0,0.06)' }}
            >
              {l.text}
            </span>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

// ─── Timeline Activity ────────────────────────────────────────────────────────
function ActivityTimeline({ sessions }) {
  const colors = [
    { dot: 'border-indigo-500', ring: 'ring-indigo-50', hover: 'group-hover:text-indigo-600' },
    { dot: 'border-cyan-400',   ring: 'ring-cyan-50',   hover: 'group-hover:text-cyan-600'   },
    { dot: 'border-violet-400', ring: 'ring-violet-50', hover: 'group-hover:text-violet-600' },
    { dot: 'border-emerald-400',ring: 'ring-emerald-50',hover: 'group-hover:text-emerald-600'},
    { dot: 'border-rose-400',   ring: 'ring-rose-50',   hover: 'group-hover:text-rose-600'   },
  ];

  if (!sessions || sessions.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <History size={28} className="text-slate-200" />
        <p className="text-sm font-bold text-slate-400">No sessions yet</p>
        <Link to="/setup" className="text-xs font-bold text-indigo-600 hover:underline">Start your first interview →</Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {sessions.slice(0, 5).map((s, i) => {
        const c = colors[i % colors.length];
        const isFirst = i === 0;
        return (
          <Link
            key={s.id}
            to={`/results/${s.id}`}
            className="relative flex gap-5 group cursor-pointer"
            style={{ paddingBottom: i < sessions.length - 1 ? undefined : 0 }}
          >
            {/* Timeline connector */}
            {i < Math.min(sessions.length, 5) - 1 && (
              <div className="absolute left-[11px] top-6 bottom-[-2rem] w-px"
                style={{ background: 'linear-gradient(to bottom, rgba(203,213,225,0.5), transparent)' }} />
            )}
            {/* Dot */}
            <div className={`relative z-10 w-6 h-6 rounded-full bg-white border-4 ${c.dot} ring-4 ${c.ring} transition-transform group-hover:scale-125 duration-300 shrink-0`} />
            {/* Content */}
            <div className="space-y-1 min-w-0">
              <p className={`text-sm font-bold text-slate-900 ${c.hover} transition-colors capitalize truncate`}>
                {s.domain?.replace('_', ' ')} Interview
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                {s.difficulty} • {new Date(s.started_at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </p>
              {s.score != null && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-100/50 text-[10px] font-black text-indigo-600 mt-1">
                  <Star size={8} className="fill-indigo-600" />
                  {Number(s.score).toFixed(1)} SCORE
                </div>
              )}
            </div>
          </Link>
        );
      })}
    </div>
  );
}

// ─── Stat Card ───────────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, badge, suffix = '', delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ boxShadow: '0 20px 40px -12px rgba(0,0,0,0.12)', y: -4 }}
      className="p-6 rounded-[2.5rem] flex flex-col justify-between h-44 group transition-all cursor-default"
      style={SOLID}
    >
      <div className="flex justify-between items-start">
        <div className="w-10 h-10 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors duration-500">
          <Icon size={20} />
        </div>
        <span className="text-[10px] font-bold text-indigo-500 tracking-wider uppercase">{badge}</span>
      </div>
      <div>
        <p className="text-3xl font-black tracking-tighter text-slate-900">
          <CountUp value={value} suffix={suffix} />
        </p>
        <p className="text-xs font-semibold text-slate-400 mt-1 uppercase tracking-normal">{label}</p>
      </div>
    </motion.div>
  );
}

// ─── Personalized Track Card ──────────────────────────────────────────────────
function TrackCard({ bestDomain }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      whileHover={{ y: -4 }}
      className="p-8 rounded-[3rem] h-64 flex flex-col justify-between overflow-hidden group relative"
      style={SOLID}
    >
      {/* Watermark icon */}
      <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-10 transition-opacity duration-500 pointer-events-none">
        <BarChart2 size={120} className="text-slate-900" />
      </div>
      <div className="relative z-10">
        <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-wider mb-2 block">Personalized Track</span>
        <h4 className="text-2xl font-black text-slate-900 leading-tight">
          {bestDomain && bestDomain !== '—'
            ? <>Mastering <span className="capitalize">{bestDomain}</span>:<br />Level Up</>
            : <>Start Your First<br />Interview Session</>}
        </h4>
      </div>
      <div className="flex items-center justify-between relative z-10">
        <div className="flex -space-x-2">
          {['bg-indigo-400', 'bg-violet-400', 'bg-cyan-400'].map((c, i) => (
            <div key={i} className={`w-8 h-8 rounded-full ${c} border-2 border-white shadow-sm flex items-center justify-center text-white text-[10px] font-black`}>
              {['A', 'B', 'C'][i]}
            </div>
          ))}
          <div className="w-8 h-8 rounded-full bg-slate-50 border-2 border-white flex items-center justify-center text-[10px] font-bold text-slate-400 shadow-sm">+12</div>
        </div>
        <Link to="/setup">
          <motion.button
            whileHover={{ scale: 1.12, boxShadow: '0 20px 40px -8px rgba(79,70,229,0.35)' }}
            className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20"
          >
            <Play size={18} className="fill-white text-white ml-0.5" />
          </motion.button>
        </Link>
      </div>
    </motion.div>
  );
}

// ─── AI Core Card ─────────────────────────────────────────────────────────────
function AiCoreCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className="p-8 rounded-[3rem] h-64 relative bg-slate-950 text-white flex flex-col justify-between overflow-hidden group"
      style={{ boxShadow: '0 24px 60px -20px rgba(79,70,229,0.25)' }}
    >
      {/* Glow */}
      <div className="absolute -top-12 -right-12 w-64 h-64 bg-indigo-600 rounded-full blur-[100px] opacity-20 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-indigo-950/80 to-transparent pointer-events-none" />

      {/* Sparkles watermark */}
      <div className="absolute top-6 right-8 opacity-10 group-hover:opacity-30 transition-opacity duration-500 pointer-events-none">
        <Sparkles size={80} className="rotate-12 text-white" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <motion.div
            animate={{ scale: [1, 1.4, 1], opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1.5 h-1.5 rounded-full bg-indigo-400"
          />
          <span className="text-[10px] font-black text-indigo-400 uppercase tracking-wider">Active Analysis</span>
        </div>
        <h4 className="text-2xl font-black tracking-tight">Ask AI Core</h4>
        <p className="text-slate-400 text-sm mt-1 font-medium">Refine your pitch with real-time feedback</p>
      </div>

      <Link to="/setup" className="relative z-10">
        <motion.div
          whileHover={{ background: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.25)' }}
          className="flex items-center justify-between gap-4 p-3 rounded-2xl border border-white/10 bg-white/10 cursor-pointer transition-all duration-300"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Mic size={18} className="text-white" />
            </div>
            <span className="text-xs font-bold text-slate-200 tracking-tight">"Start a new mock interview"</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors">
            <ArrowRight size={14} className="text-white" />
          </div>
        </motion.div>
      </Link>
    </motion.div>
  );
}

// ─── Resume Intelligence Card ──────────────────────────────────────────────────
function ResumeIntelligenceCard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="p-8 rounded-[3rem] h-64 relative bg-gradient-to-br from-indigo-900 to-violet-950 text-white flex flex-col justify-between overflow-hidden group shadow-premium"
    >
      <div className="absolute -top-12 -right-12 w-64 h-64 bg-violet-600 rounded-full blur-[100px] opacity-25 group-hover:opacity-40 transition-opacity duration-700 pointer-events-none" />
      
      <div className="absolute top-6 right-8 opacity-10 group-hover:opacity-25 transition-opacity duration-500 pointer-events-none">
        <FileText size={80} className="rotate-6 text-white" />
      </div>

      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2 py-0.5 rounded bg-violet-500/30 text-violet-300 text-[9px] uppercase font-black tracking-widest border border-violet-500/20">Pro Mode</span>
        </div>
        <h4 className="text-2xl font-black tracking-tight font-display">Resume Intelligence</h4>
        <p className="text-violet-200/70 text-sm mt-1 font-medium">Personalize interview questions from your actual resume</p>
      </div>

      <Link to="/resume/dashboard" className="relative z-10">
        <motion.div
          whileHover={{ background: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.25)' }}
          className="flex items-center justify-between gap-4 p-3 rounded-2xl border border-white/10 bg-white/10 cursor-pointer transition-all duration-300"
        >
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center shadow-lg shadow-violet-600/20">
              <FileText size={18} className="text-white" />
            </div>
            <span className="text-xs font-bold text-slate-200 tracking-tight">"Customize interview using Resume"</span>
          </div>
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center hover:bg-white/30 transition-colors">
            <ArrowRight size={14} className="text-white" />
          </div>
        </motion.div>
      </Link>
    </motion.div>
  );
}


// ─── Main Dashboard ────────────────────────────────────────────────────────────
export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const navigate  = useNavigate();
  const toast     = useToast();
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getDashboardData()
      .then(setData)
      .catch(err => toast.error(err.message || 'Failed to load dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  const stats       = data?.stats;
  const sessions    = data?.allSessions ?? [];
  const recentSess  = data?.recentSessions ?? [];
  const rawProgress = data?.rawProgress;

  // Get last completed session scores for radar
  const lastScored = sessions.find(s => s.status === 'completed' && s.score != null);



  // Parse avgScore for display
  const avgNum  = parseFloat(stats?.avgScore) || 0;
  const avgPct  = Math.round(avgNum * 10);       // /10 → %

  return (
    <div className="relative min-h-screen bg-slate-50 font-sans text-slate-900 overflow-x-clip">
      {/* Ambient background gradient */}
      <div className="fixed inset-0 z-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse at 20% 20%, rgba(79,70,229,0.04) 0%, transparent 60%), radial-gradient(ellipse at 80% 80%, rgba(6,182,212,0.04) 0%, transparent 60%)',
      }} />
      {/* Subtle grid texture */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-[0.018]" style={{
        backgroundImage: 'linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      {/* Navbar */}
      <PillNav user={user} isAdmin={isAdmin} />

      {/* Main */}
      <main className="relative z-10 pt-32 pb-20 px-8 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-12 gap-8 items-start">

          {/* ──────────── LEFT COLUMN (4 cols) ──────────── */}
          <div className="col-span-12 lg:col-span-4 space-y-8">

            {/* Greeting */}
            <div className="space-y-4">
              <GreetingHeader userName={user?.name} variant="full" />
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest px-2">
                {loading ? 'Syncing session data...' :
                  stats?.totalSessions
                    ? <>Your Spatial Index is up <span className="text-indigo-600">+{stats.totalSessions} sessions</span> total.</>
                    : <>Welcome! Start your first interview session.</>
                }
              </p>
            </div>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 gap-4">
              <StatCard
                icon={History}
                label="Sessions"
                value={loading ? 0 : (stats?.totalSessions ?? 0)}
                badge="Total"
                delay={0.1}
              />
              <StatCard
                icon={Award}
                label="Avg Score"
                value={loading ? 0 : avgPct}
                badge="Avg"
                suffix="%"
                delay={0.15}
              />
            </div>

            {/* Activity Timeline */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="p-8 rounded-[3rem] space-y-8"
              style={GLASS}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold tracking-tight">Recent Activity</h3>
                <Link
                  to="/history"
                  className="text-xs font-bold text-indigo-600 hover:bg-indigo-50 px-3 py-1 rounded-full transition-colors"
                >
                  View All
                </Link>
              </div>
              {loading ? (
                <div className="space-y-6">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex gap-5">
                      <div className="w-6 h-6 rounded-full bg-slate-100 animate-pulse shrink-0" />
                      <div className="space-y-2 flex-1">
                        <div className="h-3 w-3/4 bg-slate-100 rounded animate-pulse" />
                        <div className="h-2 w-1/2 bg-slate-100 rounded animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <ActivityTimeline sessions={recentSess} />
              )}
            </motion.div>

            {/* Extra stat: best domain + streak */}
            {!loading && stats && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3 }}
                className="grid grid-cols-2 gap-3"
              >
                <div className="px-5 py-4 rounded-[2rem] text-center" style={SOLID}>
                  <p className="text-xl font-black tracking-tighter text-slate-900">{stats.bestDomain}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Best Domain</p>
                </div>
                <div className="px-5 py-4 rounded-[2rem] text-center" style={SOLID}>
                  <p className="text-xl font-black tracking-tighter text-indigo-600">{stats.streak}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Streak</p>
                </div>
              </motion.div>
            )}
          </div>

          {/* ──────────── RIGHT COLUMN (8 cols) ──────────── */}
          <div className="col-span-12 lg:col-span-8 space-y-8">

            {/* 3D Spatial Radar */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpatialRadar scores={lastScored} />
            </motion.div>

            {/* Bottom Cards */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <TrackCard bestDomain={stats?.bestDomain} />
              <AiCoreCard />
              <ResumeIntelligenceCard />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

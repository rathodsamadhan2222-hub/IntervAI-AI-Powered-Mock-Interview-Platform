/**
 * InterviewJourneySection.jsx
 * Immersive storytelling slider — walks the user through the complete IntervAI
 * interview journey: Upload → AI Analysis → Questions → Coding → Evaluation
 * → Integrity Monitoring → Recruiter Report.
 *
 * Interaction: mouse wheel · arrow keys · touch swipe · nav dots · prev/next buttons
 * Animation: Framer Motion 3D transforms, parallax, glassmorphism, depth.
 */
import { useState, useRef, useCallback, memo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FileText, Brain, MessageSquare, Code2, BarChart3,
  Shield, Users, ChevronLeft, ChevronRight, Upload,
  Check, AlertTriangle, Cpu, Zap, Eye
} from 'lucide-react';

// ─── Slide data ──────────────────────────────────────────────────────────────
const SLIDES = [
  {
    id: 'upload',
    step: '01',
    label: 'Resume Upload',
    headline: 'Upload Your Resume.',
    sub: 'IntervAI reads your resume and understands your technical background before the interview begins.',
    accent: '#6366f1',
    accentB: '#8b5cf6',
    icon: Upload,
    bg: 'from-indigo-950 via-indigo-900 to-violet-950',
    Visual: ResumeUploadVisual,
  },
  {
    id: 'intelligence',
    step: '02',
    label: 'Resume Intelligence',
    headline: 'AI Understands You.',
    sub: 'Our AI builds a complete technical profile — skills, projects, frameworks — before asking a single question.',
    accent: '#06b6d4',
    accentB: '#3b82f6',
    icon: Brain,
    bg: 'from-cyan-950 via-slate-900 to-blue-950',
    Visual: ResumeIntelligenceVisual,
  },
  {
    id: 'questions',
    step: '03',
    label: 'Personalized Interview',
    headline: 'Questions Built For You.',
    sub: 'No generic questions. Every interview is unique — each question ties directly to your resume.',
    accent: '#a855f7',
    accentB: '#ec4899',
    icon: MessageSquare,
    bg: 'from-purple-950 via-fuchsia-950 to-pink-950',
    Visual: PersonalizedQuestionsVisual,
  },
  {
    id: 'coding',
    step: '04',
    label: 'Coding Assessment',
    headline: 'Real Coding. Real Pressure.',
    sub: 'Your code is evaluated like LeetCode and HackerRank — hidden test cases, runtime, memory, complexity.',
    accent: '#10b981',
    accentB: '#06b6d4',
    icon: Code2,
    bg: 'from-emerald-950 via-teal-950 to-cyan-950',
    Visual: CodingInterviewVisual,
  },
  {
    id: 'evaluation',
    step: '05',
    label: 'AI Evaluation',
    headline: 'Recruiter-Level Feedback.',
    sub: 'Every answer receives detailed AI feedback across 6 dimensions — not just a score.',
    accent: '#f59e0b',
    accentB: '#ef4444',
    icon: BarChart3,
    bg: 'from-amber-950 via-orange-950 to-red-950',
    Visual: EvaluationVisual,
  },
  {
    id: 'integrity',
    step: '06',
    label: 'Integrity Monitoring',
    headline: 'Secure. Monitored. Fair.',
    sub: 'IntervAI monitors interview integrity silently — face detection, tab switches, fullscreen, mobile detection.',
    accent: '#ef4444',
    accentB: '#f97316',
    icon: Shield,
    bg: 'from-red-950 via-rose-950 to-orange-950',
    Visual: IntegrityVisual,
  },
  {
    id: 'recruiter',
    step: '07',
    label: 'Recruiter Report',
    headline: 'The Complete Picture.',
    sub: 'The final report mirrors exactly what a recruiter needs to make a confident hiring decision.',
    accent: '#22c55e',
    accentB: '#06b6d4',
    icon: Users,
    bg: 'from-green-950 via-emerald-950 to-teal-950',
    Visual: RecruiterDashboardVisual,
  },
];

// ─── Slide Visuals ────────────────────────────────────────────────────────────

function ResumeUploadVisual({ active }) {
  const skills = ['Python', 'React', 'FastAPI', 'Docker', 'AWS', 'Redis'];
  return (
    <div className="relative w-full h-full flex items-center justify-center">
      {/* Resume card */}
      <motion.div
        initial={{ y: -60, opacity: 0, rotateX: -20 }}
        animate={active ? { y: 0, opacity: 1, rotateX: 0 } : { y: -60, opacity: 0 }}
        transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-4 bg-white/10 backdrop-blur-xl border border-white/20 rounded-3xl p-6 shadow-2xl"
        style={{ transformPerspective: 800 }}
      >
        {/* Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-indigo-500/30 border border-indigo-400/40 flex items-center justify-center">
            <FileText size={18} className="text-indigo-300" />
          </div>
          <div>
            <div className="text-white font-bold text-sm">resume.pdf</div>
            <div className="text-white/40 text-xs">2.4 MB · Uploading…</div>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1.5 bg-white/10 rounded-full overflow-hidden mb-5">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg,#6366f1,#a855f7)' }}
            initial={{ width: '0%' }}
            animate={active ? { width: '100%' } : { width: '0%' }}
            transition={{ delay: 0.6, duration: 1.8, ease: 'easeInOut' }}
          />
        </div>

        {/* Scanning laser beam */}
        {active && (
          <motion.div
            className="absolute left-0 right-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, #6366f1, transparent)' }}
            animate={{ top: ['20%', '90%', '20%'] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Skills appearing */}
        <div className="flex flex-wrap gap-2 mt-2">
          {skills.map((sk, i) => (
            <motion.span
              key={sk}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.7 }}
              transition={{ delay: 1.0 + i * 0.15, duration: 0.4 }}
              className="px-3 py-1 rounded-full text-xs font-bold border"
              style={{ borderColor: '#6366f1aa', color: '#a5b4fc', background: '#6366f120' }}
            >
              {sk}
            </motion.span>
          ))}
        </div>

        {/* Floating particles */}
        {active && [0, 1, 2, 3].map(i => (
          <motion.div
            key={i}
            className="absolute w-1 h-1 rounded-full bg-indigo-400"
            style={{ left: `${20 + i * 20}%`, top: '50%' }}
            animate={{ y: [-20, -60, -20], opacity: [0, 1, 0] }}
            transition={{ duration: 2, repeat: Infinity, delay: i * 0.4 }}
          />
        ))}
      </motion.div>
    </div>
  );
}

function ResumeIntelligenceVisual({ active }) {
  const nodes = [
    { label: 'Python', angle: 0 },
    { label: 'React', angle: 51 },
    { label: 'FastAPI', angle: 102 },
    { label: 'Docker', angle: 153 },
    { label: 'MySQL', angle: 204 },
    { label: 'AWS', angle: 255 },
    { label: 'Redis', angle: 306 },
  ];
  const projects = ['IntervAI Platform', 'News Corrector', 'Tourism App'];
  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
      {/* Central brain */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={active ? { scale: 1, opacity: 1 } : { scale: 0, opacity: 0 }}
        transition={{ delay: 0.3, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-20 h-20 rounded-full flex items-center justify-center z-10"
        style={{ background: 'radial-gradient(circle, #06b6d4, #3b82f6)', boxShadow: '0 0 40px #06b6d450' }}
      >
        <Brain size={32} className="text-white" />
        {active && (
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-cyan-400/30"
            animate={{ scale: [1, 1.5, 1], opacity: [0.5, 0, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        )}
      </motion.div>

      {/* Orbiting skill nodes */}
      {nodes.map((node, i) => {
        const rad = (node.angle * Math.PI) / 180;
        const r = 90;
        const x = Math.cos(rad) * r;
        const y = Math.sin(rad) * r;
        return (
          <motion.div
            key={node.label}
            initial={{ opacity: 0, x: 0, y: 0 }}
            animate={active ? { opacity: 1, x, y } : { opacity: 0, x: 0, y: 0 }}
            transition={{ delay: 0.5 + i * 0.1, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="absolute flex items-center justify-center"
          >
            <div
              className="px-2 py-1 rounded-full text-[10px] font-bold border whitespace-nowrap"
              style={{ borderColor: '#06b6d460', color: '#67e8f9', background: '#06b6d415' }}
            >
              {node.label}
            </div>
            {/* Connection line - rendered as SVG line is complex, use border-dotted trick */}
          </motion.div>
        );
      })}

      {/* Projects panel at bottom */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
        transition={{ delay: 1.2, duration: 0.6 }}
        className="absolute bottom-4 left-4 right-4 bg-white/5 border border-white/10 rounded-2xl p-3"
      >
        <div className="text-[9px] font-black uppercase tracking-widest text-white/30 mb-2">Projects Detected</div>
        {projects.map((p, i) => (
          <motion.div
            key={p}
            initial={{ opacity: 0, x: -10 }}
            animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -10 }}
            transition={{ delay: 1.4 + i * 0.15 }}
            className="flex items-center gap-2 py-1"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
            <span className="text-xs text-white/70 font-medium">{p}</span>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}

function PersonalizedQuestionsVisual({ active }) {
  const questions = [
    'Explain FastAPI Dependency Injection.',
    'Why did you choose React for your project?',
    'Explain Docker Networking in detail.',
    'How would you scale your IntervAI platform?',
  ];
  return (
    <div className="relative w-full h-full flex flex-col gap-3 p-4 justify-center overflow-hidden">
      {questions.map((q, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, x: -40, rotateY: -15 }}
          animate={active ? { opacity: 1, x: 0, rotateY: 0 } : { opacity: 0, x: -40, rotateY: -15 }}
          transition={{ delay: 0.3 + i * 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          whileHover={{ x: 8, transition: { duration: 0.2 } }}
          className="flex items-start gap-3 p-3 rounded-xl border cursor-default"
          style={{
            background: 'rgba(168,85,247,0.08)',
            borderColor: 'rgba(168,85,247,0.25)',
            transformPerspective: 600,
          }}
        >
          <div className="w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5"
            style={{ background: 'rgba(168,85,247,0.3)' }}>
            <MessageSquare size={10} className="text-purple-300" />
          </div>
          <p className="text-white/80 text-xs font-medium leading-relaxed">{q}</p>
        </motion.div>
      ))}
      {/* Floating tag */}
      <motion.div
        animate={active ? { y: [0, -6, 0] } : {}}
        transition={{ duration: 3, repeat: Infinity }}
        className="absolute top-3 right-3 px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest"
        style={{ background: 'rgba(168,85,247,0.3)', color: '#d8b4fe' }}
      >
        AI Generated
      </motion.div>
    </div>
  );
}

function CodingInterviewVisual({ active }) {
  const lines = [
    { text: 'def two_sum(nums, target):', indent: 0, color: '#34d399' },
    { text: '    seen = {}', indent: 1, color: '#6ee7b7' },
    { text: '    for i, n in enumerate(nums):', indent: 1, color: '#6ee7b7' },
    { text: '        diff = target - n', indent: 2, color: '#a7f3d0' },
    { text: '        if diff in seen:', indent: 2, color: '#a7f3d0' },
    { text: '            return [seen[diff], i]', indent: 3, color: '#d1fae5' },
    { text: '        seen[n] = i', indent: 3, color: '#d1fae5' },
  ];
  const tests = ['✓ Test 1 Passed', '✓ Test 2 Passed', '✓ Hidden Case'];
  return (
    <div className="relative w-full h-full flex flex-col p-4 gap-3 overflow-hidden">
      {/* Editor */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="flex-1 rounded-2xl overflow-hidden border"
        style={{ background: '#0d1117', borderColor: '#30363d' }}
      >
        {/* Editor header */}
        <div className="flex items-center gap-2 px-3 py-2 border-b border-white/5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <span className="text-white/30 text-[10px] font-mono ml-2">solution.py</span>
        </div>
        <div className="p-3 font-mono text-[11px] space-y-0.5">
          {lines.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0 }}
              animate={active ? { opacity: 1 } : { opacity: 0 }}
              transition={{ delay: 0.5 + i * 0.12 }}
              className="flex"
            >
              <span className="text-white/20 w-5 shrink-0 text-right mr-3">{i + 1}</span>
              <span style={{ paddingLeft: `${line.indent * 12}px`, color: line.color }}>{line.text}</span>
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Test results */}
      <div className="flex gap-2">
        {tests.map((t, i) => (
          <motion.div
            key={t}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ delay: 1.4 + i * 0.15 }}
            className="flex-1 px-2 py-1.5 rounded-xl text-[9px] font-bold text-center"
            style={{ background: 'rgba(16,185,129,0.15)', color: '#6ee7b7', border: '1px solid rgba(16,185,129,0.3)' }}
          >
            {t}
          </motion.div>
        ))}
      </div>

      {/* Runtime stats */}
      <div className="flex gap-3">
        {[{ label: 'Runtime', val: '48ms' }, { label: 'Memory', val: '16.2 MB' }].map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0 }}
            animate={active ? { opacity: 1 } : { opacity: 0 }}
            transition={{ delay: 1.8 + i * 0.1 }}
            className="flex-1 text-center"
          >
            <div className="text-[9px] text-white/30 uppercase tracking-widest">{s.label}</div>
            <div className="text-emerald-400 font-black text-sm">{s.val}</div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

function EvaluationVisual({ active }) {
  const metrics = [
    { label: 'Technical Accuracy', value: 88, color: '#f59e0b' },
    { label: 'Problem Solving', value: 92, color: '#ef4444' },
    { label: 'Answer Structure', value: 79, color: '#a855f7' },
    { label: 'Real-world Knowledge', value: 85, color: '#06b6d4' },
    { label: 'Communication', value: 91, color: '#10b981' },
  ];
  return (
    <div className="relative w-full h-full flex flex-col gap-3 p-4 justify-center overflow-hidden">
      {/* Score ring */}
      <div className="flex items-center gap-4 mb-1">
        <div className="relative w-16 h-16 shrink-0">
          <svg viewBox="0 0 60 60" className="w-full h-full -rotate-90">
            <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
            <motion.circle
              cx="30" cy="30" r="24"
              fill="none" stroke="#f59e0b" strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray="150.8"
              initial={{ strokeDashoffset: 150.8 }}
              animate={active ? { strokeDashoffset: 150.8 * (1 - 0.87) } : { strokeDashoffset: 150.8 }}
              transition={{ delay: 0.4, duration: 1.2, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-white font-black text-lg">87</span>
          </div>
        </div>
        <div>
          <div className="text-white font-black text-base">Excellent</div>
          <div className="text-white/40 text-xs">Overall Score</div>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
          transition={{ delay: 1.4 }}
          className="ml-auto px-3 py-1.5 rounded-full text-xs font-black"
          style={{ background: 'rgba(34,197,94,0.2)', color: '#86efac', border: '1px solid rgba(34,197,94,0.3)' }}
        >
          Strong Hire
        </motion.div>
      </div>

      {/* Metric bars */}
      <div className="space-y-2">
        {metrics.map((m, i) => (
          <div key={m.label} className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-white/50 font-medium">{m.label}</span>
              <span className="font-bold" style={{ color: m.color }}>{m.value}</span>
            </div>
            <div className="h-1 bg-white/5 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: m.color }}
                initial={{ width: 0 }}
                animate={active ? { width: `${m.value}%` } : { width: 0 }}
                transition={{ delay: 0.5 + i * 0.12, duration: 0.8, ease: 'easeOut' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function IntegrityVisual({ active }) {
  const events = [
    { icon: Check, label: 'Camera Connected', color: '#22c55e' },
    { icon: Eye, label: 'Face Detected', color: '#22c55e' },
    { icon: Zap, label: 'Fullscreen Active', color: '#22c55e' },
    { icon: AlertTriangle, label: 'Tab Switch Detected', color: '#ef4444' },
  ];
  return (
    <div className="relative w-full h-full flex flex-col gap-3 p-4 overflow-hidden">
      {/* Camera preview */}
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="relative rounded-2xl overflow-hidden border aspect-video"
        style={{ background: '#0f172a', borderColor: 'rgba(239,68,68,0.4)', maxHeight: 100 }}
      >
        {/* Face detection box */}
        {active && (
          <motion.div
            className="absolute border-2 border-red-400 rounded-lg"
            style={{ width: 50, height: 60, top: 15, left: '50%', marginLeft: -25 }}
            animate={{ borderColor: ['#ef4444', '#22c55e', '#ef4444'] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <div className="absolute -top-1 left-1/2 -translate-x-1/2 text-[8px] font-bold px-1 rounded bg-green-500 text-white whitespace-nowrap">Face OK</div>
            {/* Corner markers */}
            {['-top-0.5 -left-0.5', '-top-0.5 -right-0.5', '-bottom-0.5 -left-0.5', '-bottom-0.5 -right-0.5'].map((pos, i) => (
              <div key={i} className={`absolute ${pos} w-2 h-2 border-2 border-green-400`}
                style={{ borderRadius: 1 }} />
            ))}
          </motion.div>
        )}
        <div className="absolute bottom-2 left-3 text-[9px] text-red-400 font-bold flex items-center gap-1">
          <motion.div className="w-1.5 h-1.5 rounded-full bg-red-500"
            animate={active ? { opacity: [1, 0, 1] } : {}}
            transition={{ duration: 1, repeat: Infinity }} />
          REC
        </div>
      </motion.div>

      {/* Event log */}
      <div className="space-y-2 flex-1">
        {events.map((ev, i) => (
          <motion.div
            key={ev.label}
            initial={{ opacity: 0, x: -20 }}
            animate={active ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
            transition={{ delay: 0.8 + i * 0.2 }}
            className="flex items-center gap-2 p-2 rounded-xl border"
            style={{
              background: `${ev.color}10`,
              borderColor: `${ev.color}30`,
            }}
          >
            <ev.icon size={12} style={{ color: ev.color }} />
            <span className="text-xs font-semibold" style={{ color: ev.color }}>{ev.label}</span>
            <div className="ml-auto text-[9px] text-white/30">now</div>
          </motion.div>
        ))}
      </div>

      {/* Integrity score */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={active ? { opacity: 1 } : { opacity: 0 }}
        transition={{ delay: 1.8 }}
        className="flex items-center justify-between px-3 py-2 rounded-xl border"
        style={{ background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.3)' }}
      >
        <span className="text-xs font-black text-white/70 uppercase tracking-wider">Integrity Score</span>
        <span className="font-black text-xl text-red-400">85</span>
      </motion.div>
    </div>
  );
}

function RecruiterDashboardVisual({ active }) {
  const cards = [
    { label: 'Resume Score', val: '82', color: '#06b6d4' },
    { label: 'Technical', val: '88', color: '#6366f1' },
    { label: 'Coding', val: '91', color: '#10b981' },
    { label: 'Integrity', val: '94', color: '#f59e0b' },
  ];
  return (
    <div className="relative w-full h-full flex flex-col gap-3 p-4 overflow-hidden">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -15 }}
        animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: -15 }}
        transition={{ delay: 0.2, duration: 0.6 }}
        className="flex items-center gap-3"
      >
        <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
          <Users size={18} className="text-white/70" />
        </div>
        <div>
          <div className="text-white font-bold text-sm">Candidate Report</div>
          <div className="text-white/30 text-xs">Software Engineer · Senior</div>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0 }}
          transition={{ delay: 1.5 }}
          className="ml-auto px-3 py-1.5 rounded-full text-xs font-black"
          style={{ background: 'rgba(34,197,94,0.2)', color: '#86efac', border: '1px solid rgba(34,197,94,0.4)' }}
        >
          ★ Strong Hire
        </motion.div>
      </motion.div>

      {/* Score grid */}
      <div className="grid grid-cols-2 gap-2 flex-1">
        {cards.map((c, i) => (
          <motion.div
            key={c.label}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={active ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
            transition={{ delay: 0.5 + i * 0.15, duration: 0.5 }}
            className="rounded-2xl p-3 border"
            style={{ background: `${c.color}10`, borderColor: `${c.color}30` }}
          >
            <div className="text-[9px] font-black uppercase tracking-widest mb-1" style={{ color: `${c.color}90` }}>{c.label}</div>
            <div className="font-black text-2xl" style={{ color: c.color }}>{c.val}</div>
          </motion.div>
        ))}
      </div>

      {/* Strengths */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={active ? { opacity: 1 } : { opacity: 0 }}
        transition={{ delay: 1.2 }}
        className="p-3 rounded-xl border border-white/10 bg-white/5"
      >
        <div className="text-[9px] font-black text-white/30 uppercase tracking-widest mb-2">Key Strengths</div>
        <div className="flex flex-wrap gap-1.5">
          {['FastAPI Expert', 'React Proficiency', 'System Design'].map(s => (
            <span key={s} className="px-2 py-0.5 rounded-full text-[9px] font-bold"
              style={{ background: 'rgba(34,197,94,0.15)', color: '#86efac' }}>
              {s}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

// ─── Connection line between steps ───────────────────────────────────────────
const StepConnector = memo(({ active, accent }) => (
  <motion.div
    className="flex-1 h-px"
    initial={{ scaleX: 0, opacity: 0 }}
    animate={active ? { scaleX: 1, opacity: 1 } : { scaleX: 0, opacity: 0 }}
    transition={{ duration: 0.5, ease: 'easeOut' }}
    style={{ background: `linear-gradient(90deg, ${accent}60, transparent)`, transformOrigin: 'left' }}
  />
));

// ─── Main Journey Section ─────────────────────────────────────────────────────
export default function InterviewJourneySection() {
  const [active, setActive] = useState(0);
  const [direction, setDirection] = useState(1);
  const sectionRef = useRef(null);

  const goTo = useCallback((idx) => {
    setDirection(idx > active ? 1 : -1);
    setActive(idx);
  }, [active]);

  const prev = useCallback(() => goTo(Math.max(0, active - 1)), [active, goTo]);
  const next = useCallback(() => goTo(Math.min(SLIDES.length - 1, active + 1)), [active, goTo]);

  const slide = SLIDES[active];
  const SlideVisual = slide.Visual;

  // Card variants for 3D cinematic transition
  const cardVariants = {
    enter: (dir) => ({
      x: dir > 0 ? 120 : -120,
      opacity: 0,
      scale: 0.88,
      rotateY: dir > 0 ? 25 : -25,
      filter: 'blur(12px)',
    }),
    center: {
      x: 0,
      opacity: 1,
      scale: 1,
      rotateY: 0,
      filter: 'blur(0px)',
      transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
    },
    exit: (dir) => ({
      x: dir > 0 ? -120 : 120,
      opacity: 0,
      scale: 0.88,
      rotateY: dir > 0 ? -25 : 25,
      filter: 'blur(12px)',
      transition: { duration: 0.45, ease: [0.7, 0, 0.3, 1] },
    }),
  };

  return (
    <section
      ref={sectionRef}
      id="journey"
      className="relative py-32 overflow-hidden"
      style={{ background: '#080b14' }}
    >
      {/* Background gradient orbs */}
      <motion.div
        key={slide.id + '-orb1'}
        animate={{ scale: [1, 1.1, 1] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="absolute top-[-20%] left-[-10%] w-[700px] h-[700px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${slide.accent}20, transparent 70%)`, filter: 'blur(80px)' }}
      />
      <motion.div
        key={slide.id + '-orb2'}
        animate={{ scale: [1, 1.15, 1] }}
        transition={{ duration: 8, repeat: Infinity, delay: 2 }}
        className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, ${slide.accentB}15, transparent 70%)`, filter: 'blur(100px)' }}
      />

      {/* Floating particles */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full pointer-events-none"
          style={{
            width: 2 + (i % 3),
            height: 2 + (i % 3),
            left: `${10 + i * 12}%`,
            top: `${20 + (i % 4) * 20}%`,
            background: slide.accent,
            opacity: 0.3,
          }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.6, 0.2] }}
          transition={{ duration: 3 + i, repeat: Infinity, delay: i * 0.4 }}
        />
      ))}

      <div className="max-w-7xl mx-auto px-6">

        {/* Section label */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border mb-6 text-[11px] font-black uppercase tracking-[0.3em]"
            style={{ borderColor: `${slide.accent}40`, color: slide.accent, background: `${slide.accent}10` }}>
            <Cpu size={12} />
            IntervAI Experience
          </div>
          <h2 className="text-5xl md:text-7xl font-black tracking-tight text-white leading-[0.9] mb-6">
            YOUR COMPLETE<br />
            <span className="bg-clip-text text-transparent"
              style={{ backgroundImage: `linear-gradient(135deg, ${slide.accent}, ${slide.accentB})` }}>
              AI INTERVIEW JOURNEY.
            </span>
          </h2>
          <p className="text-white/40 text-lg font-medium max-w-xl mx-auto">
            Every stage powered by AI — from resume analysis to recruiter-ready evaluation.
          </p>
        </motion.div>

        {/* Step progress bar */}
        <div className="flex items-center gap-2 mb-10 overflow-x-auto pb-2 scrollbar-none">
          {SLIDES.map((s, i) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                onClick={() => goTo(i)}
                className="flex items-center gap-2 shrink-0"
              >
                <motion.div
                  animate={{
                    scale: i === active ? 1.1 : 1,
                    background: i === active ? s.accent : i < active ? `${s.accent}60` : 'rgba(255,255,255,0.05)',
                  }}
                  transition={{ duration: 0.3 }}
                  className="w-8 h-8 rounded-full flex items-center justify-center border"
                  style={{ borderColor: i <= active ? `${s.accent}80` : 'rgba(255,255,255,0.1)' }}
                >
                  {i < active ? (
                    <Check size={12} className="text-white" />
                  ) : (
                    <Icon size={13} style={{ color: i === active ? '#fff' : `${s.accent}80` }} />
                  )}
                </motion.div>
                {i < SLIDES.length - 1 && (
                  <div className="w-6 md:w-12 h-px" style={{
                    background: i < active
                      ? `linear-gradient(90deg, ${slide.accent}80, ${SLIDES[i + 1].accent}60)`
                      : 'rgba(255,255,255,0.08)'
                  }} />
                )}
              </button>
            );
          })}
        </div>

        {/* Main content: left text + right visual card */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center min-h-[520px]">

          {/* Left: text */}
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={slide.id + '-text'}
              custom={direction}
              variants={{
                enter: (d) => ({ x: d > 0 ? -40 : 40, opacity: 0 }),
                center: { x: 0, opacity: 1, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.1 } },
                exit: (d) => ({ x: d > 0 ? 40 : -40, opacity: 0, transition: { duration: 0.35 } }),
              }}
              initial="enter"
              animate="center"
              exit="exit"
              className="space-y-6"
            >
              {/* Step badge */}
              <div className="flex items-center gap-3">
                <div
                  className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.25em]"
                  style={{ background: `${slide.accent}20`, color: slide.accent, border: `1px solid ${slide.accent}40` }}
                >
                  Step {slide.step}
                </div>
                <div className="text-white/25 text-[10px] font-bold uppercase tracking-widest">{slide.label}</div>
              </div>

              {/* Headline */}
              <h3 className="text-4xl md:text-6xl font-black text-white leading-[0.95] tracking-tight">
                {slide.headline}
              </h3>

              {/* Description */}
              <p className="text-white/50 text-lg font-medium leading-relaxed max-w-md">
                {slide.sub}
              </p>

              {/* Journey connector */}
              {active < SLIDES.length - 1 && (
                <div className="flex items-center gap-3 pt-2">
                  <div className="text-white/20 text-sm font-semibold">Next:</div>
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-bold"
                    style={{ borderColor: `${SLIDES[active + 1].accent}40`, color: SLIDES[active + 1].accent, background: `${SLIDES[active + 1].accent}10` }}
                  >
                    {(() => { const N = SLIDES[active + 1].icon; return <N size={12} />; })()}
                    {SLIDES[active + 1].label}
                  </div>
                </div>
              )}

              {/* Prev / Next controls */}
              <div className="flex items-center gap-4 pt-4">
                <button
                  onClick={prev}
                  disabled={active === 0}
                  className="w-12 h-12 rounded-full border flex items-center justify-center transition-all disabled:opacity-20 hover:scale-110"
                  style={{ borderColor: 'rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.05)' }}
                >
                  <ChevronLeft size={18} className="text-white" />
                </button>
                <button
                  onClick={next}
                  disabled={active === SLIDES.length - 1}
                  className="flex items-center gap-2 px-6 py-3 rounded-full font-bold text-sm transition-all disabled:opacity-20 hover:scale-105 hover:brightness-110"
                  style={{ background: `linear-gradient(135deg, ${slide.accent}, ${slide.accentB})`, color: '#fff' }}
                >
                  {active === SLIDES.length - 1 ? 'Journey Complete' : 'Continue Journey'}
                  {active < SLIDES.length - 1 && <ChevronRight size={16} />}
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Right: 3D visual card */}
          <div className="relative" style={{ perspective: '1200px' }}>
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={slide.id + '-card'}
                custom={direction}
                variants={cardVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="relative rounded-3xl overflow-hidden border"
                style={{
                  background: `linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))`,
                  backdropFilter: 'blur(24px)',
                  borderColor: `${slide.accent}35`,
                  boxShadow: `0 0 80px ${slide.accent}20, 0 32px 80px rgba(0,0,0,0.5)`,
                  height: 400,
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Card header bar */}
                <div
                  className="flex items-center gap-3 px-5 py-3 border-b"
                  style={{ borderColor: `${slide.accent}20`, background: `${slide.accent}08` }}
                >
                  {(() => { const Icon = slide.icon; return <Icon size={16} style={{ color: slide.accent }} />; })()}
                  <span className="text-xs font-black uppercase tracking-widest" style={{ color: slide.accent }}>
                    {slide.label}
                  </span>
                  <div className="ml-auto flex gap-1.5">
                    {[1, 2, 3].map(d => (
                      <div key={d} className="w-2 h-2 rounded-full"
                        style={{ background: d === 1 ? '#ef4444' : d === 2 ? '#f59e0b' : '#22c55e', opacity: 0.6 }} />
                    ))}
                  </div>
                </div>

                {/* Visual content */}
                <div className="h-[calc(100%-48px)] overflow-hidden">
                  <SlideVisual active={true} accent={slide.accent} />
                </div>

                {/* Glow edge */}
                <div
                  className="absolute inset-0 rounded-3xl pointer-events-none"
                  style={{
                    boxShadow: `inset 0 0 60px ${slide.accent}10`,
                    background: `radial-gradient(ellipse at 50% 0%, ${slide.accent}08, transparent 70%)`,
                  }}
                />
              </motion.div>
            </AnimatePresence>

            {/* Navigation dots overlay */}
            <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
              {SLIDES.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => goTo(i)}
                  className="transition-all duration-300"
                >
                  <motion.div
                    animate={{
                      width: i === active ? 24 : 6,
                      background: i === active ? slide.accent : 'rgba(255,255,255,0.2)',
                    }}
                    className="h-1.5 rounded-full"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom progress fraction */}
        <div className="flex items-center justify-center gap-4 mt-16 text-white/20 text-sm font-bold">
          <span style={{ color: slide.accent }}>{String(active + 1).padStart(2, '0')}</span>
          <div className="w-32 h-px bg-white/10 relative overflow-hidden">
            <motion.div
              className="absolute inset-y-0 left-0"
              style={{ background: slide.accent }}
              animate={{ width: `${((active + 1) / SLIDES.length) * 100}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
          <span>{String(SLIDES.length).padStart(2, '0')}</span>
        </div>

      </div>
    </section>
  );
}

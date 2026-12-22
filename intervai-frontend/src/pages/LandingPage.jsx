/**
 * LandingPage.jsx — Fluid Organic Design
 * Features: blurred orbs, glass pill navigation, island container hero,
 * serif italic typeface enhancements, magnetic card overlays, rolodex depth slider,
 * performance charts, zen pulse sphere, celebratory score orb, and full footer.
 */
import { useRef, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Activity, Sparkles, Star, Mic, Check, ArrowRight, ArrowUpRight } from 'lucide-react';
import CustomCursor from '../components/CustomCursor';
import { useAuth } from '../context/AuthContext';
import GreetingHeader from '../components/GreetingHeader';
import InterviewJourneySection from '../components/InterviewJourneySection';

// ─── Floating Pill Nav ──────────────────────────────────────────────────────
function GlassNav() {
  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      className="fixed top-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-2xl px-6"
    >
      <div className="bg-white/75 backdrop-blur-2xl border border-white/40 px-8 py-4 flex items-center justify-between rounded-full shadow-[0_24px_64px_-16px_rgba(0,0,0,0.08)]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-black rounded-lg flex items-center justify-center">
            <Activity className="text-white w-4 h-4" />
          </div>
          <span className="font-bold text-xl tracking-tight">IntervAI</span>
        </div>
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#journey" className="hover:text-black transition-colors">Journey</a>
          <a href="#analytics" className="hover:text-black transition-colors">Platform</a>
          <a href="#zen" className="hover:text-black transition-colors">Experience</a>
        </div>
        <Link
          to="/login"
          className="bg-black text-white px-6 py-2.5 rounded-full text-sm font-semibold hover:bg-slate-800 transition-colors"
        >
          Get Started
        </Link>
      </div>
    </motion.nav>
  );
}



// ─── Analytics Line path ────────────────────────────────────────────────────
function SparkLine() {
  return (
    <svg className="w-full h-24" viewBox="0 0 400 100">
      <defs>
        <linearGradient id="dash-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#06B6D4" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      <motion.path
        d="M0,80 Q50,20 100,50 T200,30 T300,70 T400,10"
        fill="none"
        stroke="url(#dash-grad)"
        strokeWidth="6"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        transition={{ duration: 2, ease: 'easeOut' }}
      />
    </svg>
  );
}

// ─── Main Landing Page ───────────────────────────────────────────────────────
export default function LandingPage() {
  const { user } = useAuth();
  const heroRef = useRef(null);

  // Subtle interactive parallax values
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => {
      setCoords({
        x: (e.clientX - window.innerWidth / 2) * 0.015,
        y: (e.clientY - window.innerHeight / 2) * 0.015,
      });
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div className="relative w-full min-h-screen bg-[#fcfcfc] overflow-x-hidden font-sans text-slate-900 selection:bg-blue-100 cursor-none">
      <CustomCursor />

      {/* Ambient background blur orbs */}
      <motion.div
        animate={{ scale: [1, 1.15, 1], y: [0, 20, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
        className="fixed w-[600px] h-[600px] bg-cyan-400/20 rounded-full blur-[140px] top-[-10%] left-[-10%] pointer-events-none -z-10"
      />
      <motion.div
        animate={{ scale: [1, 1.12, 1], y: [0, -30, 0] }}
        transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
        className="fixed w-[700px] h-[700px] bg-violet-400/15 rounded-full blur-[150px] bottom-[-15%] right-[-10%] pointer-events-none -z-10"
      />

      <GlassNav />

      <main className="relative z-10 pt-40 pb-24">
        
        {/* ─── Hero Section ─────────────────────────────────────────────────── */}
        <section ref={heroRef} className="max-w-[1400px] mx-auto px-6 mb-40" id="hero">
          <div className="rounded-[64px] bg-white/85 backdrop-blur-[50px] border border-white/60 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.08)] min-h-[90vh] grid grid-cols-12 gap-12 p-12 md:p-24 relative overflow-hidden">
            
            {/* Blurry animated overlay instead of network video */}
            <div className="absolute top-0 right-0 w-2/3 h-full z-0 opacity-30 pointer-events-none overflow-hidden [mask-image:linear-gradient(to_bottom,black_50%,transparent)]">
              <div className="w-[800px] h-[800px] rounded-full bg-gradient-to-tr from-violet-600/40 via-fuchsia-600/30 to-indigo-500/20 blur-[120px] absolute -top-[20%] -right-[10%] animate-[pulse_10s_infinite_alternate]" />
            </div>

            {/* Left Content */}
            <div className="col-span-12 lg:col-span-7 relative z-10 flex flex-col justify-center items-start text-left">
              <GreetingHeader userName={user?.name} variant="full" className="mb-8" />
              <div className="inline-flex items-center gap-3 px-5 py-2.5 bg-white/50 backdrop-blur-sm rounded-full text-[11px] font-black text-slate-800 uppercase tracking-[0.2em] mb-10 border border-black/5">
                <span className="w-2 h-2 bg-violet-600 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.6)] animate-pulse" />
                The Future of Coaching is here
              </div>

              <h1 className="text-7xl md:text-[110px] font-black tracking-[-0.05em] leading-[0.85] mb-12 bg-gradient-to-br from-[#111] to-[#444] bg-clip-text text-transparent">
                MASTER<br />
                <span className="font-normal lowercase tracking-tight italic font-serif text-slate-800" style={{ fontFamily: "'Instrument Serif', serif" }}>
                  the
                </span>{' '}
                INTERVIEW
              </h1>

              <p className="max-w-lg text-xl text-slate-600 font-medium mb-14 leading-relaxed text-balance">
                Ditch the script. Vocal.ai uses neural language models to build high-fidelity simulations that adapt to your unique professional background.
              </p>

              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to="/register"
                  className="px-14 py-6 bg-black text-white text-lg font-bold rounded-full shadow-[0_20px_40px_-10px_rgba(0,0,0,0.3)] hover:shadow-black/20 hover:-translate-y-1 transition-all duration-300"
                >
                  Start Now
                </Link>
                <Link
                  to="/login"
                  className="px-14 py-6 bg-white/50 border border-slate-200 text-lg font-bold rounded-full hover:bg-white hover:shadow-xl hover:-translate-y-1 transition-all duration-300"
                >
                  Explore Platform
                </Link>
              </div>
            </div>

            {/* Right Parallax Elements */}
            <div className="col-span-12 lg:col-span-5 relative z-10 flex flex-col justify-center items-center">
              <div className="relative w-full aspect-square max-w-md">
                {/* Float Card 1 */}
                <motion.div
                  style={{ x: coords.x * 20, y: coords.y * 20 }}
                  className="absolute top-0 right-0 w-64 h-64 bg-white rounded-[40px] shadow-2xl p-8 border border-slate-100 flex flex-col justify-between -rotate-6"
                >
                  <Activity className="text-violet-600 w-8 h-8" />
                  <div>
                    <div className="text-4xl font-black mb-1">94%</div>
                    <div className="text-sm font-bold text-slate-400 uppercase tracking-wider">Confidence Level</div>
                  </div>
                </motion.div>

                {/* Float Card 2 */}
                <motion.div
                  style={{ x: coords.x * -15, y: coords.y * -15 }}
                  className="absolute bottom-10 left-0 w-72 h-48 bg-white/80 backdrop-blur-xl rounded-[40px] shadow-2xl p-10 border border-white flex items-center gap-6 rotate-3"
                >
                  <div className="w-16 h-16 rounded-3xl bg-indigo-50 flex items-center justify-center text-indigo-600 font-bold text-xl shadow-inner">
                    S
                  </div>
                  <div>
                    <div className="font-bold text-lg">Senior Prep</div>
                    <div className="text-slate-500 text-sm italic">Next Session in 2h</div>
                  </div>
                </motion.div>
              </div>
            </div>

          </div>
        </section>

        {/* ─── Interview Journey Section ────────────────────────────────────────── */}
        <InterviewJourneySection />

        {/* ─── Analytics / Performance Section ─────────────────────────────────── */}
        <section className="py-32 bg-slate-50/50" id="analytics">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-center">
              
              {/* Copy */}
              <div className="space-y-10">
                <h2 className="text-5xl font-extrabold tracking-tight">Performance Analytics</h2>
                <p className="text-slate-550 text-lg leading-relaxed font-medium">
                  Our dashboard doesn't just show data; it visualizes your growth. High-fidelity feedback mapped across your career timeline.
                </p>
                <ul className="space-y-6">
                  {['Detailed Skill Breakdown', 'Sentiment & Tone Analysis'].map(item => (
                    <li key={item} className="flex items-center gap-4 group">
                      <div className="w-12 h-12 rounded-2xl bg-white shadow-sm flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Check className="text-cyan-600 w-5 h-5" />
                      </div>
                      <span className="text-lg font-bold text-slate-700">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Graphical cards */}
              <div className="relative">
                <div className="grid grid-cols-2 gap-6">
                  {/* Confidence Chart */}
                  <div className="col-span-2 bg-white p-10 rounded-[48px] shadow-2xl border border-white relative overflow-hidden">
                    <h4 className="text-2xl font-bold mb-2">Confidence Score</h4>
                    <div className="text-5xl font-black text-cyan-600 mb-8">84.2%</div>
                    <SparkLine />
                  </div>
                  {/* Growth card */}
                  <div className="bg-white p-8 rounded-[40px] shadow-xl border border-white">
                    <div className="w-12 h-12 bg-cyan-50 rounded-xl flex items-center justify-center mb-6 text-cyan-600">
                      <Activity size={20} />
                    </div>
                    <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Growth</div>
                    <div className="text-2xl font-bold">+12%</div>
                  </div>
                  {/* Zen card */}
                  <div className="bg-white p-8 rounded-[40px] shadow-xl border border-white">
                    <div className="w-12 h-12 bg-violet-50 rounded-xl flex items-center justify-center mb-6 text-violet-600">
                      <Mic size={20} />
                    </div>
                    <div className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-1">Zen Score</div>
                    <div className="text-2xl font-bold">Top 5%</div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* ─── Zen Experience Simulator ────────────────────────────────────────── */}
        <section className="py-32 bg-white" id="zen">
          <div className="max-w-4xl mx-auto px-6 text-center space-y-12">
            <h2 className="text-5xl font-extrabold tracking-tight">Zen Mode Experience</h2>
            
            {/* Visual sound orb box */}
            <div className="rounded-[64px] bg-white border border-slate-100 aspect-video flex flex-col items-center justify-center p-20 relative group overflow-hidden shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-br from-slate-50 to-white opacity-30 group-hover:opacity-50 transition-opacity" />
              
              {/* Concentric rings */}
              <div className="absolute inset-0 pointer-events-none border-[12px] border-cyan-400/0 rounded-[64px] transition-colors duration-1000 group-hover:border-cyan-400/10" />
              
              <div className="relative z-10 w-32 h-32 rounded-full border border-slate-200/50 flex items-center justify-center bg-white shadow-xl">
                {/* Ring wave lines */}
                <div className="absolute inset-[-16px] rounded-full border border-cyan-400/20 animate-ping" />
                <div className="absolute inset-[-36px] rounded-full border border-cyan-400/10 animate-[ping_5s_infinite]" />
                
                <div className="w-16 h-16 bg-black rounded-full flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform">
                  <Mic className="text-white w-6 h-6" />
                </div>
              </div>

              <div className="relative z-10 mt-12 text-xl font-medium text-slate-500 italic max-w-md">
                "Tell me about a time you had to handle a difficult stakeholder..."
              </div>
              <div className="relative z-10 mt-8 text-xs text-slate-400 font-bold uppercase tracking-widest">
                Listening to response pace
              </div>
            </div>
          </div>
        </section>

        {/* ─── Celebratory Score Outcome ────────────────────────────────────────── */}
        <section className="py-32 overflow-hidden bg-slate-50/30">
          <div className="max-w-7xl mx-auto px-6">
            <div className="rounded-[64px] bg-white p-16 md:p-24 border border-slate-100 shadow-[0_40px_120px_-30px_rgba(0,0,0,0.06)] relative overflow-hidden">
              
              {/* Back background decorative grid instead of network video */}
              <div className="absolute inset-0 opacity-[0.08] pointer-events-none">
                <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
              </div>

              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                <div className="space-y-8">
                  <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-50 text-green-600 rounded-full text-xs font-bold uppercase tracking-wider">
                    <Check size={14} /> Interview Complete
                  </div>
                  <h2 className="text-6xl font-black tracking-tighter leading-tight">Celebratory<br />Results.</h2>
                  <p className="text-slate-500 text-lg leading-relaxed">
                    You passed the benchmark! Our AI coach has synthesized your session into actionable insights ready for your next big interview.
                  </p>
                  <div className="flex gap-4">
                    <div className="p-6 bg-slate-50 rounded-[32px] flex-1">
                      <div className="text-slate-400 text-xs font-bold uppercase mb-2">Confidence</div>
                      <div className="text-2xl font-bold text-slate-800">Strong</div>
                    </div>
                    <div className="p-6 bg-slate-50 rounded-[32px] flex-1">
                      <div className="text-slate-400 text-xs font-bold uppercase mb-2">Clarity</div>
                      <div className="text-2xl font-bold text-slate-800">8.5/10</div>
                    </div>
                  </div>
                </div>

                <div className="relative flex justify-center">
                  <div className="aspect-square w-72 rounded-full bg-gradient-to-br from-cyan-500 to-violet-600 flex flex-col items-center justify-center text-white shadow-[0_32px_96px_-16px_rgba(139,92,246,0.4)] hover:scale-105 transition-transform duration-500">
                    <span className="text-xs font-bold uppercase tracking-widest mb-1 opacity-90">Overall Score</span>
                    <span className="text-8xl font-black leading-none">92</span>
                    <span className="text-sm font-semibold opacity-90 mt-2">Excellent!</span>
                  </div>
                  <div className="absolute top-0 right-4 bg-white p-4 rounded-3xl shadow-xl flex items-center gap-2.5 border border-slate-50">
                    <Star className="text-amber-400 fill-amber-400" size={16} />
                    <span className="font-bold text-sm">Top 2%</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </section>

      </main>

      {/* ─── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-12">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-black rounded-xl flex items-center justify-center">
              <Activity className="text-white w-5 h-5" />
            </div>
            <span className="font-bold text-2xl tracking-tight">IntervAI</span>
          </div>
          <div className="flex gap-12 text-slate-500 font-medium">
            <a href="#" className="hover:text-black transition-colors">Twitter</a>
            <a href="#" className="hover:text-black transition-colors">LinkedIn</a>
            <a href="#" className="hover:text-black transition-colors">Privacy</a>
          </div>
          <div className="text-slate-400 text-sm font-semibold">
            &copy; 2026 Vocal AI. Crafted for Excellence.
          </div>
        </div>
      </footer>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2, Monitor, Database, Network, LayoutGrid,
  Users, Boxes, Globe, ArrowRight, ArrowLeft,
  Play, CheckCircle, Mic, Zap, Target, Settings, Eye,
  Sparkles, Shield, ChevronLeft, ChevronRight
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import CustomCursor from '../components/CustomCursor';
import { createSession } from '../services/interviewService';
import { useToast } from '../hooks/useToast';
import { useAuth } from '../context/AuthContext';
import GreetingHeader from '../components/GreetingHeader';

const DOMAINS = [
  { id: 'dsa',           label: 'DSA',             sublabel: 'Data Structures', icon: Code2,      color: 'from-blue-500'   },
  { id: 'os',            label: 'OS',              sublabel: 'Operating Systems', icon: Monitor,    color: 'from-purple-500' },
  { id: 'dbms',          label: 'DBMS',            sublabel: 'Database & SQL',    icon: Database,   color: 'from-cyan-500'     },
  { id: 'system_design', label: 'System Design',   sublabel: 'Scalable Systems',  icon: LayoutGrid, color: 'from-orange-500'  },
  { id: 'hr',            label: 'Behavioral',      sublabel: 'HR Interviews',     icon: Users,      color: 'from-pink-500'     },
  { id: 'web',           label: 'Web Dev',         sublabel: 'Fullstack Tech',    icon: Globe,      color: 'from-emerald-500'  },
];

const DIFFICULTIES = [
  { id: 'easy',   label: 'Foundational',   desc: 'Intern / Associate', color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { id: 'medium', label: 'Professional', desc: 'SDE-1 / SDE-2', color: 'text-primary', bg: 'bg-indigo-50' },
  { id: 'hard',   label: 'Expert',   desc: 'Senior / Lead', color: 'text-red-500', bg: 'bg-red-50' },
];

export default function InterviewSetup() {
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({ domain: '', difficulty: 'medium', question_count: 8 });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const goNext = () => {
    if (step === 1 && !form.domain) { toast.warn('Please select a domain.'); return; }
    setStep(s => s + 1);
  };

  const handleStart = async () => {
    setLoading(true);
    const tid = toast.loading('Synchronizing AI Interviewer...');
    try {
      const data = await createSession(form);
      toast.dismiss(tid);
      toast.success('Neural Link Established.');
      navigate(`/interview/${data.session_id}`);
    } catch (err) {
      toast.dismiss(tid);
      toast.error('Sync failed. Please retry.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface font-sans">
      <CustomCursor />
      <Sidebar />
      
      <main className="flex-1 flex flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Background Depth */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-primary/5 blur-[120px] rounded-full -z-10" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-secondary/5 blur-[100px] rounded-full -z-10" />

        <div className="w-full max-w-4xl space-y-12 relative z-10">
          {/* Header */}
          <div className="text-center space-y-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-3 bg-white border border-border-subtle px-6 py-2 rounded-full shadow-premium-sm mb-6"
            >
              <Sparkles className="w-4 h-4 text-primary animate-pulse" />
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Configuration Wizard</span>
            </motion.div>
            <GreetingHeader userName={user?.name} variant="full" />
          </div>

          {/* Wizard Card */}
          <GlassPanel variant="spatial" className="bg-white border-slate-50 shadow-spatial p-12 overflow-hidden" hoverEffect={false}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">1. Choose Domain</h2>
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">Step 1 of 3</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                    {DOMAINS.map(d => (
                      <button 
                        key={d.id}
                        onClick={() => setForm({...form, domain: d.id})}
                        className={`p-8 rounded-3xl border-2 text-left transition-all duration-500 relative group
                          ${form.domain === d.id ? 'border-primary bg-primary/[0.03] shadow-premium-md' : 'border-slate-50 bg-slate-50/50 hover:border-slate-200'}
                        `}
                      >
                        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${d.color} to-slate-900 flex items-center justify-center mb-6 shadow-lg group-hover:scale-110 transition-transform`}>
                          <d.icon className="text-white w-7 h-7" />
                        </div>
                        <p className="font-black text-slate-900 tracking-tight text-xl">{d.label}</p>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">{d.sublabel}</p>
                        {form.domain === d.id && <div className="absolute top-6 right-6 w-3 h-3 bg-primary rounded-full shadow-glow-primary" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-12">
                   <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">2. Intelligence Level</h2>
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">Step 2 of 3</span>
                  </div>
                  
                  <div className="grid md:grid-cols-3 gap-8">
                    {DIFFICULTIES.map(d => (
                      <button 
                        key={d.id}
                        onClick={() => setForm({...form, difficulty: d.id})}
                        className={`p-8 rounded-3xl border-2 text-center transition-all duration-500
                          ${form.difficulty === d.id ? 'border-primary bg-primary/[0.03] shadow-premium-md' : 'border-slate-50 bg-white hover:border-slate-200 shadow-sm'}
                        `}
                      >
                        <p className={`text-2xl font-black mb-2 ${form.difficulty === d.id ? d.color : 'text-slate-900'}`}>{d.label}</p>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-relaxed">{d.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-6">
                    <p className="text-sm font-black text-slate-900 uppercase tracking-widest text-center">Session Depth (Questions)</p>
                    <div className="flex justify-center gap-6">
                      {[5, 10, 15].map(c => (
                        <button 
                          key={c}
                          onClick={() => setForm({...form, question_count: c})}
                          className={`w-20 h-20 rounded-2xl border-2 font-display font-black text-2xl transition-all duration-500
                            ${form.question_count === c ? 'border-primary bg-slate-900 text-white shadow-xl scale-110' : 'border-slate-50 bg-white text-slate-400 hover:border-slate-200 shadow-sm'}
                          `}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 3 && (
                <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-10">
                   <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">3. Neural Sync Review</h2>
                    <span className="text-[10px] font-black text-primary uppercase tracking-widest">Step 3 of 3</span>
                  </div>
                  
                  <div className="bg-slate-50 rounded-[40px] p-10 border border-slate-100 space-y-8 relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[80px] -z-10" />
                    
                    <div className="grid grid-cols-2 gap-12">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Target Domain</p>
                        <p className="text-3xl font-display font-black text-slate-900 tracking-tighter capitalize">{DOMAINS.find(d => d.id === form.domain)?.label}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-4">Depth & Intensity</p>
                        <p className="text-3xl font-display font-black text-slate-900 tracking-tighter capitalize">{form.difficulty} • {form.question_count} Qs</p>
                      </div>
                    </div>
                    
                    <div className="p-6 bg-white border border-slate-100 rounded-3xl flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                        <Shield className="text-primary w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Advanced AI Protocols</p>
                        <p className="text-xs font-medium text-slate-500 mt-1 leading-relaxed">Evaluation will be performed using GPT-4o for questions and Gemini for semantic scoring. Ensure your microphone is calibrated.</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Footer */}
            <div className="mt-12 pt-10 border-t border-slate-50 flex justify-between items-center">
              <button 
                onClick={() => setStep(s => s - 1)} 
                disabled={step === 1}
                className="flex items-center gap-3 text-sm font-bold text-slate-400 hover:text-slate-900 transition-colors disabled:opacity-0"
              >
                <ChevronLeft size={20} /> Back
              </button>
              
              <div className="flex gap-4">
                {step < 3 ? (
                  <button 
                    onClick={goNext}
                    data-testid="setup-next-button"
                    className="btn-primary py-4 px-12 text-lg rounded-2xl shadow-glow-primary group"
                  >
                    Next Protocol <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                ) : (
                  <button 
                    onClick={handleStart}
                    disabled={loading}
                    data-testid="initiate-session-button"
                    className="btn-primary py-4 px-12 text-lg rounded-2xl shadow-glow-primary group bg-slate-900"
                  >
                    {loading ? "Synchronizing..." : "Initiate Session"}
                    {!loading && <Play size={20} className="fill-white group-hover:scale-110 transition-transform" />}
                  </button>
                )}
              </div>
            </div>
          </GlassPanel>
        </div>
      </main>
    </div>
  );
}

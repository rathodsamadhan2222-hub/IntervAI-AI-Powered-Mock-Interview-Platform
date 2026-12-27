import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Code2, Monitor, Database, LayoutGrid, Users, Globe,
  Play, Shield, ChevronLeft, ChevronRight
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import { createSession } from '../services/interviewService';
import { useToast } from '../hooks/useToast';

const DOMAINS = [
  { id: 'dsa',           label: 'DSA',             sublabel: 'Data Structures', icon: Code2,      color: 'slate'   },
  { id: 'os',            label: 'OS',              sublabel: 'Operating Systems', icon: Monitor,    color: 'slate' },
  { id: 'dbms',          label: 'DBMS',            sublabel: 'Database & SQL',    icon: Database,   color: 'slate'     },
  { id: 'system_design', label: 'System Design',   sublabel: 'Scalable Systems',  icon: LayoutGrid, color: 'slate'  },
  { id: 'hr',            label: 'Behavioral',      sublabel: 'HR Interviews',     icon: Users,      color: 'slate'     },
  { id: 'web',           label: 'Web Dev',         sublabel: 'Fullstack Tech',    icon: Globe,      color: 'slate'  },
];

const DIFFICULTIES = [
  { id: 'easy',   label: 'Foundational',   desc: 'Intern / Associate', color: 'text-emerald-500', bg: 'bg-emerald-50' },
  { id: 'medium', label: 'Professional', desc: 'SDE-1 / SDE-2', color: 'text-primary', bg: 'bg-indigo-50' },
  { id: 'hard',   label: 'Expert',   desc: 'Senior / Lead', color: 'text-red-500', bg: 'bg-red-50' },
];

export default function InterviewSetup() {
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
    const tid = toast.loading('Starting interview...');
    try {
      const data = await createSession(form);
      toast.dismiss(tid);
      toast.success('Interview session created.');
      navigate(`/interview/${data.session_id}`);
    } catch {
      toast.dismiss(tid);
      toast.error('Could not start the interview. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-surface font-sans">
      <Sidebar />
      
      <main className="flex-1 flex flex-col items-center justify-center bg-slate-50 p-6 sm:p-10 relative">

        <div className="w-full max-w-5xl space-y-8 relative z-10">
          {/* Header */}
          <div className="space-y-2">
            <p className="font-mono text-xs text-slate-500">Interview setup</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Set up a mock interview</h1>
            <p className="text-sm text-slate-600">Choose a subject, set the difficulty, and review the session details.</p>
          </div>

          {/* Wizard Card */}
          <GlassPanel variant="flat" className="bg-white border-slate-200 p-6 sm:p-8 overflow-hidden" hoverEffect={false}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">1. Choose a subject</h2>
                    <span className="text-xs font-medium text-primary">Step 1 of 3</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                    {DOMAINS.map(d => (
                      <button 
                        key={d.id}
                        onClick={() => setForm({...form, domain: d.id})}
                        className={`relative rounded-xl border p-5 text-left transition-colors group
                          ${form.domain === d.id ? 'border-primary bg-primary/[0.03] shadow-premium-md' : 'border-slate-50 bg-slate-50/50 hover:border-slate-200'}
                        `}
                      >
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                          <d.icon className="text-primary w-6 h-6" />
                        </div>
                        <p className="text-base font-semibold text-slate-900">{d.label}</p>
                        <p className="text-sm font-medium text-slate-500 mt-1">{d.sublabel}</p>
                        {form.domain === d.id && <div className="absolute top-6 right-6 w-3 h-3 bg-primary rounded-full shadow-sm" />}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                   <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">2. Choose difficulty</h2>
                    <span className="text-xs font-medium text-primary">Step 2 of 3</span>
                  </div>
                  
                  <div className="grid gap-4 md:grid-cols-3">
                    {DIFFICULTIES.map(d => (
                      <button 
                        key={d.id}
                        onClick={() => setForm({...form, difficulty: d.id})}
                        className={`rounded-xl border p-5 text-left transition-colors
                          ${form.difficulty === d.id ? 'border-primary bg-primary/[0.03] shadow-premium-md' : 'border-slate-50 bg-white hover:border-slate-200 shadow-sm'}
                        `}
                      >
                        <p className={`mb-2 text-lg font-semibold ${form.difficulty === d.id ? 'text-primary' : 'text-slate-900'}`}>{d.label}</p>
                        <p className="text-sm font-medium text-slate-500 leading-relaxed">{d.desc}</p>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-6">
                    <p className="text-sm font-semibold text-slate-900 text-center">Number of questions</p>
                    <div className="flex flex-wrap gap-3">
                      {[5, 10, 15].map(c => (
                        <button 
                          key={c}
                          onClick={() => setForm({...form, question_count: c})}
                          className={`h-14 min-w-14 rounded-lg border px-4 text-lg font-semibold transition-colors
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
                <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                   <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">3. Review your settings</h2>
                    <span className="text-xs font-medium text-primary">Step 3 of 3</span>
                  </div>
                  
                  <div className="space-y-6 rounded-xl border border-slate-200 bg-slate-50 p-6">
                    
                    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                      <div>
                        <p className="mb-2 text-xs text-slate-500">Target Domain</p>
                        <p className="text-2xl font-semibold text-slate-900 tracking-tight capitalize">{DOMAINS.find(d => d.id === form.domain)?.label}</p>
                      </div>
                      <div>
                        <p className="mb-2 text-xs text-slate-500">Depth & Intensity</p>
                        <p className="text-2xl font-semibold text-slate-900 tracking-tight capitalize">{form.difficulty} • {form.question_count} Qs</p>
                      </div>
                    </div>
                    
                    <div className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100">
                        <Shield className="text-primary w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">Interview evaluation</p>
                        <p className="text-xs font-medium text-slate-500 mt-1 leading-relaxed">Your spoken answers will be reviewed after the session. Check your microphone before starting.</p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Navigation Footer */}
            <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-6">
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
                    className="btn-primary rounded-lg px-6 py-3 text-sm group"
                  >
                    Next <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                ) : (
                  <button 
                    onClick={handleStart}
                    disabled={loading}
                    data-testid="initiate-session-button"
                    className="btn-primary rounded-lg px-6 py-3 text-sm group"
                  >
                    {loading ? "Starting..." : "Start interview"}
                    {!loading && <Play size={20} className="fill-white transition-colors" />}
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

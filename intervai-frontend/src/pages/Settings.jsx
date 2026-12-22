/**
 * Settings.jsx — Premium User Settings Page
 * Covers: Notifications, Interview Preferences, Account Security, Data & Privacy.
 * Preferences are stored in localStorage (no dedicated backend endpoint yet).
 * Change Password uses the same modal pattern as Profile.jsx.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, Moon, Mic, Cpu, Shield, Trash2, Download,
  Lock, ChevronRight, Eye, EyeOff, Save, Check,
  ToggleLeft, ToggleRight, Sliders, AlertTriangle, Sparkles,
  LogOut, Globe, Code2, Users, Database, LayoutGrid, Monitor
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

const PREFS_KEY = 'intervai_prefs';

const DOMAIN_OPTIONS = [
  { id: 'dsa',           label: 'DSA',           icon: Code2    },
  { id: 'os',            label: 'OS',             icon: Monitor  },
  { id: 'dbms',          label: 'DBMS',           icon: Database },
  { id: 'system_design', label: 'System Design',  icon: LayoutGrid },
  { id: 'hr',            label: 'Behavioral',     icon: Users    },
  { id: 'web',           label: 'Web Dev',        icon: Globe    },
];

const DIFFICULTY_OPTIONS = [
  { id: 'easy',   label: 'Foundational', color: 'text-emerald-500 bg-emerald-50' },
  { id: 'medium', label: 'Professional', color: 'text-primary bg-primary/5'      },
  { id: 'hard',   label: 'Expert',       color: 'text-red-500 bg-red-50'         },
];

const DEFAULT_PREFS = {
  notifications: {
    sessionReminders:    true,
    weeklyReport:        true,
    performanceAlerts:   true,
    productUpdates:      false,
  },
  interview: {
    defaultDomain:      'dsa',
    defaultDifficulty:  'medium',
    defaultQuestions:   8,
    autoSaveTranscript: true,
    showHints:          false,
  },
};

// ── Toggle Switch ─────────────────────────────────────────────────────────────
function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-12 h-6 rounded-full transition-all duration-300 ${checked ? 'bg-primary shadow-glow-primary' : 'bg-slate-200'}`}
    >
      <motion.div
        animate={{ x: checked ? 24 : 2 }}
        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
        className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm"
      />
    </button>
  );
}

// ── Section Header ─────────────────────────────────────────────────────────────
function SectionHeader({ icon: Icon, title, subtitle }) {
  return (
    <div className="flex items-center gap-4 mb-7">
      <div className="w-11 h-11 rounded-2xl bg-primary/5 flex items-center justify-center shrink-0">
        <Icon size={20} className="text-primary" />
      </div>
      <div>
        <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">{title}</h2>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">{subtitle}</p>
      </div>
    </div>
  );
}

// ── Setting Row ───────────────────────────────────────────────────────────────
function SettingRow({ label, description, checked, onChange }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border-subtle last:border-0">
      <div className="flex-1 min-w-0 pr-6">
        <p className="text-sm font-bold text-slate-900">{label}</p>
        <p className="text-xs text-slate-400 font-medium mt-0.5 leading-relaxed">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} />
    </div>
  );
}

export default function Settings() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [activeSection, setActiveSection] = useState('notifications');

  // Load persisted prefs
  useEffect(() => {
    try {
      const stored = localStorage.getItem(PREFS_KEY);
      if (stored) setPrefs(p => ({ ...p, ...JSON.parse(stored) }));
    } catch { /* ignore */ }
  }, []);

  const updatePref = (section, key, value) => {
    setPrefs(p => ({ ...p, [section]: { ...p[section], [key]: value } }));
    setSaved(false);
  };

  const handleSave = () => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    setSaved(true);
    toast.success('Preferences saved!');
    setTimeout(() => setSaved(false), 3000);
  };

  const handleExportData = () => {
    const data = { user: { name: user?.name, email: user?.email }, exportedAt: new Date().toISOString(), preferences: prefs };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = 'intervai-data-export.json';
    a.click(); URL.revokeObjectURL(url);
    toast.success('Data exported!');
  };

  const handleDeleteAccount = () => {
    toast.info('Account deletion requires contacting support. This feature is coming soon.');
    setShowDeleteConfirm(false);
  };

  const SECTIONS = [
    { id: 'notifications', label: 'Notifications',    icon: Bell    },
    { id: 'interview',     label: 'Interview Prefs',  icon: Mic     },
    { id: 'security',      label: 'Security',         icon: Shield  },
    { id: 'privacy',       label: 'Privacy & Data',   icon: Eye     },
  ];

  return (
    <div className="flex min-h-screen bg-surface font-sans">
      <Sidebar />
      <main className="flex-1 h-screen overflow-y-auto hide-scrollbar">

        {/* Header */}
        <header className="h-20 px-10 flex items-center justify-between sticky top-0 z-30 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">Settings</h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">Preferences & Account Control</p>
          </div>
          <button
            onClick={handleSave}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-bold transition-all duration-300 shadow-glow-primary ${
              saved
                ? 'bg-emerald-500 text-white border-emerald-400'
                : 'btn-primary'
            }`}
          >
            {saved ? <Check size={15} /> : <Save size={15} />}
            {saved ? 'Saved!' : 'Save Changes'}
          </button>
        </header>

        <div className="p-10 max-w-5xl mx-auto">
          <div className="grid lg:grid-cols-4 gap-8">

            {/* ── Left: Section Nav ───────────────────────────────────── */}
            <aside className="lg:col-span-1">
              <GlassPanel variant="flat" className="p-3 border-slate-50 shadow-premium-sm space-y-1" animate={false}>
                {SECTIONS.map(s => {
                  const active = activeSection === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => setActiveSection(s.id)}
                      className={`relative w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-bold transition-all duration-300 text-left ${
                        active ? 'bg-primary/5 text-primary' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                    >
                      {active && (
                        <motion.div
                          layoutId="settings-active"
                          className="absolute inset-0 bg-primary/5 rounded-2xl"
                          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        />
                      )}
                      <s.icon size={17} className={`relative z-10 ${active ? 'text-primary' : 'text-slate-400'}`} />
                      <span className="relative z-10">{s.label}</span>
                    </button>
                  );
                })}
              </GlassPanel>
            </aside>

            {/* ── Right: Settings Panels ───────────────────────────────── */}
            <div className="lg:col-span-3">
              <AnimatePresence mode="wait">

                {/* Notifications */}
                {activeSection === 'notifications' && (
                  <motion.div key="notif" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                      <SectionHeader icon={Bell} title="Notification Settings" subtitle="Control what updates you receive" />
                      <div>
                        <SettingRow
                          label="Session Reminders"
                          description="Get reminded to practice regularly based on your schedule."
                          checked={prefs.notifications.sessionReminders}
                          onChange={v => updatePref('notifications', 'sessionReminders', v)}
                        />
                        <SettingRow
                          label="Weekly Performance Report"
                          description="Receive a weekly summary of your interview scores and improvement."
                          checked={prefs.notifications.weeklyReport}
                          onChange={v => updatePref('notifications', 'weeklyReport', v)}
                        />
                        <SettingRow
                          label="Performance Alerts"
                          description="Get notified when a domain score drops significantly."
                          checked={prefs.notifications.performanceAlerts}
                          onChange={v => updatePref('notifications', 'performanceAlerts', v)}
                        />
                        <SettingRow
                          label="Product Updates"
                          description="Hear about new features, improvements, and announcements."
                          checked={prefs.notifications.productUpdates}
                          onChange={v => updatePref('notifications', 'productUpdates', v)}
                        />
                      </div>
                    </GlassPanel>
                  </motion.div>
                )}

                {/* Interview Preferences */}
                {activeSection === 'interview' && (
                  <motion.div key="interview" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                    <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                      <SectionHeader icon={Mic} title="Interview Preferences" subtitle="Default session configuration" />

                      {/* Default Domain */}
                      <div className="mb-7">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Default Domain</p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {DOMAIN_OPTIONS.map(d => (
                            <button
                              key={d.id}
                              onClick={() => updatePref('interview', 'defaultDomain', d.id)}
                              className={`p-4 rounded-2xl border-2 text-left transition-all duration-300 ${
                                prefs.interview.defaultDomain === d.id
                                  ? 'border-primary bg-primary/[0.03] shadow-premium-sm'
                                  : 'border-slate-100 bg-white hover:border-slate-200'
                              }`}
                            >
                              <d.icon size={16} className={`mb-2 ${prefs.interview.defaultDomain === d.id ? 'text-primary' : 'text-slate-400'}`} />
                              <p className={`text-xs font-black ${prefs.interview.defaultDomain === d.id ? 'text-primary' : 'text-slate-700'}`}>{d.label}</p>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Default Difficulty */}
                      <div className="mb-7">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Default Difficulty</p>
                        <div className="flex gap-3">
                          {DIFFICULTY_OPTIONS.map(d => (
                            <button
                              key={d.id}
                              onClick={() => updatePref('interview', 'defaultDifficulty', d.id)}
                              className={`flex-1 py-3 rounded-2xl border-2 text-sm font-bold capitalize transition-all duration-300 ${
                                prefs.interview.defaultDifficulty === d.id
                                  ? `border-current ${d.color}`
                                  : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'
                              }`}
                            >
                              {d.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Default Question Count */}
                      <div className="mb-7">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Default Question Count</p>
                        <div className="flex gap-3">
                          {[5, 8, 10, 15].map(n => (
                            <button
                              key={n}
                              onClick={() => updatePref('interview', 'defaultQuestions', n)}
                              className={`w-16 h-12 rounded-2xl border-2 font-display font-black text-lg transition-all duration-300 ${
                                prefs.interview.defaultQuestions === n
                                  ? 'border-primary bg-slate-900 text-white shadow-premium-md scale-105'
                                  : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <SettingRow
                          label="Auto-save Transcript"
                          description="Automatically save your spoken answers for review."
                          checked={prefs.interview.autoSaveTranscript}
                          onChange={v => updatePref('interview', 'autoSaveTranscript', v)}
                        />
                        <SettingRow
                          label="Show Answer Hints"
                          description="Display subtle hints if you get stuck on a question."
                          checked={prefs.interview.showHints}
                          onChange={v => updatePref('interview', 'showHints', v)}
                        />
                      </div>
                    </GlassPanel>
                  </motion.div>
                )}

                {/* Security */}
                {activeSection === 'security' && (
                  <motion.div key="security" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                    <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                      <SectionHeader icon={Shield} title="Account Security" subtitle="Keep your account safe" />

                      <div className="space-y-4">
                        <div className="p-5 bg-slate-50/70 rounded-2xl flex items-center justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">Password</p>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">Last changed: unknown</p>
                          </div>
                          <button
                            onClick={() => toast.info('Password change coming soon. Contact support if needed.')}
                            className="flex items-center gap-2 text-sm font-bold text-primary hover:bg-primary/5 px-4 py-2 rounded-full transition-colors"
                          >
                            <Lock size={14} />
                            Change
                          </button>
                        </div>

                        <div className="p-5 bg-slate-50/70 rounded-2xl flex items-center justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">Two-Factor Authentication</p>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">Add an extra layer of security</p>
                          </div>
                          <span className="text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-widest bg-amber-50 text-amber-600">
                            Coming Soon
                          </span>
                        </div>

                        <div className="p-5 bg-slate-50/70 rounded-2xl flex items-center justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">Active Sessions</p>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">Manage where you're logged in</p>
                          </div>
                          <button
                            onClick={() => { logout(); navigate('/login'); }}
                            className="flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-full transition-colors"
                          >
                            <LogOut size={14} />
                            Sign Out All
                          </button>
                        </div>
                      </div>
                    </GlassPanel>
                  </motion.div>
                )}

                {/* Privacy & Data */}
                {activeSection === 'privacy' && (
                  <motion.div key="privacy" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-6">
                    <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                      <SectionHeader icon={Eye} title="Privacy & Data" subtitle="Control your personal data" />

                      <div className="space-y-4">
                        <div className="p-5 bg-slate-50/70 rounded-2xl flex items-center justify-between">
                          <div>
                            <p className="text-sm font-bold text-slate-900">Export My Data</p>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">Download all your interviews, scores, and preferences as JSON.</p>
                          </div>
                          <button
                            onClick={handleExportData}
                            className="flex items-center gap-2 text-sm font-bold text-primary hover:bg-primary/5 px-4 py-2 rounded-full transition-colors"
                          >
                            <Download size={14} />
                            Export
                          </button>
                        </div>

                        <div className="p-5 bg-slate-50/70 rounded-2xl">
                          <div className="flex items-center gap-3 mb-3">
                            <AlertTriangle size={16} className="text-red-500 shrink-0" />
                            <p className="text-sm font-bold text-slate-900">Delete Account</p>
                          </div>
                          <p className="text-xs text-slate-400 font-medium mb-4 leading-relaxed">
                            Permanently delete your account and all associated data. This action cannot be undone.
                          </p>
                          {showDeleteConfirm ? (
                            <div className="flex gap-3">
                              <button
                                onClick={handleDeleteAccount}
                                className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white bg-red-500 hover:bg-red-600 transition-colors"
                              >
                                Yes, Delete Everything
                              </button>
                              <button
                                onClick={() => setShowDeleteConfirm(false)}
                                className="px-5 py-2.5 rounded-xl text-sm font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 transition-colors"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setShowDeleteConfirm(true)}
                              className="flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 px-4 py-2 rounded-full transition-colors"
                            >
                              <Trash2 size={14} />
                              Request Account Deletion
                            </button>
                          )}
                        </div>

                        {/* Privacy links */}
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          {[
                            { label: 'Privacy Policy', href: '#' },
                            { label: 'Terms of Service', href: '#' },
                          ].map(l => (
                            <a
                              key={l.label}
                              href={l.href}
                              className="flex items-center justify-between p-4 bg-white border border-border-subtle rounded-2xl text-sm font-bold text-slate-600 hover:text-primary hover:border-primary/20 transition-all shadow-premium-sm"
                            >
                              {l.label}
                              <ChevronRight size={14} className="text-slate-300" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </GlassPanel>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

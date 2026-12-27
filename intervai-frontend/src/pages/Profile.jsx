/**
 * Profile.jsx — Premium User Profile Page
 * Preserves all data-fetching and update logic.
 * Visual layer upgraded to match the premium design system.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User, Mail, Lock, Bell, LogOut, Edit3, Save, X,
  Shield, TrendingUp, Award, Activity, CheckCircle2,
  Eye, EyeOff, ChevronRight, Calendar, Target
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import { useAuth } from '../context/authContext';
import { getProfile, updateProfile, getProgress, formatProgress } from '../services/userService';
import { useToast } from '../hooks/useToast';
import GreetingHeader from '../components/GreetingHeader';

function PasswordField({ label, field, form, show, onChange, onToggle }) {
  return (
    <div className="space-y-2">
      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</label>
      <div className="relative">
        <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type={show[field] ? 'text' : 'password'}
          value={form[field]}
          onChange={(event) => onChange(field, event.target.value)}
          className="w-full pl-10 pr-10 py-3.5 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 shadow-sm"
        />
        <button type="button" onClick={() => onToggle(field)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
          {show[field] ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
    </div>
  );
}

// ── Change Password Modal ────────────────────────────────────────────────────
function ChangePasswordModal({ onClose }) {
  const toast = useToast();
  const [form, setForm] = useState({ current: '', newPass: '', confirm: '' });
  const [show, setShow] = useState({ current: false, newPass: false, confirm: false });
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (!form.current || !form.newPass || !form.confirm) {
      toast.warn('All fields are required.');
      return;
    }
    if (form.newPass.length < 8) {
      toast.warn('New password must be at least 8 characters.');
      return;
    }
    if (form.newPass !== form.confirm) {
      toast.warn('Passwords do not match.');
      return;
    }
    setSaving(true);
    // Password change is not yet implemented in backend — inform user
    await new Promise(r => setTimeout(r, 800));
    toast.info('Password change coming soon. Contact support if needed.');
    setSaving(false);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/30 backdrop-blur-sm"
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="bg-white rounded-[32px] p-10 w-full max-w-md shadow-premium-lg border border-slate-50 mx-4"
      >
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-display font-bold text-slate-900 tracking-tight">Change Password</h2>
            <p className="text-sm text-slate-400 font-medium mt-1">Keep your account secure</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-5">
          <PasswordField label="Current Password" field="current" form={form} show={show}
            onChange={(field, value) => setForm((previous) => ({ ...previous, [field]: value }))}
            onToggle={(field) => setShow((previous) => ({ ...previous, [field]: !previous[field] }))} />
          <PasswordField label="New Password" field="newPass" form={form} show={show}
            onChange={(field, value) => setForm((previous) => ({ ...previous, [field]: value }))}
            onToggle={(field) => setShow((previous) => ({ ...previous, [field]: !previous[field] }))} />
          <PasswordField label="Confirm New Password" field="confirm" form={form} show={show}
            onChange={(field, value) => setForm((previous) => ({ ...previous, [field]: value }))}
            onToggle={(field) => setShow((previous) => ({ ...previous, [field]: !previous[field] }))} />
        </div>
        <div className="flex gap-3 mt-8">
          <button
            onClick={handleSave}
            disabled={saving}
            className="btn-primary flex-1 py-3.5 rounded-2xl text-sm shadow-glow-primary"
          >
            {saving ? 'Updating...' : 'Update Password'}
          </button>
          <button onClick={onClose} className="btn-glass px-6 py-3.5 rounded-2xl text-sm border-slate-200">
            Cancel
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Profile Page ────────────────────────────────────────────────────────
export default function Profile() {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: '', email: '' });
  const [saving, setSaving] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);

  useEffect(() => {
    Promise.all([getProfile(), getProgress()])
      .then(([profileData, progressData]) => {
        setProfile(profileData);
        setProgress(progressData);
        setForm({ name: profileData.name, email: profileData.email });
      })
      .catch((err) => {
        if (user) setForm({ name: user.name || '', email: user.email || '' });
        toast.error(err.message || 'Failed to load profile data.');
      })
      .finally(() => setLoading(false));
  }, [user, toast]);

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) {
      toast.warn('Name and email are required.');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateProfile(form);
      setProfile(updated);
      updateUser({ name: updated.name, email: updated.email });
      setEditing(false);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const displayName  = profile?.name  || user?.name  || 'User';
  const displayEmail = profile?.email || user?.email || '';
  const fmt          = formatProgress(progress);
  const domainProgress = progress?.domains || [];

  // ── Loading skeleton ───────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen bg-surface font-sans">
        <Sidebar />
        <main className="flex-1 h-screen overflow-y-auto hide-scrollbar">
          <header className="h-20 px-10 flex items-center sticky top-0 z-30 bg-surface/80 backdrop-blur-md border-b border-border-subtle">
            <div className="h-7 w-44 bg-slate-100 rounded-xl animate-pulse" />
          </header>
          <div className="p-10 max-w-5xl mx-auto space-y-8">
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="space-y-4">
                <div className="h-72 bg-slate-100 rounded-[32px] animate-pulse" />
                <div className="h-40 bg-slate-100 rounded-[32px] animate-pulse" />
              </div>
              <div className="lg:col-span-2 space-y-4">
                <div className="h-56 bg-slate-100 rounded-[32px] animate-pulse" />
                <div className="h-56 bg-slate-100 rounded-[32px] animate-pulse" />
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <>
      <AnimatePresence>
        {showPasswordModal && <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />}
      </AnimatePresence>

      <div className="flex min-h-screen bg-surface font-sans">
        <Sidebar />
        <main className="flex-1 h-screen overflow-y-auto hide-scrollbar">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 sm:px-8">
            <GreetingHeader userName={user?.name} variant="compact" />
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-bold text-red-500 hover:bg-red-50 transition-colors border border-red-100"
            >
              <LogOut size={16} />
              Sign Out
            </button>
          </header>

          <div className="p-10 max-w-5xl mx-auto space-y-8">
            <div className="grid lg:grid-cols-3 gap-8">

              {/* ── Left Column: Avatar + Quick Stats + Actions ──────────── */}
              <div className="space-y-6">
                {/* Avatar Card */}
                <GlassPanel variant="flat" className="p-8 text-center border-slate-50 shadow-premium-sm" animate={true}>
                  <div className="relative inline-block mb-5">
                    <div className="w-24 h-24 rounded-3xl bg-gradient-premium flex items-center justify-center text-white text-4xl font-black shadow-glow-primary">
                      {displayName[0]?.toUpperCase()}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-400 border-2 border-white flex items-center justify-center">
                      <CheckCircle2 size={14} className="text-white" />
                    </div>
                  </div>
                  <h2 className="text-xl font-display font-bold text-slate-900 tracking-tight">{displayName}</h2>
                  <p className="text-sm text-slate-400 font-medium mt-1 mb-4">{displayEmail}</p>
                  <span className={`text-[10px] px-4 py-1.5 rounded-full font-black uppercase tracking-[0.2em] ${
                    user?.role === 'admin'
                      ? 'bg-accent/10 text-accent'
                      : 'bg-primary/10 text-primary'
                  }`}>
                    {user?.role === 'admin' ? 'Administrator' : 'Candidate'}
                  </span>

                  {/* Stats mini-grid */}
                  <div className="grid grid-cols-3 gap-2 mt-7 pt-6 border-t border-border-subtle">
                    {[
                      { label: 'Sessions', value: fmt.totalSessions },
                      { label: 'Avg Score', value: fmt.avgScore },
                      { label: 'Streak', value: fmt.streak },
                    ].map(s => (
                      <div key={s.label} className="text-center">
                        <p className="text-lg font-black text-slate-900 tracking-tight">{s.value}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{s.label}</p>
                      </div>
                    ))}
                  </div>
                </GlassPanel>

                {/* Quick Actions */}
                <GlassPanel variant="flat" className="p-4 border-slate-50 shadow-premium-sm space-y-1">
                  {[
                    { icon: Edit3,    label: 'Edit Profile',          action: () => setEditing(true),             color: 'text-slate-600' },
                    { icon: Lock,     label: 'Change Password',       action: () => setShowPasswordModal(true),   color: 'text-slate-600' },
                    { icon: Bell,     label: 'Notification Settings', action: () => navigate('/settings'),        color: 'text-slate-600' },
                    { icon: Shield,   label: 'Privacy & Security',    action: () => navigate('/settings'),        color: 'text-slate-600' },
                    { icon: LogOut,   label: 'Sign Out',              action: handleLogout,                       color: 'text-red-500'   },
                  ].map(({ icon: Icon, label, action, color }) => (
                    <button
                      key={label}
                      onClick={action}
                      className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold hover:bg-slate-50 transition-colors ${color}`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="flex-1 text-left">{label}</span>
                      <ChevronRight size={14} className="text-slate-300" />
                    </button>
                  ))}
                </GlassPanel>
              </div>

              {/* ── Right Column: Edit Form + Domain Progress ─────────────── */}
              <div className="lg:col-span-2 space-y-6">
                {/* Account Details */}
                <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                  <div className="flex items-center justify-between mb-7">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">Account Details</h2>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">Personal Information</p>
                    </div>
                    {!editing && (
                      <button
                        onClick={() => setEditing(true)}
                        className="flex items-center gap-2 text-sm font-bold text-primary hover:bg-primary/5 px-4 py-2 rounded-full transition-colors"
                      >
                        <Edit3 size={14} /> Edit
                      </button>
                    )}
                  </div>

                  <div className="space-y-5">
                    {/* Full Name */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">
                        Full Name
                      </label>
                      {editing ? (
                        <div className="relative">
                          <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            value={form.name}
                            onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                            className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 shadow-sm"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50/80 rounded-2xl">
                          <User size={16} className="text-slate-400" />
                          <p className="text-sm font-semibold text-slate-700">{displayName}</p>
                        </div>
                      )}
                    </div>

                    {/* Email */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">
                        Email Address
                      </label>
                      {editing ? (
                        <div className="relative">
                          <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                          <input
                            type="email"
                            value={form.email}
                            onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                            className="w-full pl-10 pr-4 py-3.5 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-primary/5 focus:border-primary/30 shadow-sm"
                          />
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50/80 rounded-2xl">
                          <Mail size={16} className="text-slate-400" />
                          <p className="text-sm font-semibold text-slate-700">{displayEmail}</p>
                        </div>
                      )}
                    </div>

                    {/* Member since */}
                    <div>
                      <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">
                        Member Since
                      </label>
                      <div className="flex items-center gap-3 px-4 py-3.5 bg-slate-50/80 rounded-2xl">
                        <Calendar size={16} className="text-slate-400" />
                        <p className="text-sm font-semibold text-slate-700">
                          {profile?.created_at
                            ? new Date(profile.created_at).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
                            : '—'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Edit action buttons */}
                  {editing && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex gap-3 mt-7 pt-6 border-t border-border-subtle"
                    >
                      <button
                        onClick={handleSave}
                        disabled={saving}
                        className="btn-primary py-3 px-7 rounded-2xl text-sm shadow-glow-primary flex items-center gap-2 disabled:opacity-60"
                      >
                        {saving ? (
                          <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}>
                            <Activity size={14} />
                          </motion.div>
                        ) : <Save size={14} />}
                        {saving ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        onClick={() => setEditing(false)}
                        className="btn-glass py-3 px-7 rounded-2xl text-sm border-slate-200"
                      >
                        Cancel
                      </button>
                    </motion.div>
                  )}
                </GlassPanel>

                {/* Domain Progress */}
                <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                  <div className="flex items-center justify-between mb-7">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">Domain Progress</h2>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">Performance by Category</p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-primary/5 flex items-center justify-center">
                      <TrendingUp size={16} className="text-primary" />
                    </div>
                  </div>

                  {domainProgress.length === 0 ? (
                    <div className="flex flex-col items-center gap-4 py-10 text-center">
                      <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center">
                        <Target size={28} className="text-slate-300" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-500">No domain data yet</p>
                        <p className="text-sm text-slate-400 font-medium mt-1">Complete sessions to track your domain progress.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {domainProgress.map((d, i) => {
                        const avgOverall = d.avg_overall != null && Number.isFinite(Number(d.avg_overall))
                          ? Math.max(0, Math.min(10, Number(d.avg_overall)))
                          : null;
                        const pct = avgOverall == null ? 0 : (avgOverall / 10) * 100;
                        return (
                          <motion.div
                            key={d.domain}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.08 }}
                          >
                            <div className="flex justify-between items-center mb-2">
                              <span className="text-sm font-bold text-slate-900 capitalize tracking-tight">{d.domain}</span>
                              <div className="flex items-center gap-3">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                                  {d.sessions_count} session{d.sessions_count !== 1 ? 's' : ''}
                                </span>
                                <span className="text-sm font-black text-primary">
                                  {avgOverall == null ? '—' : avgOverall.toFixed(1)}<span className="text-xs text-slate-400 font-bold">/10</span>
                                </span>
                              </div>
                            </div>
                            <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                              <motion.div
                                className="h-full bg-gradient-premium rounded-full"
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.8, delay: 0.2 + i * 0.08, ease: [0.16, 1, 0.3, 1] }}
                              />
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </GlassPanel>

                {/* Best Domain highlight */}
                {fmt.bestDomain !== '—' && (
                  <GlassPanel variant="accent" className="p-6 border-primary/10 shadow-glow-primary">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-premium flex items-center justify-center shadow-glow-primary">
                        <Award className="text-white w-7 h-7" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Top Domain</p>
                        <p className="text-2xl font-display font-bold text-slate-900 tracking-tight mt-0.5">{fmt.bestDomain}</p>
                        <p className="text-sm text-slate-500 font-medium">Your strongest interview category</p>
                      </div>
                    </div>
                  </GlassPanel>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}

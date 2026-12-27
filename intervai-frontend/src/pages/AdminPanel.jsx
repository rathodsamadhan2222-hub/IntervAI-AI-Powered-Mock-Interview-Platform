/**
 * AdminPanel.jsx — Premium Admin Dashboard
 * Preserves all data-fetching logic from adminService.
 * Visual layer upgraded to match the premium design system.
 */
import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShieldCheck, Users, Activity, BarChart2, Database,
  Cpu, Wifi, Server, RefreshCw
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import { getAdminPanelData, buildAdminStatCards, buildDomainDistribution, isServiceOnline } from '../services/adminService';
import { useToast } from '../hooks/useToast';

// ── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ ok }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold ${ok ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-500'}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-emerald-500' : 'bg-red-500'} `} />
      {ok ? 'Online' : 'Offline'}
    </div>
  );
}

// ── Service icon map ──────────────────────────────────────────────────────────
const serviceIcons = {
  api:      Server,
  database: Database,
  openai:   Cpu,
  whisper:  Wifi,
};

export default function AdminPanel() {
  const toast = useToast();
  const [stats, setStats]     = useState(null);
  const [users, setUsers]     = useState([]);
  const [health, setHealth]   = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(() => getAdminPanelData(), []);

  const applyData = useCallback(({ stats: nextStats, users: nextUsers, health: nextHealth }) => {
    setStats(nextStats);
    setUsers(nextUsers);
    setHealth(nextHealth);
  }, []);

  const refreshData = async () => {
    setRefreshing(true);
    try {
      applyData(await loadData());
    } catch (err) {
      toast.error(err?.message || 'Failed to load admin data.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    loadData()
      .then((data) => { if (active) applyData(data); })
      .catch((err) => { if (active) toast.error(err?.message || 'Failed to load admin data.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadData, applyData, toast]);

  const statCards = buildAdminStatCards(stats);
  const allSystemsOk = health?.status === 'ok';
  const healthStatusLabel = !health ? 'Checking system status' : (allSystemsOk ? 'All systems operational' : 'Service issues detected');

  const TABS = ['overview', 'users', 'system'];

  const tabIcons = {
    overview: BarChart2,
    users:    Users,
    system:   Server,
  };

  return (
    <div className="flex min-h-screen bg-surface font-sans">
      <Sidebar />
      <main className="flex-1 h-screen overflow-y-auto hide-scrollbar">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 sm:px-8">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
              <ShieldCheck size={20} className="text-slate-700" />
            </div>
            <div>
              <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">Admin Center</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">Platform overview</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold border ${
              !health ? 'bg-slate-50 text-slate-600 border-slate-200' : allSystemsOk
                ? 'bg-emerald-50 text-emerald-700 border-emerald-100'
                : 'bg-red-50 text-red-600 border-red-100'
            }`}>
              <div className={`w-2 h-2 rounded-full ${!health ? 'bg-slate-400' : allSystemsOk ? 'bg-emerald-500' : 'bg-red-500'}`} />
              {healthStatusLabel}
            </div>
            <button
              onClick={refreshData}
              disabled={refreshing}
              className="btn-glass py-2 px-4 text-sm border-slate-200 flex items-center gap-2"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-6 sm:p-8">

          {/* ── Stat Cards ─────────────────────────────────────────────────── */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((s, i) => {
              const COLORS = [
                { icon: 'text-primary', bg: 'bg-primary/5' },
                { icon: 'text-secondary', bg: 'bg-secondary/5' },
                { icon: 'text-accent', bg: 'bg-accent/5' },
                { icon: 'text-orange-500', bg: 'bg-orange-50' },
              ];
              const c = COLORS[i % COLORS.length];
              return (
                <GlassPanel key={s.label} variant="flat" delay={i * 0.08} className="space-y-4 border-slate-200 p-5">
                  <div className={`w-11 h-11 ${c.bg} rounded-2xl flex items-center justify-center`}>
                    <Activity size={20} className={c.icon} />
                  </div>
                  <div>
                    <p className="text-3xl font-black text-slate-900 tracking-tighter">
                      {loading ? <span className="block h-8 w-16 bg-slate-100 rounded-lg animate-pulse" /> : s.value}
                    </p>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1">{s.label}</p>
                  </div>
                </GlassPanel>
              );
            })}
          </div>

          {/* ── Tabs ───────────────────────────────────────────────────────── */}
          <div className="flex gap-1 bg-white border border-border-subtle rounded-2xl p-1.5 w-fit shadow-premium-sm">
            {TABS.map(tab => {
              const Icon = tabIcons[tab];
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-bold capitalize transition-all duration-300 ${
                    activeTab === tab
                      ? 'bg-gradient-premium text-white shadow-glow-primary'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Icon size={15} />
                  {tab}
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait">

            {/* ── Overview Tab ───────────────────────────────────────────── */}
            {activeTab === 'overview' && (
              <motion.div
                key="overview"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 gap-8"
              >
                {/* Domain Distribution */}
                <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                  <div className="flex items-center justify-between mb-7">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">Sessions by Domain</h2>
                      <p className="mt-1 text-xs text-slate-500">Interview distribution</p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-primary/5 flex items-center justify-center">
                      <BarChart2 size={16} className="text-primary" />
                    </div>
                  </div>
                  {buildDomainDistribution(stats?.domain_distribution).length > 0 ? (
                    <div className="space-y-5">
                      {buildDomainDistribution(stats?.domain_distribution).map(({ domain, count, pct }, i) => (
                        <motion.div key={domain} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.06 }}>
                          <div className="flex justify-between text-sm mb-2">
                            <span className="font-bold text-slate-900 capitalize">{domain}</span>
                            <span className="text-slate-400 font-bold text-xs">{count} sessions</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                              className="h-full bg-gradient-premium rounded-full"
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.8, delay: 0.2 + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
                            />
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <div className="w-14 h-14 rounded-3xl bg-slate-50 flex items-center justify-center">
                        <BarChart2 size={24} className="text-slate-300" />
                      </div>
                      <p className="text-sm font-bold text-slate-400">No data available yet</p>
                    </div>
                  )}
                </GlassPanel>

                {/* Recent Activity */}
                <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                  <div className="flex items-center justify-between mb-7">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">Recent Activity</h2>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">Recent platform activity</p>
                    </div>
                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                  </div>
                  {stats?.recent_activity?.length > 0 ? (
                    <div className="space-y-4">
                      {stats.recent_activity.map((act, i) => (
                        <motion.div
                          key={i}
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.06 }}
                          className="flex items-center gap-4 p-3 rounded-2xl hover:bg-slate-50 transition-colors"
                        >
                          <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                            act.type === 'new_user' ? 'bg-primary/10' : 'bg-emerald-50'
                          }`}>
                            {act.type === 'new_user'
                              ? <Users size={16} className="text-primary" />
                              : <Activity size={16} className="text-emerald-600" />
                            }
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">{act.message}</p>
                            <p className="text-xs text-slate-400 font-medium mt-0.5">
                              {new Date(act.timestamp).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' })}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <div className="w-14 h-14 rounded-3xl bg-slate-50 flex items-center justify-center">
                        <Activity size={24} className="text-slate-300" />
                      </div>
                      <p className="text-sm font-bold text-slate-400">No recent activity</p>
                    </div>
                  )}
                </GlassPanel>
              </motion.div>
            )}

            {/* ── Users Tab ──────────────────────────────────────────────── */}
            {activeTab === 'users' && (
              <motion.div
                key="users"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <GlassPanel variant="flat" className="overflow-hidden border-slate-50 shadow-premium-sm">
                  <div className="px-8 py-6 border-b border-border-subtle flex items-center justify-between">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">All Users</h2>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mt-0.5">{users.length} total accounts</p>
                    </div>
                  </div>

                  {loading ? (
                    <div className="p-8 space-y-3">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="h-14 bg-slate-50 rounded-2xl animate-pulse" />
                      ))}
                    </div>
                  ) : users.length === 0 ? (
                    <div className="flex flex-col items-center gap-4 py-16 text-center">
                      <div className="w-16 h-16 rounded-3xl bg-slate-50 flex items-center justify-center">
                        <Users size={28} className="text-slate-300" />
                      </div>
                      <p className="font-bold text-slate-400">No users found</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="bg-slate-50/70 text-left">
                            {['User', 'Email', 'Role', 'Sessions', 'Joined'].map(h => (
                              <th key={h} className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border-subtle">
                          {users.map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-8 py-5">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-xl bg-gradient-premium flex items-center justify-center text-white text-xs font-black shadow-glow-primary shrink-0">
                                    {u.name?.[0]?.toUpperCase()}
                                  </div>
                                  <span className="font-bold text-slate-900">{u.name}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5 text-slate-500 font-medium">{u.email}</td>
                              <td className="px-8 py-5">
                                <span className={`text-[10px] px-3 py-1 rounded-full font-black uppercase tracking-[0.15em] ${
                                  u.role === 'admin'
                                    ? 'bg-accent/10 text-accent'
                                    : 'bg-primary/10 text-primary'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td className="px-8 py-5">
                                <span className="font-bold text-slate-900">{u.session_count ?? 0}</span>
                              </td>
                              <td className="px-8 py-5 text-slate-400 font-medium">
                                {u.created_at ? new Date(u.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' }) : '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </GlassPanel>
              </motion.div>
            )}

            {/* ── System Tab ─────────────────────────────────────────────── */}
            {activeTab === 'system' && (
              <motion.div
                key="system"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 gap-8"
              >
                {/* System Health */}
                <GlassPanel variant="flat" className="p-8 border-slate-50 shadow-premium-sm">
                  <div className="flex items-center justify-between mb-7">
                    <div>
                      <h2 className="text-lg font-display font-bold text-slate-900 tracking-tight">System Health</h2>
                      <p className="mt-1 text-xs text-slate-500">Service availability</p>
                    </div>
                    <div className={`w-3 h-3 rounded-full ${allSystemsOk ? 'bg-emerald-500' : 'bg-red-500'}`} />
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: 'FastAPI Backend', key: 'api' },
                      { label: 'MySQL Database',  key: 'database' },
                      { label: 'OpenAI service', key: 'openai' },
                      { label: 'Whisper speech service', key: 'whisper' },
                    ].map((s, i) => {
                      const ok = isServiceOnline(health, s.key);
                      const Icon = serviceIcons[s.key] || Server;
                      return (
                        <motion.div
                          key={s.key}
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: i * 0.07 }}
                          className="flex items-center justify-between p-4 bg-slate-50/70 rounded-2xl"
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${!health ? 'bg-slate-100' : ok ? 'bg-emerald-50' : 'bg-red-50'}`}>
                              <Icon size={16} className={!health ? 'text-slate-500' : ok ? 'text-emerald-600' : 'text-red-500'} />
                            </div>
                            <span className="text-sm font-bold text-slate-900">{s.label}</span>
                          </div>
                          {health ? <StatusBadge ok={ok} /> : <span className="text-xs text-slate-500">Checking</span>}
                        </motion.div>
                      );
                    })}
                  </div>
                </GlassPanel>

              </motion.div>
            )}

          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

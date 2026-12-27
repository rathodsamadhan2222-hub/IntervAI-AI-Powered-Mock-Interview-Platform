/**
 * History.jsx — Premium Interview History with Filters & Sorting
 * Connects to the real backend via getHistory() from interviewService.
 * Supports: search, domain filter, difficulty filter, status filter, sort, export.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  History as HistoryIcon, Filter, Search, Download,
  Activity, ArrowRight, TrendingUp,
  CheckCircle2, Clock, Calendar, BarChart2,
  ChevronDown, Plus, X, RefreshCw
} from 'lucide-react';
import Sidebar from '../components/Sidebar';
import GlassPanel from '../components/GlassPanel';
import { getHistory } from '../services/interviewService';
import { useToast } from '../hooks/useToast';

const DOMAINS = ['all', 'dsa', 'os', 'dbms', 'system_design', 'hr', 'web'];
const DIFFICULTIES = ['all', 'easy', 'medium', 'hard'];
const STATUSES = ['all', 'completed', 'in_progress'];
const SORTS = [
  { id: 'newest',  label: 'Newest First'   },
  { id: 'oldest',  label: 'Oldest First'   },
  { id: 'highest', label: 'Highest Score'  },
  { id: 'lowest',  label: 'Lowest Score'   },
];

// ── Score Color ───────────────────────────────────────────────────────────────
function scoreStyle(score) {
  if (score == null || !Number.isFinite(Number(score))) return { color: 'text-slate-500', bg: 'bg-slate-100' };
  const n = Number(score);
  if (n >= 8)  return { color: 'text-emerald-600', bg: 'bg-emerald-50' };
  if (n >= 6)  return { color: 'text-primary',     bg: 'bg-primary/5'  };
  if (n >= 4)  return { color: 'text-amber-600',   bg: 'bg-amber-50'   };
  return        { color: 'text-red-500',            bg: 'bg-red-50'     };
}

// ── Status Badge ──────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const map = {
    completed:   { label: 'Completed',   cls: 'bg-emerald-50 text-emerald-600',  icon: CheckCircle2 },
    in_progress: { label: 'In Progress', cls: 'bg-amber-50 text-amber-600',      icon: Clock        },
  };
  const { label, cls, icon: Icon } = map[status] ?? { label: status, cls: 'bg-slate-100 text-slate-500', icon: Activity };
  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${cls}`}>
      <Icon size={10} />
      {label}
    </div>
  );
}

// ── Domain Label ──────────────────────────────────────────────────────────────
const DOMAIN_LABELS = { dsa: 'DSA', os: 'Operating Systems', dbms: 'Database', system_design: 'System Design', hr: 'Behavioral', web: 'Web Dev' };

export default function History() {
  const navigate  = useNavigate();
  const toast     = useToast();

  const [sessions,  setSessions]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search,     setSearch]     = useState('');
  const [domain,     setDomain]     = useState('all');
  const [difficulty, setDifficulty] = useState('all');
  const [status,     setStatus]     = useState('all');
  const [sort,       setSort]       = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  const loadSessions = useCallback(() => getHistory(), []);

  const refreshSessions = async () => {
    setRefreshing(true);
    try {
      setSessions(await loadSessions());
    } catch (err) {
      toast.error(err.message || 'Failed to load history.');
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    let active = true;
    loadSessions()
      .then((data) => { if (active) setSessions(data); })
      .catch((err) => { if (active) toast.error(err.message || 'Failed to load history.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadSessions, toast]);

  // ── Filter + Sort ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let out = [...sessions];

    if (search.trim()) {
      const q = search.toLowerCase();
      out = out.filter(s =>
        (DOMAIN_LABELS[s.domain] || s.domain || '').toLowerCase().includes(q) ||
        s.difficulty?.toLowerCase().includes(q)
      );
    }
    if (domain     !== 'all') out = out.filter(s => s.domain     === domain);
    if (difficulty !== 'all') out = out.filter(s => s.difficulty === difficulty);
    if (status     !== 'all') out = out.filter(s => s.status     === status);

    switch (sort) {
      case 'oldest':  out.sort((a, b) => new Date(a.started_at) - new Date(b.started_at)); break;
      case 'newest':  out.sort((a, b) => new Date(b.started_at) - new Date(a.started_at)); break;
      case 'highest':
        out.sort((a, b) => {
          const scoreA = a.score != null && Number.isFinite(Number(a.score)) ? Number(a.score) : null;
          const scoreB = b.score != null && Number.isFinite(Number(b.score)) ? Number(b.score) : null;
          if (scoreA == null) return scoreB == null ? 0 : 1;
          if (scoreB == null) return -1;
          return scoreB - scoreA;
        });
        break;
      case 'lowest':
        out.sort((a, b) => {
          const scoreA = a.score != null && Number.isFinite(Number(a.score)) ? Number(a.score) : null;
          const scoreB = b.score != null && Number.isFinite(Number(b.score)) ? Number(b.score) : null;
          if (scoreA == null) return scoreB == null ? 0 : 1;
          if (scoreB == null) return -1;
          return scoreA - scoreB;
        });
        break;
    }
    return out;
  }, [sessions, search, domain, difficulty, status, sort]);

  // ── Stats ──────────────────────────────────────────────────────────────────
  const totalCompleted  = sessions.filter(s => s.status === 'completed').length;
  const scoredSessions = sessions.filter(s => s.status === 'completed' && s.score != null && Number.isFinite(Number(s.score)));
  const avgScore = scoredSessions.length > 0
    ? (scoredSessions.reduce((sum, s) => sum + Number(s.score), 0) / scoredSessions.length).toFixed(1)
    : '—';

  // ── Export CSV ────────────────────────────────────────────────────────────
  const handleExport = () => {
    const header = 'ID,Domain,Difficulty,Status,Score,Date';
    const rows   = filtered.map(s =>
      `${s.id},${s.domain},${s.difficulty},${s.status},${s.score ?? ''},${new Date(s.started_at).toLocaleDateString()}`
    );
    const csv  = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a'); a.href = url; a.download = 'interview-history.csv'; a.click();
    URL.revokeObjectURL(url);
    toast.success('History exported as CSV!');
  };

  const activeFilterCount = [domain !== 'all', difficulty !== 'all', status !== 'all'].filter(Boolean).length;

  const resetFilters = () => { setDomain('all'); setDifficulty('all'); setStatus('all'); setSearch(''); };

  return (
    <div className="flex min-h-screen bg-surface font-sans">
      <Sidebar />
      <main className="flex-1 h-screen overflow-y-auto hide-scrollbar">

        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-6 sm:px-8">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-2xl bg-primary/5 flex items-center justify-center">
              <HistoryIcon size={20} className="text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">Interview History</h1>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">{sessions.length} total sessions</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={refreshSessions}
              disabled={refreshing}
              className="btn-glass py-2 px-4 text-sm border-slate-200 flex items-center gap-2"
            >
              <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button onClick={handleExport} className="btn-glass py-2 px-4 text-sm border-slate-200 flex items-center gap-2">
              <Download size={14} />
              Export CSV
            </button>
            <Link to="/setup" className="btn-primary py-2.5 px-5 text-sm shadow-glow-primary flex items-center gap-2">
              <Plus size={15} />
              New Interview
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-7xl space-y-8 p-6 sm:p-8">

          {/* ── Summary Stats ─────────────────────────────────────────────── */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {[
              { label: 'Total Sessions',    value: sessions.length,   icon: BarChart2,    color: 'text-primary',   bg: 'bg-primary/5'   },
              { label: 'Completed',         value: totalCompleted,    icon: CheckCircle2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Average Score',     value: avgScore === '—' ? '—' : `${avgScore}/10`,  icon: TrendingUp,   color: 'text-secondary', bg: 'bg-secondary/5' },
            ].map((s, i) => (
              <GlassPanel key={s.label} variant="flat" delay={i * 0.08} className="p-5 border-slate-200 shadow-premium-sm">
                <div className={`w-11 h-11 ${s.bg} rounded-2xl flex items-center justify-center mb-4`}>
                  <s.icon size={20} className={s.color} />
                </div>
                <p className="text-2xl font-semibold tabular-nums text-slate-900">{loading ? '...' : s.value}</p>
                <p className="mt-1 text-xs text-slate-500">{s.label}</p>
              </GlassPanel>
            ))}
          </div>

          {/* ── Search + Filter Bar ────────────────────────────────────────── */}
          <div className="space-y-4">
            <div className="flex gap-4">
              {/* Search */}
              <div className="flex-1 flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 focus-within:border-primary">
                <Search size={16} className="text-slate-400 shrink-0" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by domain or difficulty..."
                  className="bg-transparent border-none focus:outline-none text-sm w-full placeholder:text-slate-400 font-medium"
                />
                {search && (
                  <button onClick={() => setSearch('')} className="text-slate-300 hover:text-slate-500 transition-colors">
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Sort */}
              <div className="relative">
                <select
                  value={sort}
                  onChange={e => setSort(e.target.value)}
                  className="appearance-none rounded-lg border border-slate-200 bg-white px-4 py-3 pr-10 text-sm text-slate-700 focus:border-primary focus:outline-none"
                >
                  {SORTS.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>

              {/* Filter toggle */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-bold border transition-all shadow-premium-sm ${
                  activeFilterCount > 0
                    ? 'border-primary/20 bg-primary/5 text-primary'
                    : 'border-border-subtle bg-white text-slate-600 hover:border-slate-200'
                }`}
              >
                <Filter size={15} />
                Filters
                {activeFilterCount > 0 && (
                  <span className="w-5 h-5 rounded-full bg-primary text-white text-[10px] font-black flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Expandable filter panel */}
            <AnimatePresence>
              {showFilters && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <GlassPanel variant="flat" className="p-6 border-slate-50 shadow-premium-sm" animate={false}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      {/* Domain */}
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Domain</p>
                        <div className="flex flex-wrap gap-2">
                          {DOMAINS.map(d => (
                            <button
                              key={d}
                              onClick={() => setDomain(d)}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                                domain === d ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {d === 'all' ? 'All' : DOMAIN_LABELS[d] || d}
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* Difficulty */}
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Difficulty</p>
                        <div className="flex gap-2">
                          {DIFFICULTIES.map(d => (
                            <button
                              key={d}
                              onClick={() => setDifficulty(d)}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                                difficulty === d ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {d}
                            </button>
                          ))}
                        </div>
                      </div>
                      {/* Status */}
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Status</p>
                        <div className="flex gap-2">
                          {STATUSES.map(s => (
                            <button
                              key={s}
                              onClick={() => setStatus(s)}
                              className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                                status === s ? 'bg-primary text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                              }`}
                            >
                              {s === 'all' ? 'All' : s.replace('_', ' ')}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                    {activeFilterCount > 0 && (
                      <div className="flex justify-end mt-4 pt-4 border-t border-border-subtle">
                        <button onClick={resetFilters} className="text-xs font-bold text-slate-400 hover:text-primary transition-colors flex items-center gap-1.5">
                          <X size={12} /> Clear all filters
                        </button>
                      </div>
                    )}
                  </GlassPanel>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Session List ───────────────────────────────────────────────── */}
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-24 bg-slate-100 rounded-[28px] animate-pulse" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <GlassPanel variant="flat" className="p-20 text-center border-dashed border-2 border-slate-200">
              <div className="flex flex-col items-center gap-5">
                <div className="w-20 h-20 rounded-3xl bg-slate-50 flex items-center justify-center">
                  <HistoryIcon size={36} className="text-slate-300" />
                </div>
                <div>
                  <p className="text-xl font-bold text-slate-500">No sessions found</p>
                  <p className="text-sm text-slate-400 font-medium mt-1">
                    {sessions.length === 0 ? 'Start your first mock interview to build your history.' : 'Try adjusting your filters.'}
                  </p>
                </div>
                {sessions.length === 0 ? (
                  <Link to="/setup" className="btn-primary py-3 px-8 text-sm shadow-glow-primary">
                    Start Interview
                  </Link>
                ) : (
                  <button onClick={resetFilters} className="btn-glass py-3 px-8 text-sm border-slate-200">
                    Clear Filters
                  </button>
                )}
              </div>
            </GlassPanel>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                  Showing {filtered.length} of {sessions.length} sessions
                </p>
              </div>
              {filtered.map((s, i) => {
                const ss = scoreStyle(s.score);
                return (
                  <motion.div
                    key={s.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <GlassPanel
                      variant="flat"
                      className="flex items-center justify-between gap-4 border-slate-200 p-5 transition-colors hover:border-primary/40 group"
                      onClick={() => navigate(`/results/${s.id}`)}
                      animate={false}
                    >
                      <div className="flex items-center gap-5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-100 group-hover:bg-slate-200 transition-colors">
                          <Activity className="h-5 w-5 text-slate-600" />
                        </div>
                        <div>
                          <p className="text-base font-semibold capitalize tracking-tight text-slate-900">
                            {DOMAIN_LABELS[s.domain] || s.domain} Interview
                          </p>
                          <div className="flex items-center gap-3 mt-1.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400">
                              <Calendar size={11} />
                              {new Date(s.started_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                            </div>
                            <span className="w-1 h-1 bg-slate-200 rounded-full" />
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.difficulty}</span>
                            {s.question_count && (
                              <>
                                <span className="w-1 h-1 bg-slate-200 rounded-full" />
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.question_count} Qs</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <StatusBadge status={s.status} />
                        <div className={`text-right px-4 py-2 rounded-2xl ${ss.bg}`}>
                          <p className={`text-2xl font-black tracking-tighter ${ss.color}`}>
                            {s.score != null && Number.isFinite(Number(s.score)) ? Number(s.score).toFixed(1) : '—'}
                          </p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">/10</p>
                        </div>
                        <div className="w-9 h-9 rounded-full border border-slate-100 flex items-center justify-center text-slate-300 group-hover:text-primary group-hover:border-primary/20 transition-all">
                          <ArrowRight size={16} />
                        </div>
                      </div>
                    </GlassPanel>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

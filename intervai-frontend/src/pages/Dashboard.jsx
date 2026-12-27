import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, FileText, History } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

import { useAuth } from '../context/authContext';
import { getDashboardData } from '../services/dashboardService';
import { useToast } from '../hooks/useToast';

/* Dashboard refinements informed by Unslop by @heydamir (CC BY 4.0). */

const NAV_ITEMS = [
  { label: 'Dashboard', to: '/dashboard' },
  { label: 'History', to: '/history' },
  { label: 'Performance', to: '/results' },
  { label: 'Settings', to: '/settings' },
];

function formatDate(value) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date unavailable';

  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatTime(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatLabel(value) {
  if (!value) return 'Interview';
  return String(value)
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatScore(value) {
  const score = Number(value);
  return Number.isFinite(score) ? `${score.toFixed(1)}/10` : '—';
}

function getSessionStatus(status) {
  const normalized = String(status || '').toLowerCase();

  if (normalized === 'completed') {
    return {
      label: 'Completed',
      className: 'bg-emerald-50 text-emerald-700',
    };
  }

  if (normalized === 'in_progress' || normalized === 'active') {
    return {
      label: 'In progress',
      className: 'bg-indigo-50 text-indigo-700',
    };
  }

  return {
    label: normalized ? formatLabel(normalized) : 'Status unavailable',
    className: 'bg-slate-100 text-slate-600',
  };
}

function DashboardNav({ user, isAdmin, pathname }) {
  const initials = user?.name
    ? user.name
        .trim()
        .split(/\s+/)
        .map((part) => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'U';

  const items = isAdmin
    ? [...NAV_ITEMS, { label: 'Admin', to: '/admin' }]
    : NAV_ITEMS;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-6 px-5 sm:px-8">
        <Link
          to="/dashboard"
          className="shrink-0 text-[17px] font-semibold tracking-[-0.02em] text-slate-950"
        >
          Interv<span className="text-indigo-700">AI</span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden h-full items-center gap-1 sm:flex"
        >
          {items.map((item) => {
            const active =
              pathname === item.to ||
              pathname.startsWith(`${item.to}/`);

            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex h-full items-center border-b-2 px-3 text-sm transition-colors ${
                  active
                    ? 'border-indigo-700 font-medium text-indigo-800'
                    : 'border-transparent text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <Link
          to="/profile"
          aria-label="Open profile"
          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
        >
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            initials
          )}
        </Link>
      </div>
    </header>
  );
}

function MetricCard({ label, value, detail }) {
  return (
    <section className="min-w-0 rounded-xl border border-slate-200 bg-white px-5 py-4">
      <p className="text-[13px] text-slate-600">{label}</p>

      <p className="mt-2 truncate text-[28px] font-semibold leading-none tracking-[-0.03em] text-slate-950 tabular-nums">
        {value}
      </p>

      {detail ? (
        <p className="mt-2 text-xs text-slate-500">{detail}</p>
      ) : null}
    </section>
  );
}

function PanelHeading({ title, action }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h2 className="text-[16px] font-semibold text-slate-900">
        {title}
      </h2>
      {action}
    </div>
  );
}

function ScoreHistoryPanel({ sessions, loading }) {
  const chartData = useMemo(() => {
    return sessions
      .filter(
        (session) =>
          session.score != null &&
          Number.isFinite(Number(session.score))
      )
      .slice(0, 8)
      .reverse()
      .map((session, index) => ({
        label: `S${index + 1}`,
        score: Number(session.score),
        domain: formatLabel(session.domain),
        date: formatDate(session.started_at),
      }));
  }, [sessions]);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5">
        <PanelHeading title="Score history" />

        <p className="mt-1 text-[13px] text-slate-500">
          Results from your most recent completed sessions
        </p>
      </div>

      {loading ? (
        <div
          className="h-[260px] rounded-lg bg-slate-50"
          aria-label="Loading score history"
        />
      ) : chartData.length > 0 ? (
        <div
          className="h-[260px] w-full"
          aria-label="Interview score history chart"
        >
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              margin={{ top: 8, right: 12, bottom: 0, left: -18 }}
            >
              <CartesianGrid
                vertical={false}
                stroke="#E5E7EB"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#737373', fontSize: 12 }}
                dy={8}
              />

              <YAxis
                domain={[0, 10]}
                ticks={[0, 2, 4, 6, 8, 10]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#737373', fontSize: 12 }}
              />

              <Tooltip
                contentStyle={{
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  fontSize: '12px',
                }}
                labelFormatter={(_, payload) => {
                  const point = payload?.[0]?.payload;

                  return point
                    ? `${point.domain} · ${point.date}`
                    : 'Session';
                }}
                formatter={(value) => [
                  `${Number(value).toFixed(1)}/10`,
                  'Score',
                ]}
              />

              <Line
                type="monotone"
                dataKey="score"
                stroke="#4338CA"
                strokeWidth={2.5}
                dot={{
                  r: 3,
                  fill: '#FFFFFF',
                  stroke: '#4338CA',
                  strokeWidth: 2,
                }}
                activeDot={{
                  r: 5,
                  fill: '#4338CA',
                  stroke: '#FFFFFF',
                  strokeWidth: 2,
                }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-lg bg-slate-50 px-6 text-center">
          <History
            size={22}
            strokeWidth={1.6}
            className="text-slate-400"
          />

          <p className="mt-3 text-sm font-medium text-slate-800">
            No scored sessions yet
          </p>

          <p className="mt-1 max-w-xs text-[13px] leading-5 text-slate-500">
            Complete an interview to see your results and track your
            progress here
          </p>

          <Link
            to="/setup"
            className="mt-4 text-sm font-medium text-indigo-700 hover:text-indigo-900"
          >
            Start an interview <span aria-hidden="true">→</span>
          </Link>
        </div>
      )}
    </section>
  );
}

function RecentSessionsPanel({ sessions, loading }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-4">
        <PanelHeading
          title="Recent sessions"
          action={
            <Link
              to="/history"
              className="text-[13px] font-medium text-indigo-700 hover:text-indigo-900"
            >
              View history
            </Link>
          }
        />
      </div>

      {loading ? (
        <div
          className="space-y-4"
          aria-label="Loading recent sessions"
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-[58px] rounded-md bg-slate-50"
            />
          ))}
        </div>
      ) : sessions.length > 0 ? (
        <div className="divide-y divide-slate-100">
          {sessions.slice(0, 5).map((session) => {
            const completed =
              String(session.status).toLowerCase() === 'completed';

            const status = getSessionStatus(session.status);

            const destination = completed
              ? `/results/${session.id}`
              : `/interview/${session.id}`;

            return (
              <Link
                key={session.id}
                to={destination}
                className="group flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900 group-hover:text-indigo-800">
                    {formatLabel(session.domain)} interview
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {formatLabel(session.difficulty)} ·{' '}
                    {formatDate(session.started_at)}
                    {formatTime(session.started_at)
                      ? ` · ${formatTime(session.started_at)}`
                      : ''}
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-md px-2 py-1 text-[11px] font-medium ${status.className}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums text-slate-900">
                    {session.score != null
                      ? formatScore(session.score)
                      : '—'}
                  </p>

                  <p className="mt-1 text-[11px] text-slate-500">
                    Score
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-slate-800">
            No interview sessions yet
          </p>

          <p className="mt-1 text-[13px] text-slate-500">
            Your completed practice sessions will appear here
          </p>

          <Link
            to="/setup"
            className="mt-4 inline-flex text-sm font-medium text-indigo-700 hover:text-indigo-900"
          >
            Start your first interview
          </Link>
        </div>
      )}
    </section>
  );
}

function DomainPerformancePanel({ domains, loading }) {
  const domainRows = [...domains]
    .filter((domain) => domain && domain.domain)
    .sort(
      (left, right) =>
        Number(right.sessions_count || 0) -
        Number(left.sessions_count || 0)
    )
    .slice(0, 5);

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="mb-5">
        <PanelHeading title="Performance by domain" />

        <p className="mt-1 text-[13px] text-slate-500">
          Average score across your practice areas
        </p>
      </div>

      {loading ? (
        <div
          className="space-y-5"
          aria-label="Loading domain performance"
        >
          {[0, 1, 2].map((item) => (
            <div
              key={item}
              className="h-10 rounded-md bg-slate-50"
            />
          ))}
        </div>
      ) : domainRows.length > 0 ? (
        <div className="space-y-5">
          {domainRows.map((domain) => {
            const score = Number(domain.avg_overall);

            const percentage = Number.isFinite(score)
              ? Math.min(100, Math.max(0, score * 10))
              : 0;

            return (
              <div key={domain.domain}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {formatLabel(domain.domain)}
                    </p>

                    <p className="mt-0.5 text-xs text-slate-500">
                      {Number(domain.sessions_count) || 0} sessions
                    </p>
                  </div>

                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-900">
                    {formatScore(domain.avg_overall)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-700"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="py-8 text-center">
          <p className="text-sm font-medium text-slate-800">
            Domain scores will appear here
          </p>

          <p className="mt-1 text-[13px] text-slate-500">
            Complete an interview to build your breakdown
          </p>
        </div>
      )}
    </section>
  );
}

function ResumePracticePanel() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
          <FileText size={18} strokeWidth={1.7} />
        </div>

        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold text-slate-900">
            Practice from your resume
          </h2>

          <p className="mt-1 text-[13px] leading-5 text-slate-600">
            Review your resume and prepare for questions based on your
            experience
          </p>

          <Link
            to="/resume/dashboard"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-indigo-700 hover:text-indigo-900"
          >
            Open resume practice <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default function Dashboard() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const location = useLocation();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getDashboardData()
      .then((result) => {
        if (!cancelled) {
          setData(result);
          setError('');
        }
      })
      .catch((loadError) => {
        if (!cancelled) {
          const message =
            loadError?.message || 'Unable to load dashboard data';

          setError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [toast, refreshVersion]);

  const stats = data?.stats;
  const sessions = data?.allSessions ?? [];
  const recentSessions = data?.recentSessions ?? [];
  const domains = data?.rawProgress?.domains ?? [];

  const metrics = [
    {
      label: 'Total sessions',
      value: stats?.totalSessions ?? '—',
    },
    {
      label: 'Average score',
      value: stats?.avgScore ?? '—',
    },
    {
      label: 'Best domain',
      value: stats?.bestDomain ?? '—',
    },
    {
      label: 'Practice streak',
      value: stats?.streak ?? '—',
    },
  ];

  const hasDashboardData = Boolean(data);

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#F7F8FA] text-slate-900">
      <DashboardNav
        user={user}
        isAdmin={isAdmin}
        pathname={location.pathname}
      />

      <main className="mx-auto max-w-[1280px] px-5 py-8 sm:px-8 sm:py-10">
        <header className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[13px] font-medium text-slate-500">
              Dashboard
            </p>

            <h1 className="mt-2 text-[30px] font-semibold leading-tight tracking-[-0.03em] text-slate-950 sm:text-[34px]">
              Practice overview
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
              Review your interview sessions, scores and preparation
              progress
            </p>
          </div>

          <Link
            to="/setup"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg bg-indigo-700 px-4 text-sm font-medium text-white transition-colors hover:bg-indigo-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-700 sm:self-auto"
          >
            Start an interview <ArrowRight size={16} />
          </Link>
        </header>

        {error && !hasDashboardData ? (
          <section className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-white p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Dashboard data could not be loaded
              </h2>

              <p className="mt-1 text-[13px] text-slate-600">
                {error}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError('');
                setRefreshVersion((version) => version + 1);
              }}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Try again
            </button>
          </section>
        ) : null}

        <section
          aria-label="Interview summary"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map((metric) => (
            <MetricCard
              key={metric.label}
              label={metric.label}
              value={loading ? '—' : metric.value}
            />
          ))}
        </section>

        <section className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(320px,1fr)]">
          <div className="space-y-5">
            <ScoreHistoryPanel
              sessions={sessions}
              loading={loading}
            />

            <DomainPerformancePanel
              domains={domains}
              loading={loading}
            />
          </div>

          <div className="space-y-5">
            <RecentSessionsPanel
              sessions={recentSessions}
              loading={loading}
            />

            <ResumePracticePanel />
          </div>
        </section>
      </main>
    </div>
  );
}
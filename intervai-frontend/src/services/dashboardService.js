/**
 * dashboardService.js
 *
 * Aggregates data for the Dashboard page from two independent endpoints
 * using Promise.all for a single loading state.
 *
 * Endpoints consumed:
 *   GET /users/progress    → ProgressResponse
 *   GET /interviews/history → HistoryResponse
 *
 * Both are imported from their canonical services and re-exported here
 * as a single composite call so Dashboard.jsx has one import.
 */

import { getProgress, formatProgress } from './userService';
import { getHistory }                  from './interviewService';
import { normaliseError }              from './api';

// ─────────────────────────────────────────────────────────────────────────────
// getDashboardData
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Fetches all data needed to render the Dashboard in a single call.
 * Returns a structured object so the component just destructures it.
 *
 * @returns {Promise<DashboardData>}
 *
 * DashboardData:
 * {
 *   stats : {
 *     totalSessions : number | '—'
 *     avgScore      : string   e.g. "7.4/10" | '—'
 *     bestDomain    : string   e.g. "Dsa"    | '—'
 *     streak        : string   e.g. "3 days" | '—'
 *   },
 *   recentSessions : SessionSummary[]   (latest 5)
 *   allSessions    : SessionSummary[]   (full list for history view)
 *   rawProgress    : ProgressResponse
 * }
 */
export async function getDashboardData() {
  try {
    const [progress, sessions] = await Promise.all([
      getProgress(),
      getHistory(),
    ]);

    const fmt = formatProgress(progress);

    return {
      stats: {
        totalSessions : fmt.totalSessions,
        avgScore      : fmt.avgScore,
        bestDomain    : fmt.bestDomain,
        streak        : fmt.streak,
      },
      recentSessions : sessions.slice(0, 5),
      allSessions    : sessions,
      rawProgress    : progress,
    };
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getRecentSessions  (lightweight — history only)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Used when only the recent sessions list needs refreshing
 * (e.g. after completing a session and navigating back to dashboard).
 *
 * @param {number} [limit=5]
 * @returns {Promise<SessionSummary[]>}
 */
export async function getRecentSessions(limit = 5) {
  try {
    const sessions = await getHistory();
    return sessions.slice(0, limit);
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Stat card config  (pure — no network)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Returns the 4 stat card definitions for Dashboard, with values filled in.
 * Pass the stats object returned by getDashboardData().
 *
 * @param {{ totalSessions, avgScore, bestDomain, streak }} stats
 * @returns {StatCard[]}
 *
 * StatCard: { label, value, icon, color }
 */
export function buildStatCards(stats) {
  return [
    {
      label : 'Total Sessions',
      value : stats?.totalSessions ?? '—',
      icon  : 'videocam',
      color : 'from-primary to-primary-container',
    },
    {
      label : 'Avg. Score',
      value : stats?.avgScore ?? '—',
      icon  : 'star',
      color : 'from-tertiary to-tertiary-container',
    },
    {
      label : 'Best Domain',
      value : stats?.bestDomain ?? '—',
      icon  : 'emoji_events',
      color : 'from-secondary to-secondary-container',
    },
    {
      label : 'Practice Streak',
      value : stats?.streak ?? '—',
      icon  : 'local_fire_department',
      color : 'from-orange-400 to-orange-500',
    },
  ];
}

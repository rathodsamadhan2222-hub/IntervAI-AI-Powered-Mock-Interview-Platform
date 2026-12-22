/**
 * adminService.js
 *
 * All admin-only operations. Every function throws if the current user is not
 * an admin — the backend enforces this via the get_admin_user dependency, which
 * returns HTTP 403.
 *
 * Endpoints:
 *   GET /admin/stats   → AdminStatsResponse
 *   GET /admin/users   → AdminUsersResponse
 *   GET /admin/health  → HealthResponse
 *
 * Response shapes (from backend schemas/interview.py):
 *
 *   AdminStatsResponse:
 *     {
 *       total_users        : int,
 *       total_sessions     : int,
 *       sessions_today     : int,
 *       avg_score          : float | null,
 *       domain_distribution: { [domain: string]: number },
 *       recent_activity    : ActivityItem[]
 *     }
 *
 *   ActivityItem: { type: 'session'|'new_user', message: string, timestamp: string }
 *
 *   AdminUsersResponse:
 *     { users: AdminUserItem[] }
 *
 *   AdminUserItem:
 *     { id, name, email, role, created_at, session_count }
 *
 *   HealthResponse:
 *     { status: 'ok'|'degraded', services: { api, database, openai, whisper } }
 */

import api, { normaliseError } from './api';

// ─────────────────────────────────────────────────────────────────────────────
// getStats
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @returns {Promise<AdminStatsResponse>}
 */
export async function getStats() {
  try {
    const res = await api.get('/admin/stats');
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getUsers
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @returns {Promise<AdminUserItem[]>}
 */
export async function getUsers() {
  try {
    const res = await api.get('/admin/users');
    return res.data.users ?? [];
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getHealth
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @returns {Promise<HealthResponse>}
 */
export async function getHealth() {
  try {
    const res = await api.get('/admin/health');
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getAdminPanelData  (composite — fetches all three in parallel)
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Loads all admin panel data in a single Promise.all for one loading state.
 *
 * @returns {Promise<{ stats, users, health }>}
 */
export async function getAdminPanelData() {
  try {
    const [stats, users, health] = await Promise.all([
      getStats(),
      getUsers(),
      getHealth(),
    ]);
    return { stats, users, health };
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Builds stat card config for AdminPanel from a StatsResponse.
 *
 * @param {AdminStatsResponse|null} stats
 * @returns {StatCard[]}
 */
export function buildAdminStatCards(stats) {
  return [
    {
      label : 'Total Users',
      value : stats?.total_users ?? '—',
      icon  : 'people',
      color : 'from-primary to-primary-container',
    },
    {
      label : 'Sessions Today',
      value : stats?.sessions_today ?? '—',
      icon  : 'today',
      color : 'from-secondary to-secondary-container',
    },
    {
      label : 'Total Sessions',
      value : stats?.total_sessions ?? '—',
      icon  : 'videocam',
      color : 'from-tertiary to-tertiary-container',
    },
    {
      label : 'Avg Score',
      value : stats?.avg_score != null
        ? `${Number(stats.avg_score).toFixed(1)}/10`
        : '—',
      icon  : 'star',
      color : 'from-orange-400 to-orange-500',
    },
  ];
}

/**
 * Returns domain distribution as a sorted array for bar rendering.
 * Sorted descending by count.
 *
 * @param {{ [domain: string]: number } | undefined} distribution
 * @returns {{ domain: string, count: number, pct: number }[]}
 */
export function buildDomainDistribution(distribution) {
  if (!distribution || Object.keys(distribution).length === 0) return [];
  const entries = Object.entries(distribution).map(([domain, count]) => ({ domain, count }));
  entries.sort((a, b) => b.count - a.count);
  const max = entries[0].count;
  return entries.map((e) => ({ ...e, pct: max > 0 ? Math.round((e.count / max) * 100) : 0 }));
}

/**
 * Checks whether a specific service is online from a HealthResponse.
 *
 * @param {HealthResponse|null}  health
 * @param {'api'|'database'|'openai'|'whisper'} service
 * @returns {boolean}
 */
export function isServiceOnline(health, service) {
  return health?.services?.[service] === true;
}

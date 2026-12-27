/**
 * userService.js
 *
 * All user profile and progress operations:
 *   getProfile    → GET /users/profile
 *   updateProfile → PUT /users/profile   { name, email }
 *   getProgress   → GET /users/progress
 *
 * Response shapes (from backend schemas/interview.py):
 *
 *   ProfileResponse:
 *     { id, name, email, role, created_at }
 *
 *   ProgressResponse:
 *     {
 *       total_sessions : int,
 *       avg_overall    : float | null,
 *       best_domain    : string | null,
 *       streak         : int,
 *       domains        : DomainProgress[]
 *     }
 *
 *   DomainProgress:
 *     { domain: string, sessions_count: int, avg_overall: float }
 */

import api, { normaliseError } from './api';

// ─────────────────────────────────────────────────────────────────────────────
// getProfile
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @returns {Promise<ProfileResponse>}
 */
export async function getProfile() {
  try {
    const res = await api.get('/users/profile');
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// updateProfile
// ─────────────────────────────────────────────────────────────────────────────

/**
 * @param {{ name: string, email: string }} data
 * @returns {Promise<ProfileResponse>}
 */
export async function updateProfile({ name, email }) {
  if (!name?.trim()) {
    throw new Error('Name is required.');
  }

  if (!email?.trim()) {
    throw new Error('Email is required.');
  }

  try {
    const res = await api.put('/users/profile', {
      name: name.trim(),
      email: email.trim(),
    });

    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getProgress
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Returns aggregated progress stats and per-domain breakdown.
 * Used by Dashboard (stat cards) and Profile (domain progress bars).
 *
 * @returns {Promise<ProgressResponse>}
 */
export async function getProgress() {
  try {
    const res = await api.get('/users/progress');
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// formatProgress (pure helper — no network call)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Formats raw ProgressResponse values for display.
 *
 * @param {ProgressResponse} progress
 * @returns {{ totalSessions, avgScore, bestDomain, streak, domains }}
 */
export function formatProgress(progress) {
  if (!progress) {
    return {
      totalSessions: '—',
      avgScore: '—',
      bestDomain: '—',
      streak: '—',
      domains: [],
    };
  }

  const capitalize = (value) =>
    value
      ? value.charAt(0).toUpperCase() + value.slice(1)
      : '—';

  return {
    totalSessions: progress.total_sessions ?? '—',

    avgScore:
      progress.avg_overall != null
        ? `${Number(progress.avg_overall).toFixed(1)}/10`
        : '—',

    bestDomain: capitalize(progress.best_domain),

    // Preserve zero instead of displaying a dash.
    streak:
      progress.streak !== null && progress.streak !== undefined
        ? `${progress.streak} day${progress.streak !== 1 ? 's' : ''}`
        : '—',

    // Preserve domain statistics for the Profile page.
    domains: progress.domains ?? [],
  };
}
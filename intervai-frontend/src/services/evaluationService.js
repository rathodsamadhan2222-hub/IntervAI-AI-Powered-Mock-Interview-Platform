/**
 * evaluationService.js
 *
 * Fetches per-question AI evaluation data for the Results page.
 *
 *   getSessionEvaluations → GET /results/{id}/evaluations
 *
 * Response shape (SessionEvaluationsResponse):
 * {
 *   session_id: number,
 *   questions: QuestionEvaluation[],
 *   average_score: number,    // 0–100
 *   final_grade: string,      // A+, A, A-, B+, …, F
 *   best_skill: string,
 *   weakest_skill: string,
 * }
 *
 * QuestionEvaluation:
 * {
 *   question_text, order_index, transcript?,
 *   overall_score, grade,
 *   technical_score, problem_solving_score, communication_score,
 *   confidence_score, structure_score, real_world_score,
 *   strengths[], weaknesses[], improvements[],
 *   ideal_answer, similarity_percentage, interviewer_comment,
 * }
 */

import api, { normaliseError } from './api';

/**
 * @param {number|string} sessionId
 * @returns {Promise<SessionEvaluationsResponse>}
 */
export async function getSessionEvaluations(sessionId) {
  try {
    const res = await api.get(`/results/${sessionId}/evaluations`);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

/**
 * Returns a colour string for a given letter grade.
 */
export function gradeColor(grade) {
  if (!grade) return '#6B7280';
  if (grade.startsWith('A')) return '#10B981';
  if (grade.startsWith('B')) return '#4F46E5';
  if (grade === 'C')         return '#F59E0B';
  if (grade === 'D')         return '#F97316';
  return '#EF4444'; // F
}

/**
 * Returns a Tailwind bg/text class pair for a grade badge.
 */
export function gradeBadgeClass(grade) {
  if (!grade) return 'bg-gray-100 text-gray-600';
  if (grade.startsWith('A')) return 'bg-emerald-100 text-emerald-700';
  if (grade.startsWith('B')) return 'bg-indigo-100 text-indigo-700';
  if (grade === 'C')         return 'bg-amber-100 text-amber-700';
  if (grade === 'D')         return 'bg-orange-100 text-orange-700';
  return 'bg-red-100 text-red-700';
}

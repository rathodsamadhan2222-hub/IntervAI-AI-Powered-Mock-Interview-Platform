/**
 * codingService.js — Axios REST client wrapper for Coding Interview Round operations.
 */
import api from './api';

export async function generateCodingQuestions(sessionId) {
  const res = await api.post(`/interviews/${sessionId}/coding/generate`);
  return res.data;
}

export async function getCodingQuestions(sessionId) {
  const res = await api.get(`/interviews/${sessionId}/coding/questions`);
  return res.data;
}

export async function runCode(sessionId, questionId, language, sourceCode) {
  const res = await api.post(`/interviews/${sessionId}/coding/run`, {
    question_id: questionId,
    language,
    source_code: sourceCode,
  });
  return res.data;
}

export async function submitCode(sessionId, questionId, language, sourceCode) {
  const res = await api.post(`/interviews/${sessionId}/coding/submit`, {
    question_id: questionId,
    language,
    source_code: sourceCode,
  });
  return res.data;
}

export async function completeCodingRound(sessionId) {
  const res = await api.post(`/interviews/${sessionId}/coding/complete`);
  return res.data;
}

export async function getCodingReport(sessionId) {
  const res = await api.get(`/interviews/${sessionId}/coding/report`);
  return res.data;
}

/**
 * Returns the CURRENT active (unlocked, unanswered) coding question only.
 * The backend never exposes locked future questions.
 */
export async function getActiveQuestion(sessionId) {
  const res = await api.get(`/interviews/${sessionId}/coding/active`);
  return res.data;
}

/**
 * Manually unlocks the next coding question (e.g., when user clicks "Next Question").
 * Returns { status, message, question } — question is the newly unlocked one.
 */
export async function unlockNextQuestion(sessionId) {
  const res = await api.post(`/interviews/${sessionId}/coding/unlock-next`);
  return res.data;
}

/**
 * Returns { current, total } for the progress bar.
 * e.g. { current: 1, total: 2 } = "Question 1 of 2"
 */
export async function getCodingProgress(sessionId) {
  const res = await api.get(`/interviews/${sessionId}/coding/progress`);
  return res.data;
}

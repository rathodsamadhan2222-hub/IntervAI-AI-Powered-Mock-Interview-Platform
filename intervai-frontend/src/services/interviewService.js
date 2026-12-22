/**
 * interviewService.js
 *
 * All interview session lifecycle operations:
 *
 *   createSession   → POST /interviews/create
 *   getSession      → GET  /interviews/{id}
 *   getHistory      → GET  /interviews/history
 *   getNextQuestion → GET  /interviews/{id}/question
 *   submitAnswer    → POST /interviews/{id}/answer    (multipart/form-data)
 *   endSession      → POST /interviews/{id}/end
 *   getScores       → GET  /results/{id}
 *   getTranscript   → GET  /results/{id}/transcript
 *   downloadPDF     → GET  /results/{id}/pdf          (blob)
 *
 * Request / Response shapes (from backend schemas/interview.py):
 *
 *   CreateInterviewRequest : { domain, difficulty, question_count }
 *   CreateInterviewResponse: { session_id, domain, difficulty, question_count, status }
 *
 *   SessionResponse : { id, domain, difficulty, question_count, status, started_at }
 *
 *   QuestionResponse: { id, question_text, order_index, done }
 *     done=true signals all questions answered — call endSession() then navigate.
 *
 *   SubmitAnswerResponse:
 *     { transcript, ai_feedback, scores: { technical, communication, confidence, relevance, structure } }
 *
 *   HistoryResponse : { sessions: SessionSummary[] }
 *   SessionSummary  : { id, domain, difficulty, status, started_at, score?: float }
 *
 *   ScoresResponse  : { session_id, technical, communication, confidence, relevance, structure, overall, ai_feedback }
 *   TranscriptResponse: { questions: TranscriptQuestion[] }
 *   TranscriptQuestion: { question_text, transcript?, ai_feedback?, scores? }
 */

import api, { normaliseError } from './api';

// ─────────────────────────────────────────────────────────────────────────────
// Supported audio MIME types (checked at runtime for cross-browser safety)
// ─────────────────────────────────────────────────────────────────────────────
const AUDIO_MIME_TYPES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
];

export function getSupportedMimeType() {
  return AUDIO_MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

export function getMimeExtension(mimeType) {
  if (!mimeType) return '.webm';
  if (mimeType.includes('ogg')) return '.ogg';
  if (mimeType.includes('mp4')) return '.mp4';
  return '.webm';
}

// ─────────────────────────────────────────────────────────────────────────────
// createSession
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @param {{ domain: string, difficulty: 'easy'|'medium'|'hard', question_count: number }} opts
 * @returns {Promise<CreateInterviewResponse>}
 */
export async function createSession({ domain, difficulty, question_count }) {
  try {
    const res = await api.post('/interviews/create', { domain, difficulty, question_count });
    return res.data; // { session_id, domain, difficulty, question_count, status }
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getSession
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Loads session metadata on LiveInterview mount.
 *
 * @param {number|string} sessionId
 * @returns {Promise<SessionResponse>}
 */
export async function getSession(sessionId) {
  try {
    const res = await api.get(`/interviews/${sessionId}`);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getHistory
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Returns all sessions for the current user, newest first.
 * NOTE: backend registers /history BEFORE /{session_id} to avoid param clash.
 *
 * @returns {Promise<SessionSummary[]>}
 */
export async function getHistory() {
  try {
    const res = await api.get('/interviews/history');
    return res.data.sessions ?? [];
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getNextQuestion
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Returns the next unanswered question.
 * When done=true, all questions have been answered — the caller should
 * call endSession() and navigate to /results/:id.
 *
 * @param {number|string} sessionId
 * @returns {Promise<QuestionResponse>}
 */
export async function getNextQuestion(sessionId) {
  try {
    const res = await api.get(`/interviews/${sessionId}/question`);
    return res.data; // { id, question_text, order_index, done }
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// submitAnswer
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Sends the recorded audio blob to the backend.
 * Whisper transcribes it, GPT-4o scores it, backend returns per-question result.
 *
 * Content-Type MUST NOT be set manually — axios sets it automatically with the
 * correct multipart boundary when a FormData is passed.
 *
 * @param {number|string}  sessionId
 * @param {Blob}           audioBlob   — recorded audio (any supported MIME)
 * @param {number}         duration    — recorded seconds
 * @param {AbortSignal}   [signal]    — optional AbortController.signal for cleanup
 * @returns {Promise<SubmitAnswerResponse>}
 */
export async function submitAnswer(sessionId, audioBlob, duration, signal) {
  const mimeType = audioBlob.type || getSupportedMimeType();
  const ext = getMimeExtension(mimeType);

  const fd = new FormData();
  fd.append('audio', audioBlob, `answer${ext}`);
  fd.append('duration', duration ? String(Math.round(duration)) : '0');

  try {
    const res = await api.post(
      `/interviews/${sessionId}/answer`,
      fd,
      {
        signal,
        headers: { 'Content-Type': undefined }, // ← THIS IS THE NEW LINE — overrides the JSON default so the browser sets multipart/form-data automatically
      },
    );
    return res.data; // { transcript, ai_feedback, scores }
  } catch (err) {
    if (err.name === 'CanceledError' || err.name === 'AbortError') {
      throw err; // let caller handle cancellation silently
    }
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// updateSessionAnalytics
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Updates current session analytics logs during the interview.
 *
 * @param {number|string} sessionId
 * @param {object}        analytics
 * @returns {Promise<any>}
 */
export async function updateSessionAnalytics(sessionId, analytics) {
  try {
    const res = await api.post(`/interviews/${sessionId}/analytics`, analytics);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}


// ─────────────────────────────────────────────────────────────────────────────
// endSession
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Aggregates all answer scores, writes the Score row, updates UserProgress.
 * Safe to call on an already-completed session — backend returns gracefully.
 *
 * @param {number|string} sessionId
 * @returns {Promise<{ message: string, session_id: number }>}
 */
export async function endSession(sessionId) {
  try {
    const res = await api.post(`/interviews/${sessionId}/end`);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getScores
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @param {number|string} sessionId
 * @returns {Promise<ScoresResponse>}
 */
export async function getScores(sessionId) {
  try {
    const res = await api.get(`/results/${sessionId}`);
    return res.data;
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// getTranscript
// ─────────────────────────────────────────────────────────────────────────────
/**
 * @param {number|string} sessionId
 * @returns {Promise<TranscriptQuestion[]>}
 */
export async function getTranscript(sessionId) {
  try {
    const res = await api.get(`/results/${sessionId}/transcript`);
    return res.data.questions ?? [];
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// downloadPDF
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Downloads the PDF report and triggers a browser file save dialog.
 * Returns void — side-effect only.
 *
 * @param {number|string} sessionId
 */
export async function downloadPDF(sessionId) {
  try {
    const res = await api.get(`/results/${sessionId}/pdf`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(
      new Blob([res.data], { type: 'application/pdf' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `interview-report-${sessionId}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  } catch (err) {
    throw normaliseError(err);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────────────────
/**
 * Returns true when a session's score is valid (i.e. session is completed and
 * at least one question was answered).
 *
 * @param {ScoresResponse|null} scores
 * @returns {boolean}
 */
export function hasValidScores(scores) {
  return Boolean(scores && scores.overall > 0);
}

/**
 * Builds the radar chart data array from a ScoresResponse.
 *
 * @param {ScoresResponse} scores
 * @returns {{ subject: string, value: number, fullMark: number }[]}
 */
export function buildRadarData(scores) {
  if (!hasValidScores(scores)) return [];
  return [
    { subject: 'Technical', value: scores.technical, fullMark: 10 },
    { subject: 'Communication', value: scores.communication, fullMark: 10 },
    { subject: 'Confidence', value: scores.confidence, fullMark: 10 },
    { subject: 'Relevance', value: scores.relevance, fullMark: 10 },
    { subject: 'Structure', value: scores.structure, fullMark: 10 },
  ];
}

/**
 * Converts a session history array into recharts BarChart data.
 * Takes the last N sessions, newest-first.
 *
 * @param {SessionSummary[]} sessions
 * @param {number}           [limit=7]
 * @returns {{ name: string, score: number, domain: string }[]}
 */
export function buildHistoryChartData(sessions, limit = 7) {
  return sessions
    .slice(-limit)
    .map((s, i) => ({
      name: `S${i + 1}`,
      score: s.score != null ? Number(Number(s.score).toFixed(1)) : 0,
      domain: s.domain,
    }));
}

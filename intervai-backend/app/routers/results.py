from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io
import json
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.interview import InterviewSession, Score
from app.models.evaluation import Evaluation
from app.schemas.interview import (
    ScoresResponse, TranscriptResponse, TranscriptQuestion, AnswerScores,
    SessionEvaluationsResponse, QuestionEvaluation,
)
from app.services.pdf_service import generate_pdf_report

router = APIRouter(prefix="/results", tags=["results"])


def _get_session_or_404(session_id: int, user_id: int, db: Session) -> InterviewSession:
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == user_id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


@router.get("/{session_id}", response_model=ScoresResponse)
def get_scores(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = _get_session_or_404(session_id, current_user.id, db)
    score = db.query(Score).filter(Score.session_id == session_id).first()

    analytics = {
        "total_duration_sec": session.total_duration_sec,
        "time_spent_sec": session.time_spent_sec,
        "average_time_per_question": session.average_time_per_question,
        "coding_time_sec": session.coding_time_sec,
        "speaking_time_sec": session.speaking_time_sec,
        "thinking_time_sec": session.thinking_time_sec,
        "idle_time_sec": session.idle_time_sec,
        "camera_active_sec": session.camera_active_sec,
        "fullscreen_active_sec": session.fullscreen_active_sec,
        "tab_switch_count": session.tab_switch_count,
        "warning_count": session.warning_count,
    }

    if not score:
        # Return zeroed scores if session not yet ended
        return ScoresResponse(
            session_id=session_id,
            technical=0, communication=0, confidence=0, relevance=0, structure=0,
            overall=0, ai_feedback="Session not yet completed.",
            **analytics
        )

    return ScoresResponse(
        session_id=session_id,
        technical=score.technical,
        communication=score.communication,
        confidence=score.confidence,
        relevance=score.relevance,
        structure=score.structure,
        overall=score.overall,
        ai_feedback=score.ai_feedback,
        **analytics
    )


@router.get("/{session_id}/transcript", response_model=TranscriptResponse)
def get_transcript(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = _get_session_or_404(session_id, current_user.id, db)
    questions_data = []

    for q in session.questions:
        answer = q.answer
        scores = None
        if answer is not None:
            scores = AnswerScores(
                technical=answer.score_technical or 0.0,
                communication=answer.score_communication or 0.0,
                confidence=answer.score_confidence or 0.0,
                relevance=answer.score_relevance or 0.0,
                structure=answer.score_structure or 0.0,
            )
        questions_data.append(TranscriptQuestion(
            question_text=q.question_text,
            transcript=answer.transcript if answer is not None else None,
            ai_feedback=answer.ai_feedback if answer is not None else None,
            scores=scores,
            time_spent_sec=answer.time_spent_sec if answer is not None else None,
        ))

    return TranscriptResponse(questions=questions_data)


@router.get("/{session_id}/pdf")
def download_pdf(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = _get_session_or_404(session_id, current_user.id, db)
    score = db.query(Score).filter(Score.session_id == session_id).first()

    questions_data = []
    for q in session.questions:
        answer = q.answer
        questions_data.append({
            "question_text": q.question_text,
            "transcript": answer.transcript if answer else None,
            "ai_feedback": answer.ai_feedback if answer else None,
        })

    pdf_bytes = generate_pdf_report(session, score, questions_data)

    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=interview-report-{session_id}.pdf"},
    )


@router.get("/{session_id}/evaluations", response_model=SessionEvaluationsResponse)
def get_evaluations(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Returns all per-question AI evaluations for a session.
    Used by the Results page Evaluations tab.
    """
    session = _get_session_or_404(session_id, current_user.id, db)

    questions_data = []
    skill_totals = {
        "technical_accuracy"    : [],
        "problem_solving"       : [],
        "answer_structure"      : [],
        "real_world_knowledge"  : [],
    }

    def safe_json_list(text: str) -> list:
        try:
            parsed = json.loads(text or "[]")
            return parsed if isinstance(parsed, list) else []
        except Exception:
            return []

    for q in session.questions:
        answer = q.answer
        if not answer or not answer.evaluation:
            continue

        ev = answer.evaluation
        skill_totals["technical_accuracy"].append(ev.technical_accuracy or 0)
        skill_totals["problem_solving"].append(ev.problem_solving or 0)
        skill_totals["answer_structure"].append(ev.answer_structure or 0)
        skill_totals["real_world_knowledge"].append(ev.real_world_knowledge or 0)

        questions_data.append(QuestionEvaluation(
            evaluation_status     = getattr(ev, "evaluation_status", "SUCCESS") or "SUCCESS",
            reason                = getattr(ev, "reason", None),
            question_text         = q.question_text,
            order_index           = q.order_index,
            transcript            = answer.transcript,
            time_spent_sec        = answer.time_spent_sec,
            expected_answer_time  = q.expected_answer_time,
            answer_classification  = ev.answer_classification or "PARTIALLY_CORRECT",
            concept_coverage      = ev.concept_coverage or 0,
            expected_concepts     = safe_json_list(ev.expected_concepts),
            covered_concepts      = safe_json_list(ev.covered_concepts),
            missing_concepts      = safe_json_list(ev.missing_concepts),
            incorrect_concepts    = safe_json_list(ev.incorrect_concepts),
            extra_useful_concepts = safe_json_list(getattr(ev, "extra_useful_concepts", "[]")),
            technical_accuracy    = ev.technical_accuracy or 0.0,
            problem_solving       = ev.problem_solving or 0.0,
            answer_structure      = ev.answer_structure or 0.0,
            real_world_knowledge  = ev.real_world_knowledge or 0.0,
            overall_score         = ev.overall_score or 0.0,
            grade                 = ev.grade or "F",
            technical_score       = ev.technical_score or 0.0,
            problem_solving_score = ev.problem_solving_score or 0.0,
            communication_score   = ev.communication_score or 0.0,
            confidence_score      = ev.confidence_score or 0.0,
            structure_score       = ev.structure_score or 0.0,
            real_world_score      = ev.real_world_score or 0.0,
            strengths             = safe_json_list(ev.strengths),
            weaknesses            = safe_json_list(ev.weaknesses),
            missing_topics         = safe_json_list(ev.missing_topics),
            improvements          = safe_json_list(ev.improvements),
            ideal_answer          = ev.ideal_answer or "",
            similarity_percentage = ev.similarity_percentage or 0.0,
            follow_up_question     = ev.follow_up_question or "",
            follow_up_questions    = safe_json_list(ev.follow_up_questions),
            interviewer_comment   = ev.interviewer_comment or "",
            hiring_recommendation  = ev.hiring_recommendation or "Lean Hire",
        ))

    # ── Aggregate stats ────────────────────────────────────────────────────────
    if questions_data:
        avg_score  = round(sum(q.overall_score for q in questions_data) / len(questions_data), 2)
        # Best/weakest skill by average across answered questions
        skill_avgs = {
            k: round(sum(v) / len(v), 2) if v else 0.0
            for k, v in skill_totals.items()
        }
        skill_labels = {
            "technical_accuracy"    : "Technical Accuracy",
            "problem_solving"       : "Problem Solving",
            "answer_structure"      : "Answer Structure",
            "real_world_knowledge"  : "Real-world Knowledge",
        }
        best_key    = max(skill_avgs, key=skill_avgs.get)
        weakest_key = min(skill_avgs, key=skill_avgs.get)
        best_skill    = skill_labels[best_key]
        weakest_skill = skill_labels[weakest_key]
    else:
        avg_score     = 0.0
        best_skill    = "N/A"
        weakest_skill = "N/A"

    # Assign final grade from average
    from app.services.evaluation_service import _assign_grade
    final_grade = _assign_grade(avg_score)

    return SessionEvaluationsResponse(
        session_id    = session_id,
        questions     = questions_data,
        average_score = avg_score,
        final_grade   = final_grade,
        best_skill    = best_skill,
        weakest_skill = weakest_skill,
    )

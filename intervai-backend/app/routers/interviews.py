import os
import uuid
import json
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.core.config   import settings
from app.models.user   import User
from app.models.interview import InterviewSession, Question, Answer, Score, UserProgress
from app.schemas.interview import (
    CreateInterviewRequest, CreateInterviewResponse,
    SessionResponse, QuestionResponse,
    SubmitAnswerResponse, AnswerScores,
    HistoryResponse, SessionSummary,
    EvaluationResult, AnalyticsUpdateRequest,
)
from app.services.ai_service import (
    generate_questions, score_answer, generate_session_feedback, validate_question_data,
)
from app.services import evaluation_service

router = APIRouter(prefix="/interviews", tags=["interviews"])


# ─────────────────────────────────────────────────────────────────────────────
# POST /interviews/create
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/create", response_model=CreateInterviewResponse)
def create_interview(
    data        : CreateInterviewRequest,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    duration_sec = 3600
    if data.domain == "hr":
        duration_sec = 25 * 60
    elif data.domain == "resume":
        duration_sec = 45 * 60
    elif data.domain in ["dsa", "web", "system_design", "dbms", "os"]:
        duration_sec = 60 * 60
    else:
        duration_sec = 90 * 60

    session = InterviewSession(
        user_id       = current_user.id,
        domain        = data.domain,
        difficulty    = data.difficulty,
        question_count= data.question_count,
        total_duration_sec = duration_sec,
        status        = "active",
    )
    db.add(session)
    db.commit()
    db.refresh(session)

    generated_questions = generate_questions(data.domain, data.difficulty, data.question_count)
    for i, q_raw in enumerate(generated_questions, 1):
        # Enforce validation (Step 2)
        q_data = validate_question_data(q_raw, i, default_difficulty=data.difficulty)
        
        # Save validated data directly to MySQL
        db.add(Question(
            session_id            = session.id,
            question_text         = q_data["question_text"],
            order_index           = i,
            is_answered           = False,
            reference_answer      = q_data["reference_answer"],
            key_concepts          = json.dumps(q_data["key_concepts"]),
            expected_keywords     = json.dumps(q_data["expected_keywords"]),
            difficulty            = q_data["difficulty"],
            topic                 = q_data["topic"],
            expected_answer_time  = q_data["expected_answer_time"],
        ))
        # Print Creation Success Logs (Step 11)
        print(f"[Interview Creation] Question {i} Saved Successfully.")
    db.commit()

    return CreateInterviewResponse(
        session_id    = session.id,
        domain        = session.domain,
        difficulty    = session.difficulty,
        question_count= session.question_count,
        status        = session.status,
    )


# ─────────────────────────────────────────────────────────────────────────────
# GET /interviews/history   (MUST be before /{session_id})
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/history", response_model=HistoryResponse)
def get_history(
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    sessions = (
        db.query(InterviewSession)
        .filter(InterviewSession.user_id == current_user.id)
        .order_by(InterviewSession.started_at.desc())
        .all()
    )
    return HistoryResponse(sessions=[
        SessionSummary(
            id         = s.id,
            domain     = s.domain,
            difficulty = s.difficulty,
            status     = s.status,
            started_at = s.started_at,
            score      = round(s.score.overall, 2) if s.score else None,
        )
        for s in sessions
    ])


# ─────────────────────────────────────────────────────────────────────────────
# GET /interviews/{session_id}
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/{session_id}", response_model=SessionResponse)
def get_session(
    session_id  : int,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session


# ─────────────────────────────────────────────────────────────────────────────
# POST /interviews/{session_id}/analytics
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/{session_id}/analytics")
def update_session_analytics(
    session_id  : int,
    data        : AnalyticsUpdateRequest,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
        
    session.time_spent_sec = data.time_spent_sec
    if data.average_time_per_question is not None:
        session.average_time_per_question = data.average_time_per_question
    if data.coding_time_sec is not None:
        session.coding_time_sec = data.coding_time_sec
    if data.speaking_time_sec is not None:
        session.speaking_time_sec = data.speaking_time_sec
    if data.thinking_time_sec is not None:
        session.thinking_time_sec = data.thinking_time_sec
    if data.idle_time_sec is not None:
        session.idle_time_sec = data.idle_time_sec
    if data.camera_active_sec is not None:
        session.camera_active_sec = data.camera_active_sec
    if data.fullscreen_active_sec is not None:
        session.fullscreen_active_sec = data.fullscreen_active_sec
    if data.tab_switch_count is not None:
        session.tab_switch_count = data.tab_switch_count
    if data.warning_count is not None:
        session.warning_count = data.warning_count
        
    db.commit()
    return {"status": "success"}


# ─────────────────────────────────────────────────────────────────────────────
# GET /interviews/{session_id}/question
# ─────────────────────────────────────────────────────────────────────────────
@router.get("/{session_id}/question", response_model=QuestionResponse)
def get_next_question(
    session_id  : int,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    question = (
        db.query(Question)
        .filter(
            Question.session_id  == session_id,
            Question.is_answered == False,
        )
        .order_by(Question.order_index)
        .first()
    )

    if not question:
        return QuestionResponse(
            id            = 0,
            question_text = "",
            order_index   = session.question_count,
            done          = True,
        )

    return QuestionResponse(
        id            = question.id,
        question_text = question.question_text,
        order_index   = question.order_index,
        topic         = question.topic,
        expected_answer_time = question.expected_answer_time,
        difficulty    = question.difficulty,
        done          = False,
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /interviews/{session_id}/answer-text   ← primary endpoint
# Accepts transcript as JSON text (from Web Speech API in browser)
# Scores with GPT-4o via OpenRouter — no Whisper / no audio file needed
# ─────────────────────────────────────────────────────────────────────────────
class TextAnswerRequest(BaseModel):
    transcript: str
    duration  : int = 0


@router.post("/{session_id}/answer-text", response_model=SubmitAnswerResponse)
def submit_answer_text(
    session_id  : int,
    data        : TextAnswerRequest,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Session already completed")

    question = (
        db.query(Question)
        .filter(
            Question.session_id  == session_id,
            Question.is_answered == False,
        )
        .order_by(Question.order_index)
        .first()
    )
    if not question:
        raise HTTPException(status_code=400, detail="No pending question")

    print(f"[SCORE] Q: {question.question_text[:60]}...")
    print(f"[SCORE] Transcript ({len(data.transcript)} chars): {data.transcript[:80]}...")

    try:
        result = score_answer(question.question_text, data.transcript, session.domain)
    except Exception as e:
        print(f"[SCORE] ERROR in score_answer: {type(e).__name__}: {e}")
        raise HTTPException(status_code=500, detail=f"AI scoring failed: {str(e)}")

    answer = Answer(
        question_id         = question.id,
        transcript          = result["transcript"],
        audio_path          = "",
        duration_sec        = data.duration,
        time_spent_sec      = data.duration,
        ai_feedback         = result["ai_feedback"],
        score_technical     = result["scores"]["technical"],
        score_communication = result["scores"]["communication"],
        score_confidence    = result["scores"]["confidence"],
        score_relevance     = result["scores"]["relevance"],
        score_structure     = result["scores"]["structure"],
    )
    db.add(answer)
    question.is_answered = True
    db.commit()
    db.refresh(answer)

    print(f"[SCORE] Result: {result['scores']}")

    # ── Gemini evaluation (non-blocking — failures return None) ───────────────
    evaluation_data = None
    try:
        evaluation_data = evaluation_service.evaluate(
            question    = question.question_text,
            transcript  = result["transcript"],
            domain      = session.domain,
            difficulty  = session.difficulty,
            session_id  = session.id,
            question_id = question.id,
            answer_id   = answer.id,
            db          = db,
        )
        print(f"[EVAL] Score: {evaluation_data['overall_score']}/100 ({evaluation_data['grade']})")
    except Exception as e:
        print(f"[EVAL] ERROR (non-fatal): {type(e).__name__}: {e}")

    eval_response = None
    if evaluation_data:
        try:
            eval_response = EvaluationResult(**evaluation_data)
        except Exception:
            pass

    return SubmitAnswerResponse(
        transcript  = result["transcript"],
        ai_feedback = result["ai_feedback"],
        scores      = AnswerScores(**result["scores"]),
        evaluation  = eval_response,
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /interviews/{session_id}/answer   ← kept for backward compatibility
# Now also accepts transcript as form field (fallback)
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/{session_id}/answer", response_model=SubmitAnswerResponse)
async def submit_answer(
    session_id  : int,
    audio       : UploadFile = File(default=None),
    duration    : str        = Form(default="0"),
    transcript  : str        = Form(default=""),
    db          : Session    = Depends(get_db),
    current_user: User       = Depends(get_current_user),
):
    """Backward-compatible endpoint. Prefers transcript form field if provided."""
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status == "completed":
        raise HTTPException(status_code=400, detail="Session already completed")

    question = (
        db.query(Question)
        .filter(
            Question.session_id  == session_id,
            Question.is_answered == False,
        )
        .order_by(Question.order_index)
        .first()
    )
    if not question:
        raise HTTPException(status_code=400, detail="No pending question")

    # Use transcript form field if provided, else empty
    final_transcript = transcript.strip() if transcript else ""
    result = score_answer(question.question_text, final_transcript, session.domain)

    duration_int = 0
    try:
        duration_int = int(float(duration)) if duration else 0
    except (ValueError, TypeError):
        duration_int = 0

    answer = Answer(
        question_id         = question.id,
        transcript          = result["transcript"],
        audio_path          = "",
        duration_sec        = duration_int,
        ai_feedback         = result["ai_feedback"],
        score_technical     = result["scores"]["technical"],
        score_communication = result["scores"]["communication"],
        score_confidence    = result["scores"]["confidence"],
        score_relevance     = result["scores"]["relevance"],
        score_structure     = result["scores"]["structure"],
    )
    db.add(answer)
    question.is_answered = True
    db.commit()
    db.refresh(answer)

    # ── Gemini evaluation (non-blocking) ──────────────────────────────────────
    evaluation_data = None
    try:
        evaluation_data = evaluation_service.evaluate(
            question    = question.question_text,
            transcript  = result["transcript"],
            domain      = session.domain,
            session_id  = session.id,
            question_id = question.id,
            answer_id   = answer.id,
            db          = db,
        )
    except Exception as e:
        print(f"[EVAL] ERROR (non-fatal): {type(e).__name__}: {e}")

    eval_response = None
    if evaluation_data:
        try:
            eval_response = EvaluationResult(**evaluation_data)
        except Exception:
            pass

    return SubmitAnswerResponse(
        transcript  = result["transcript"],
        ai_feedback = result["ai_feedback"],
        scores      = AnswerScores(**result["scores"]),
        evaluation  = eval_response,
    )


# ─────────────────────────────────────────────────────────────────────────────
# POST /interviews/{session_id}/end
# ─────────────────────────────────────────────────────────────────────────────
@router.post("/{session_id}/end")
def end_session(
    session_id  : int,
    db          : Session = Depends(get_db),
    current_user: User    = Depends(get_current_user),
):
    session = db.query(InterviewSession).filter(
        InterviewSession.id      == session_id,
        InterviewSession.user_id == current_user.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status == "completed":
        return {"message": "Session already completed", "session_id": session_id}

    answered = [q.answer for q in session.questions if q.is_answered and q.answer]

    if answered:
        n    = len(answered)
        avg  = lambda f: sum(getattr(a, f) for a in answered) / n
        tech = avg("score_technical")
        comm = avg("score_communication")
        conf = avg("score_confidence")
        rel  = avg("score_relevance")
        stru = avg("score_structure")
        overall = round((tech + comm + conf + rel + stru) / 5, 2)

        feedback = generate_session_feedback(
            session.domain,
            {"technical": tech, "communication": comm,
             "confidence": conf, "relevance": rel, "structure": stru},
        )

        score = db.query(Score).filter(Score.session_id == session_id).first()
        if not score:
            score = Score(session_id=session_id)
            db.add(score)
        score.technical     = round(tech, 2)
        score.communication = round(comm, 2)
        score.confidence    = round(conf, 2)
        score.relevance     = round(rel,  2)
        score.structure     = round(stru, 2)
        score.overall       = overall
        score.ai_feedback   = feedback

        progress = db.query(UserProgress).filter(
            UserProgress.user_id == current_user.id,
            UserProgress.domain  == session.domain,
        ).first()
        if not progress:
            progress = UserProgress(
                user_id       = current_user.id,
                domain        = session.domain,
                sessions_count= 0,
                avg_overall   = 0,
            )
            db.add(progress)

        new_count            = progress.sessions_count + 1
        progress.avg_overall = round(
            ((progress.avg_overall * progress.sessions_count) + overall) / new_count, 2
        )
        progress.sessions_count = new_count
        progress.last_attempt   = datetime.utcnow()

    session.status   = "completed"
    session.ended_at = datetime.utcnow()
    db.commit()

    return {"message": "Session ended", "session_id": session_id}
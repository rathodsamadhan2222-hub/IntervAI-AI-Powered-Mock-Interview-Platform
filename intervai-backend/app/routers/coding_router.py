"""
coding_router.py — REST API router for the Coding Interview Round.
"""

import json
from datetime import datetime
from typing import List, Dict, Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.interview import InterviewSession
from app.models.coding import CodingQuestion, CodingTestCase, CodingSubmission, CodingEvaluation, CodingReport
from app.services.coding_ai_service import generate_coding_questions
from app.services.coding_sandbox import run_test_cases
from app.services.coding_evaluation_service import evaluate_coding_submission, _assign_grade

router = APIRouter(prefix="/interviews", tags=["coding"])


# ─── Pydantic Request/Response Schemas ────────────────────────────────────────

class CodingTestCaseResponse(BaseModel):
    id: int
    input: str
    expected_output: str
    is_hidden: bool

class CodingQuestionResponse(BaseModel):
    id: int
    session_id: int
    title: str
    description: str
    difficulty: str
    constraints: List[str]
    starter_code: Dict[str, str]
    expected_time_complexity: str
    expected_space_complexity: str

class RunCodeRequest(BaseModel):
    question_id: int
    language: str
    source_code: str

class SubmitCodeRequest(BaseModel):
    question_id: int
    language: str
    source_code: str

class RunTestCaseResult(BaseModel):
    test_case_id: int
    input: str
    expected_output: str
    actual_output: str
    status: str  # PASSED | FAILED | COMPILE_ERROR | RUNTIME_ERROR | TIMEOUT | BLOCKED
    error_message: str
    execution_time: float
    is_hidden: bool

class RunCodeResponse(BaseModel):
    success: bool
    blocked: bool
    results: List[RunTestCaseResult]

class CodingEvaluationResponse(BaseModel):
    id: int
    submission_id: int
    test_case_score: float
    complexity_score: float
    code_quality_score: float
    overall_score: float
    grade: str
    time_complexity: str
    space_complexity: str
    optimization_suggestions: str
    feedback: str

class CodingSubmissionResponse(BaseModel):
    id: int
    session_id: int
    question_id: int
    language: str
    source_code: str
    execution_time: float
    test_cases_passed: int
    total_test_cases: int
    submitted_at: datetime
    evaluation: Optional[CodingEvaluationResponse] = None
    next_question: Optional[CodingQuestionResponse] = None  # Populated when next question is unlocked

class CodingReportResponse(BaseModel):
    id: int
    session_id: int
    overall_coding_score: float
    final_grade: str
    summary_feedback: str
    created_at: datetime

# Detailed Question display inside final report containing optimal solution
class ReportQuestionDetail(BaseModel):
    id: int
    title: str
    description: str
    difficulty: str
    optimal_solution: Dict[str, str]
    expected_time_complexity: str
    expected_space_complexity: str
    submission: Optional[CodingSubmissionResponse] = None

class CodingFullReportResponse(BaseModel):
    report: CodingReportResponse
    questions: List[ReportQuestionDetail]


# ─── Helper Functions ─────────────────────────────────────────────────────────

def _get_session_or_404(session_id: int, user_id: int, db: Session) -> InterviewSession:
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == user_id
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Interview session not found")
    return session


# ─── API Routes ───────────────────────────────────────────────────────────────

from app.core.config import settings

@router.post("/{session_id}/coding/generate", response_model=Dict[str, str])
def generate_questions_for_session(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Generates exactly CODING_QUESTION_COUNT (2) coding questions (Medium and Medium/Hard) for the session."""
    session = _get_session_or_404(session_id, current_user.id, db)
    
    # Check if questions already exist to prevent duplicate generation
    existing_questions = db.query(CodingQuestion).filter(CodingQuestion.session_id == session.id).all()
    if existing_questions:
        return {"status": "success", "message": "Coding questions already generated for this session"}

    print(f"Generating coding questions for session {session.id} ({session.domain})...")
    
    if session.domain == "resume":
        from app.models.resume import Resume
        from app.services.coding_ai_service import generate_resume_coding_questions
        resume = db.query(Resume).filter(Resume.user_id == current_user.id).first()
        if resume and resume.profile:
            pref_lang = resume.profile.coding_language
            skills = [s.name for s in resume.profile.skills]
            raw_questions = generate_resume_coding_questions(pref_lang, skills, session.difficulty)
        else:
            raw_questions = generate_coding_questions(session.domain, session.difficulty)
    else:
        raw_questions = generate_coding_questions(session.domain, session.difficulty)

    # Strictly cap at configured CODING_QUESTION_COUNT (2) questions
    raw_questions = raw_questions[:settings.CODING_QUESTION_COUNT]
    
    for idx, q_data in enumerate(raw_questions):
        # First question (idx=0) starts unlocked; all others start locked
        cq = CodingQuestion(
            session_id                = session.id,
            title                     = q_data["title"],
            description               = q_data["description"],
            difficulty                = q_data["difficulty"],
            constraints               = json.dumps(q_data["constraints"]),
            starter_code              = json.dumps(q_data["starter_codes"]),
            harness_code              = json.dumps(q_data["harnesses"]),
            expected_time_complexity  = q_data["expected_time_complexity"],
            expected_space_complexity = q_data["expected_space_complexity"],
            optimal_solution          = json.dumps(q_data["optimal_solutions"]),
            order_index               = idx,
            unlocked                  = (idx == 0),  # Only Question 1 is unlocked at start
        )
        db.add(cq)
        db.commit()
        db.refresh(cq)
        
        # Create associated CodingTestCases
        for tc in q_data["test_cases"]:
            db_tc = CodingTestCase(
                question_id     = cq.id,
                input           = tc["input"],
                expected_output = tc["expected_output"],
                is_hidden       = tc.get("is_hidden", True)
            )
            db.add(db_tc)
        db.commit()

    return {"status": "success", "message": "Successfully generated coding questions for session"}


@router.get("/{session_id}/coding/active", response_model=CodingQuestionResponse)
def get_active_coding_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns the current active (unlocked, unanswered) coding question only.
    Never exposes locked future questions. Behaves like LeetCode/HackerRank."""
    session = _get_session_or_404(session_id, current_user.id, db)

    # Get all unlocked questions ordered by position
    unlocked_questions = (
        db.query(CodingQuestion)
        .filter(CodingQuestion.session_id == session.id, CodingQuestion.unlocked == True)
        .order_by(CodingQuestion.order_index)
        .all()
    )

    if not unlocked_questions:
        raise HTTPException(status_code=404, detail="No active coding question found. Generate questions first.")

    # Find the first unlocked question that hasn't had a submission yet
    for q in unlocked_questions:
        existing_sub = db.query(CodingSubmission).filter(
            CodingSubmission.session_id == session.id,
            CodingSubmission.question_id == q.id
        ).first()
        if not existing_sub:
            # This is the current active question
            return CodingQuestionResponse(
                id                        = q.id,
                session_id                = q.session_id,
                title                     = q.title,
                description               = q.description,
                difficulty                = q.difficulty,
                constraints               = json.loads(q.constraints or "[]"),
                starter_code              = json.loads(q.starter_code or "{}"),
                expected_time_complexity  = q.expected_time_complexity,
                expected_space_complexity = q.expected_space_complexity
            )

    # All unlocked questions have been submitted — return the last one
    last_q = unlocked_questions[-1]
    return CodingQuestionResponse(
        id                        = last_q.id,
        session_id                = last_q.session_id,
        title                     = last_q.title,
        description               = last_q.description,
        difficulty                = last_q.difficulty,
        constraints               = json.loads(last_q.constraints or "[]"),
        starter_code              = json.loads(last_q.starter_code or "{}"),
        expected_time_complexity  = last_q.expected_time_complexity,
        expected_space_complexity = last_q.expected_space_complexity
    )


@router.post("/{session_id}/coding/unlock-next", response_model=Dict[str, Any])
def unlock_next_question(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Unlocks the next locked coding question for this session.
    Called after a submission is made or when the candidate clicks 'Next Question'."""
    session = _get_session_or_404(session_id, current_user.id, db)

    # Find next locked question in order
    next_locked = (
        db.query(CodingQuestion)
        .filter(CodingQuestion.session_id == session.id, CodingQuestion.unlocked == False)
        .order_by(CodingQuestion.order_index)
        .first()
    )

    if not next_locked:
        return {"status": "no_more_questions", "message": "All questions are already unlocked.", "question": None}

    next_locked.unlocked = True
    db.commit()
    db.refresh(next_locked)

    return {
        "status": "unlocked",
        "message": f"Question '{next_locked.title}' is now available.",
        "question": CodingQuestionResponse(
            id                        = next_locked.id,
            session_id                = next_locked.session_id,
            title                     = next_locked.title,
            description               = next_locked.description,
            difficulty                = next_locked.difficulty,
            constraints               = json.loads(next_locked.constraints or "[]"),
            starter_code              = json.loads(next_locked.starter_code or "{}"),
            expected_time_complexity  = next_locked.expected_time_complexity,
            expected_space_complexity = next_locked.expected_space_complexity
        ).dict()
    }


@router.get("/{session_id}/coding/progress", response_model=Dict[str, int])
def get_coding_progress(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns the current question number and total, for the progress bar."""
    session = _get_session_or_404(session_id, current_user.id, db)

    total = db.query(CodingQuestion).filter(CodingQuestion.session_id == session.id).count()

    # Current = number of questions that have been submitted
    submitted_ids = [
        row.question_id for row in
        db.query(CodingSubmission.question_id)
        .filter(CodingSubmission.session_id == session.id)
        .all()
    ]
    current = len(submitted_ids) + 1  # 1-based
    current = min(current, total)  # Cap at total

    return {"current": current, "total": total}


@router.get("/{session_id}/coding/questions", response_model=List[CodingQuestionResponse])
def get_coding_questions(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns the coding questions for the session (excludes hidden test cases / ideal solution)."""
    session = _get_session_or_404(session_id, current_user.id, db)
    questions = db.query(CodingQuestion).filter(CodingQuestion.session_id == session.id).all()
    
    response_data = []
    for q in questions:
        response_data.append(CodingQuestionResponse(
            id                        = q.id,
            session_id                = q.session_id,
            title                     = q.title,
            description               = q.description,
            difficulty                = q.difficulty,
            constraints               = json.loads(q.constraints or "[]"),
            starter_code              = json.loads(q.starter_code or "{}"),
            expected_time_complexity  = q.expected_time_complexity,
            expected_space_complexity = q.expected_space_complexity
        ))
        
    return response_data


@router.post("/{session_id}/coding/run", response_model=RunCodeResponse)
def run_code_visible_testcases(
    session_id: int,
    payload: RunCodeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Compiles and runs code against visible (is_hidden = False) test cases."""
    session = _get_session_or_404(session_id, current_user.id, db)
    
    question = db.query(CodingQuestion).filter(
        CodingQuestion.id == payload.question_id,
        CodingQuestion.session_id == session.id
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    # Get only visible test cases
    visible_test_cases = db.query(CodingTestCase).filter(
        CodingTestCase.question_id == question.id,
        CodingTestCase.is_hidden == False
    ).all()
    
    tcs = [{"id": tc.id, "input": tc.input, "expected_output": tc.expected_output, "is_hidden": False} for tc in visible_test_cases]
    harnesses = json.loads(question.harness_code)
    harness = harnesses.get(payload.language.lower(), "")
    
    exec_res = run_test_cases(payload.source_code, payload.language, harness, tcs)
    return exec_res


@router.post("/{session_id}/coding/submit", response_model=CodingSubmissionResponse)
def submit_code_full_eval(
    session_id: int,
    payload: SubmitCodeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Compiles, runs against hidden test cases, and registers AI evaluation feedback."""
    session = _get_session_or_404(session_id, current_user.id, db)
    
    question = db.query(CodingQuestion).filter(
        CodingQuestion.id == payload.question_id,
        CodingQuestion.session_id == session.id
    ).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")
        
    # Get all test cases
    all_test_cases = db.query(CodingTestCase).filter(CodingTestCase.question_id == question.id).all()
    tcs = [{"id": tc.id, "input": tc.input, "expected_output": tc.expected_output, "is_hidden": tc.is_hidden} for tc in all_test_cases]
    harnesses = json.loads(question.harness_code)
    harness = harnesses.get(payload.language.lower(), "")
    
    exec_res = run_test_cases(payload.source_code, payload.language, harness, tcs)
    
    # Check for compilation errors (Stage 1 strict fail)
    compile_failed = any(r["status"] == "COMPILE_ERROR" for r in exec_res["results"])
    
    # Create submission record regardless of compile status to store history
    passed_cases = sum(1 for r in exec_res["results"] if r["status"] == "PASSED")
    total_cases = len(tcs)
    avg_exec_time = sum(r["execution_time"] for r in exec_res["results"]) / total_cases if total_cases > 0 else 0.0
    
    # Save CodingSubmission
    # Delete old submission for this question in this session (prefer latest solution submission)
    old_sub = db.query(CodingSubmission).filter(
        CodingSubmission.session_id == session.id,
        CodingSubmission.question_id == question.id
    ).first()
    if old_sub:
        db.delete(old_sub)
        db.commit()

    submission = CodingSubmission(
        session_id        = session.id,
        question_id       = question.id,
        language          = payload.language,
        source_code       = payload.source_code,
        execution_time    = avg_exec_time,
        test_cases_passed = passed_cases,
        total_test_cases  = total_cases
    )
    db.add(submission)
    db.commit()
    db.refresh(submission)
    
    # Perform evaluation
    print(f"Triggering Gemini coding evaluation for submission ID {submission.id}...")
    eval_dict = evaluate_coding_submission(submission.id, db)

    # ── Auto-unlock next question (Stage: Progressive Reveal) ───────────────────
    # Find the next locked question for this session and unlock it
    next_q_response = None
    next_locked = (
        db.query(CodingQuestion)
        .filter(CodingQuestion.session_id == session.id, CodingQuestion.unlocked == False)
        .order_by(CodingQuestion.order_index)
        .first()
    )
    if next_locked:
        next_locked.unlocked = True
        db.commit()
        db.refresh(next_locked)
        next_q_response = CodingQuestionResponse(
            id                        = next_locked.id,
            session_id                = next_locked.session_id,
            title                     = next_locked.title,
            description               = next_locked.description,
            difficulty                = next_locked.difficulty,
            constraints               = json.loads(next_locked.constraints or "[]"),
            starter_code              = json.loads(next_locked.starter_code or "{}"),
            expected_time_complexity  = next_locked.expected_time_complexity,
            expected_space_complexity = next_locked.expected_space_complexity
        )
    
    return CodingSubmissionResponse(
        id                = submission.id,
        session_id        = submission.session_id,
        question_id       = submission.question_id,
        language          = submission.language,
        source_code       = submission.source_code,
        execution_time    = submission.execution_time,
        test_cases_passed = submission.test_cases_passed,
        total_test_cases  = submission.total_test_cases,
        submitted_at      = submission.submitted_at,
        evaluation        = CodingEvaluationResponse(**eval_dict),
        next_question     = next_q_response
    )


@router.post("/{session_id}/coding/complete", response_model=CodingReportResponse)
def complete_coding_round(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Finalizes coding round, compiles overall score/grade, and marks InterviewSession completed."""
    session = _get_session_or_404(session_id, current_user.id, db)
    
    # Fetch questions and submissions
    questions = db.query(CodingQuestion).filter(CodingQuestion.session_id == session.id).all()
    if not questions:
        raise HTTPException(status_code=400, detail="No coding questions generated for this session")
        
    scores = []
    feedbacks = []
    
    for q in questions:
        sub = db.query(CodingSubmission).filter(
            CodingSubmission.session_id == session.id,
            CodingSubmission.question_id == q.id
        ).first()
        if sub and sub.evaluation:
            scores.append(sub.evaluation.overall_score)
            feedbacks.append(f"{q.title}: Passed {sub.test_cases_passed}/{sub.total_test_cases} test cases (Grade: {sub.evaluation.grade}). {sub.evaluation.feedback}")
        else:
            scores.append(0.0)
            feedbacks.append(f"{q.title}: No code submitted.")
            
    # Calculate average overall score
    avg_score = round(sum(scores) / len(scores), 2) if scores else 0.0
    final_grade = _assign_grade(avg_score)
    summary_feedback = "\n\n".join(feedbacks)
    
    # Save CodingReport
    old_report = db.query(CodingReport).filter(CodingReport.session_id == session.id).first()
    if old_report:
        db.delete(old_report)
        db.commit()

    report = CodingReport(
        session_id           = session.id,
        overall_coding_score = avg_score,
        final_grade          = final_grade,
        summary_feedback     = summary_feedback
    )
    db.add(report)
    
    # Mark Session Completed
    session.status = "completed"
    session.ended_at = datetime.utcnow()
    db.commit()
    db.refresh(report)
    
    return CodingReportResponse(
        id                   = report.id,
        session_id           = report.session_id,
        overall_coding_score = report.overall_coding_score,
        final_grade          = report.final_grade,
        summary_feedback     = report.summary_feedback,
        created_at           = report.created_at
    )


@router.get("/{session_id}/coding/report", response_model=CodingFullReportResponse)
def get_coding_full_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Returns the full coding round performance report (including ideal solutions)."""
    session = _get_session_or_404(session_id, current_user.id, db)
    
    report = db.query(CodingReport).filter(CodingReport.session_id == session.id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Coding report not found for this session. Make sure coding round is completed.")
        
    questions = db.query(CodingQuestion).filter(CodingQuestion.session_id == session.id).all()
    questions_detail = []
    
    for q in questions:
        sub = db.query(CodingSubmission).filter(
            CodingSubmission.session_id == session.id,
            CodingSubmission.question_id == q.id
        ).first()
        
        sub_resp = None
        if sub:
            eval_resp = None
            if sub.evaluation:
                eval_resp = CodingEvaluationResponse(
                    id                       = sub.evaluation.id,
                    submission_id            = sub.evaluation.submission_id,
                    test_case_score          = sub.evaluation.test_case_score,
                    complexity_score         = sub.evaluation.complexity_score,
                    code_quality_score       = sub.evaluation.code_quality_score,
                    overall_score            = sub.evaluation.overall_score,
                    grade                    = sub.evaluation.grade,
                    time_complexity          = sub.evaluation.time_complexity,
                    space_complexity         = sub.evaluation.space_complexity,
                    optimization_suggestions = sub.evaluation.optimization_suggestions,
                    feedback                 = sub.evaluation.feedback
                )
            
            sub_resp = CodingSubmissionResponse(
                id                = sub.id,
                session_id        = sub.session_id,
                question_id       = sub.question_id,
                language          = sub.language,
                source_code       = sub.source_code,
                execution_time    = sub.execution_time,
                test_cases_passed = sub.test_cases_passed,
                total_test_cases  = sub.total_test_cases,
                submitted_at      = sub.submitted_at,
                evaluation        = eval_resp
            )
            
        questions_detail.append(ReportQuestionDetail(
            id                        = q.id,
            title                     = q.title,
            description               = q.description,
            difficulty                = q.difficulty,
            optimal_solution          = json.loads(q.optimal_solution or "{}"),
            expected_time_complexity  = q.expected_time_complexity,
            expected_space_complexity = q.expected_space_complexity,
            submission                = sub_resp
        ))
        
    return CodingFullReportResponse(
        report = CodingReportResponse(
            id                   = report.id,
            session_id           = report.session_id,
            overall_coding_score = report.overall_coding_score,
            final_grade          = report.final_grade,
            summary_feedback     = report.summary_feedback,
            created_at           = report.created_at
        ),
        questions = questions_detail
    )

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.interview import InterviewSession, Score, UserProgress
from app.schemas.interview import ProfileResponse, UpdateProfileRequest, ProgressResponse, DomainProgress

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/profile", response_model=ProfileResponse)
def get_profile(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/profile", response_model=ProfileResponse)
def update_profile(
    data: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Check email uniqueness if changed
    if data.email != current_user.email:
        existing = db.query(User).filter(User.email == data.email, User.id != current_user.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use")

    current_user.name = data.name
    current_user.email = data.email
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/progress", response_model=ProgressResponse)
def get_progress(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # All completed sessions
    sessions = db.query(InterviewSession).filter(
        InterviewSession.user_id == current_user.id,
        InterviewSession.status == "completed",
    ).all()

    total_sessions = len(sessions)

    # Average overall score
    scores = [s.score.overall for s in sessions if s.score]
    avg_overall = round(sum(scores) / len(scores), 2) if scores else None

    # Best domain
    domain_progress_records = db.query(UserProgress).filter(
        UserProgress.user_id == current_user.id
    ).order_by(UserProgress.avg_overall.desc()).all()

    best_domain = domain_progress_records[0].domain if domain_progress_records else None

    # Streak: count consecutive days with at least one session
    streak = 0
    if sessions:
        session_dates = sorted(
            set(s.started_at.date() for s in sessions),
            reverse=True,
        )
        today = datetime.utcnow().date()
        check_date = today
        for d in session_dates:
            if d == check_date or d == check_date - timedelta(days=1):
                streak += 1
                check_date = d
            else:
                break

    # Domain breakdown
    domains = [
        DomainProgress(
            domain=p.domain,
            sessions_count=p.sessions_count,
            avg_overall=p.avg_overall,
        )
        for p in domain_progress_records
    ]

    return ProgressResponse(
        total_sessions=total_sessions,
        avg_overall=avg_overall,
        best_domain=best_domain,
        streak=streak,
        domains=domains,
    )

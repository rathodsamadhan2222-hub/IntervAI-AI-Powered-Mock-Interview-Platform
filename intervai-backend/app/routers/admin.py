from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date
from datetime import datetime, date
from typing import List
from app.core.database import get_db
from app.core.security import get_admin_user
from app.models.user import User
from app.models.interview import InterviewSession, Score
from app.schemas.interview import (
    AdminStatsResponse, AdminUsersResponse, AdminUserItem, HealthResponse, HealthService
)
from app.core.config import settings
import openai

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats", response_model=AdminStatsResponse)
def get_stats(
    db: Session = Depends(get_db),
    _=Depends(get_admin_user),
):
    total_users = db.query(func.count(User.id)).scalar()
    total_sessions = db.query(func.count(InterviewSession.id)).scalar()

    today = date.today()
    sessions_today = db.query(func.count(InterviewSession.id)).filter(
        func.date(InterviewSession.started_at) == today
    ).scalar()

    avg_score_row = db.query(func.avg(Score.overall)).scalar()
    avg_score = round(float(avg_score_row), 2) if avg_score_row else None

    # Domain distribution
    domain_rows = db.query(
        InterviewSession.domain,
        func.count(InterviewSession.id).label("cnt")
    ).group_by(InterviewSession.domain).all()
    domain_distribution = {r.domain: r.cnt for r in domain_rows}

    # Recent activity (last 10 events)
    recent_sessions = db.query(InterviewSession).order_by(
        InterviewSession.started_at.desc()
    ).limit(5).all()
    recent_users = db.query(User).order_by(User.created_at.desc()).limit(5).all()

    activity = []
    for s in recent_sessions:
        activity.append({
            "type": "session",
            "message": f"Interview session started: {s.domain} ({s.difficulty})",
            "timestamp": s.started_at.isoformat(),
        })
    for u in recent_users:
        activity.append({
            "type": "new_user",
            "message": f"New user registered: {u.name}",
            "timestamp": u.created_at.isoformat(),
        })
    activity.sort(key=lambda x: x["timestamp"], reverse=True)

    return AdminStatsResponse(
        total_users=total_users,
        total_sessions=total_sessions,
        sessions_today=sessions_today,
        avg_score=avg_score,
        domain_distribution=domain_distribution,
        recent_activity=activity[:10],
    )


@router.get("/users", response_model=AdminUsersResponse)
def get_users(
    db: Session = Depends(get_db),
    _=Depends(get_admin_user),
):
    users = db.query(User).order_by(User.created_at.desc()).all()
    result = []
    for u in users:
        session_count = db.query(func.count(InterviewSession.id)).filter(
            InterviewSession.user_id == u.id
        ).scalar()
        result.append(AdminUserItem(
            id=u.id,
            name=u.name,
            email=u.email,
            role=u.role,
            created_at=u.created_at,
            session_count=session_count,
        ))
    return AdminUsersResponse(users=result)


@router.get("/health", response_model=HealthResponse)
def get_health(
    db: Session = Depends(get_db),
    _=Depends(get_admin_user),
):
    # Check DB
    db_ok = True
    try:
        db.execute(__import__("sqlalchemy").text("SELECT 1"))
    except Exception:
        db_ok = False

    # Check OpenAI key exists
    openai_ok = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY.startswith("sk-"))

    all_ok = db_ok and openai_ok
    return HealthResponse(
        status="ok" if all_ok else "degraded",
        services=HealthService(
            api=True,
            database=db_ok,
            openai=openai_ok,
            whisper=openai_ok,
        ),
    )

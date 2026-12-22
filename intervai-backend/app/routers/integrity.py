from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.interview import InterviewSession
from app.models.integrity import IntegrityEvent, IntegrityReport
from app.schemas.integrity import IntegrityEventCreate, IntegrityReportResponse

router = APIRouter(prefix="/interviews", tags=["integrity"])

def _get_session_or_404(session_id: int, user_id: int, db: Session) -> InterviewSession:
    session = db.query(InterviewSession).filter(
        InterviewSession.id == session_id,
        InterviewSession.user_id == user_id
    ).first()
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Interview session not found or access denied"
        )
    return session

def _calculate_risk_level(score: int) -> str:
    if score >= 95:
        return "Excellent"
    elif score >= 85:
        return "Low Risk"
    elif score >= 70:
        return "Moderate Risk"
    elif score >= 50:
        return "High Risk"
    else:
        return "Very High Risk"

@router.post("/{session_id}/integrity/event")
def create_integrity_event(
    session_id: int,
    event_in: IntegrityEventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Logs an integrity warning event for the session and updates the integrity report score."""
    session = _get_session_or_404(session_id, current_user.id, db)

    # Resolve alternate fields
    event_type = event_in.event_type or event_in.event or "UNKNOWN"
    warning_issued = event_in.warning_issued
    if warning_issued is None:
        warning_issued = event_in.warningIssued if event_in.warningIssued is not None else False

    # Insert the event
    db_event = IntegrityEvent(
        session_id=session.id,
        event_type=event_type,
        severity=event_in.severity,
        penalty=event_in.penalty,
        confidence=event_in.confidence,
        warning_issued=warning_issued,
        description=event_in.description,
        metadata_json=event_in.metadata_json
    )
    db.add(db_event)
    db.commit()

    # Re-calculate score and warnings counts
    all_events = db.query(IntegrityEvent).filter(IntegrityEvent.session_id == session.id).all()
    total_penalty = sum(ev.penalty for ev in all_events)
    final_score = max(0, min(100, 100 - total_penalty))
    risk_level = _calculate_risk_level(final_score)
    
    # Total warnings is the count of events where a popup was actually shown to candidate
    total_warnings = sum(1 for ev in all_events if ev.warning_issued)

    # Upsert the report
    report = db.query(IntegrityReport).filter(IntegrityReport.session_id == session.id).first()
    if not report:
        report = IntegrityReport(session_id=session.id)
        db.add(report)

    report.integrity_score = final_score
    report.risk_level = risk_level
    report.total_warnings = total_warnings
    db.commit()

    return {"status": "success", "score": final_score, "risk_level": risk_level, "warnings_count": total_warnings}


@router.get("/{session_id}/integrity/report", response_model=IntegrityReportResponse)
def get_integrity_report(
    session_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Retrieves the integrity report along with a timeline list of warning events."""
    session = _get_session_or_404(session_id, current_user.id, db)

    report = db.query(IntegrityReport).filter(IntegrityReport.session_id == session.id).first()
    events = db.query(IntegrityEvent).filter(IntegrityEvent.session_id == session.id).order_by(IntegrityEvent.timestamp.asc()).all()

    if not report:
        # Fallback default report if no events have occurred yet
        return {
            "id": 0,
            "session_id": session.id,
            "integrity_score": 100,
            "risk_level": "Excellent",
            "total_warnings": 0,
            "created_at": session.started_at,
            "events": []
        }

    # Inject events list into the pydantic ORM output
    report.events = events
    return report

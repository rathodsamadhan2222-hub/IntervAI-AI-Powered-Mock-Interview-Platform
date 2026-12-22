from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, ForeignKey, DateTime, Float, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base

class IntegrityEvent(Base):
    __tablename__ = "integrity_events"

    id          = Column(Integer, primary_key=True, index=True)
    session_id  = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), nullable=False)
    event_type  = Column(String(100), nullable=False)
    severity    = Column(String(50), nullable=False)
    penalty     = Column(Integer, default=0, nullable=False)
    confidence  = Column(Float, default=1.0, nullable=False)
    warning_issued = Column(Boolean, default=False, nullable=False)
    description = Column(Text, nullable=True)
    timestamp   = Column(DateTime, default=datetime.utcnow, nullable=False)
    metadata_json = Column(Text, nullable=True)

    # Relationships
    session = relationship("InterviewSession", back_populates="integrity_events")


class IntegrityReport(Base):
    __tablename__ = "integrity_reports"

    id              = Column(Integer, primary_key=True, index=True)
    session_id      = Column(Integer, ForeignKey("interview_sessions.id", ondelete="CASCADE"), unique=True, nullable=False)
    integrity_score = Column(Integer, default=100, nullable=False)
    risk_level      = Column(String(50), default="Excellent", nullable=False)
    total_warnings  = Column(Integer, default=0, nullable=False)
    created_at      = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    session = relationship("InterviewSession", back_populates="integrity_report")

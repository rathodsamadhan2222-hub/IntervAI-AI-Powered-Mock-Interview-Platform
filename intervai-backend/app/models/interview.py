"""
interview.py — SQLAlchemy ORM models for the interview domain.

Models:
  • InterviewSession  – one mock-interview sitting
  • Question          – AI-generated questions belonging to a session
  • Answer            – candidate's answer to a question (transcript + scores)
  • Score             – aggregated session-level scores + AI feedback
  • UserProgress      – per-user, per-domain running averages
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Text, Boolean, DateTime, ForeignKey,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id             = Column(Integer, primary_key=True, index=True)
    user_id        = Column(Integer, ForeignKey("users.id"), nullable=False)
    domain         = Column(String(255), nullable=False)
    difficulty     = Column(String(50), default="medium", nullable=False)
    question_count = Column(Integer, default=8, nullable=False)
    status         = Column(String(50), default="active", nullable=False)  # active | completed
    started_at     = Column(DateTime, default=datetime.utcnow)
    ended_at       = Column(DateTime, nullable=True)

    # Overall timer & analytics fields
    total_duration_sec         = Column(Integer, default=3600, nullable=False)
    time_spent_sec             = Column(Integer, default=0)
    average_time_per_question  = Column(Float, nullable=True)
    coding_time_sec            = Column(Integer, default=0)
    speaking_time_sec          = Column(Integer, default=0)
    thinking_time_sec          = Column(Integer, default=0)
    idle_time_sec              = Column(Integer, default=0)
    camera_active_sec          = Column(Integer, default=0)
    fullscreen_active_sec      = Column(Integer, default=0)
    tab_switch_count           = Column(Integer, default=0)
    warning_count              = Column(Integer, default=0)

    # Relationships
    user      = relationship("User", back_populates="sessions")
    questions = relationship("Question", back_populates="session", cascade="all, delete-orphan",
                             order_by="Question.order_index")
    score     = relationship("Score", back_populates="session", uselist=False,
                             cascade="all, delete-orphan")
    coding_questions   = relationship("CodingQuestion", back_populates="session", cascade="all, delete-orphan")
    coding_submissions = relationship("CodingSubmission", back_populates="session", cascade="all, delete-orphan")
    coding_report      = relationship("CodingReport", back_populates="session", uselist=False, cascade="all, delete-orphan")
    integrity_events   = relationship("IntegrityEvent", back_populates="session", cascade="all, delete-orphan")
    integrity_report   = relationship("IntegrityReport", back_populates="session", uselist=False, cascade="all, delete-orphan")


class Question(Base):
    __tablename__ = "questions"

    id            = Column(Integer, primary_key=True, index=True)
    session_id    = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    question_text = Column(Text, nullable=False)
    order_index   = Column(Integer, nullable=False)
    is_answered   = Column(Boolean, default=False)
    reference_answer     = Column(Text, nullable=True)
    key_concepts         = Column(Text, nullable=True)
    expected_keywords    = Column(Text, nullable=True)
    difficulty           = Column(String(50), nullable=True)
    topic                = Column(String(255), nullable=True)
    expected_answer_time = Column(Integer, nullable=True)

    # Relationships
    session = relationship("InterviewSession", back_populates="questions")
    answer  = relationship("Answer", back_populates="question", uselist=False,
                           cascade="all, delete-orphan")


class Answer(Base):
    __tablename__ = "answers"

    id                  = Column(Integer, primary_key=True, index=True)
    question_id         = Column(Integer, ForeignKey("questions.id"), nullable=False)
    transcript          = Column(Text, default="")
    audio_path          = Column(String(500), default="")
    duration_sec        = Column(Integer, default=0)
    time_spent_sec      = Column(Integer, nullable=True)
    ai_feedback         = Column(Text, default="")
    score_technical     = Column(Float, default=0.0)
    score_communication = Column(Float, default=0.0)
    score_confidence    = Column(Float, default=0.0)
    score_relevance     = Column(Float, default=0.0)
    score_structure     = Column(Float, default=0.0)
    created_at          = Column(DateTime, default=datetime.utcnow)

    # Relationships
    question   = relationship("Question", back_populates="answer")
    evaluation = relationship("Evaluation", back_populates="answer", uselist=False,
                              cascade="all, delete-orphan")


class Score(Base):
    __tablename__ = "scores"

    id            = Column(Integer, primary_key=True, index=True)
    session_id    = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False, unique=True)
    technical     = Column(Float, default=0.0)
    communication = Column(Float, default=0.0)
    confidence    = Column(Float, default=0.0)
    relevance     = Column(Float, default=0.0)
    structure     = Column(Float, default=0.0)
    overall       = Column(Float, default=0.0)
    ai_feedback   = Column(Text, default="")

    # Relationships
    session = relationship("InterviewSession", back_populates="score")


class UserProgress(Base):
    __tablename__ = "user_progress"

    id             = Column(Integer, primary_key=True, index=True)
    user_id        = Column(Integer, ForeignKey("users.id"), nullable=False)
    domain         = Column(String(255), nullable=False)
    sessions_count = Column(Integer, default=0)
    avg_overall    = Column(Float, default=0.0)
    last_attempt   = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="progress")
"""
evaluation.py — SQLAlchemy ORM model for per-answer AI evaluations.

Stores Gemini AI evaluation results for each submitted answer,
including 6 weighted dimension scores, letter grade, strengths,
weaknesses, improvements, ideal answer comparison, and
interviewer comment.
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Text, DateTime, ForeignKey,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class Evaluation(Base):
    __tablename__ = "evaluations"

    id                     = Column(Integer, primary_key=True, index=True)
    session_id             = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    question_id            = Column(Integer, ForeignKey("questions.id"), nullable=False)
    answer_id              = Column(Integer, ForeignKey("answers.id"), nullable=False, unique=True)
    evaluation_status      = Column(String(50), default="SUCCESS")
    reason                 = Column(String(255), nullable=True)

    # ── Strict Technical Interviewer scores (0-10 each) ───────────────────────
    answer_classification  = Column(String(50), nullable=True) # COMPLETE_CORRECT, etc.
    technical_accuracy     = Column(Float, default=0.0)    # 50% weight
    problem_solving        = Column(Float, default=0.0)    # 20% weight
    answer_structure       = Column(Float, default=0.0)    # 15% weight
    real_world_knowledge   = Column(Float, default=0.0)    # 15% weight

    # ── Six legacy/calculated dimensions (0–10 each) ──────────────────────────
    technical_score        = Column(Float, default=0.0)
    problem_solving_score  = Column(Float, default=0.0)
    communication_score    = Column(Float, default=0.0)
    confidence_score       = Column(Float, default=0.0)
    structure_score        = Column(Float, default=0.0)
    real_world_score       = Column(Float, default=0.0)

    # ── Computed score & grade ────────────────────────────────────────────────
    overall_score          = Column(Float, default=0.0)    # 0–100 weighted percentage
    grade                  = Column(String(5), default="F")

    # ── Semantic Evaluation fields ────────────────────────────────────────────
    concept_coverage       = Column(Integer, default=0)
    expected_concepts      = Column(Text, default="[]")    # JSON list of strings
    covered_concepts       = Column(Text, default="[]")    # JSON list of strings
    missing_concepts       = Column(Text, default="[]")    # JSON list of strings
    incorrect_concepts     = Column(Text, default="[]")    # JSON list of strings
    extra_useful_concepts  = Column(Text, default="[]")    # JSON list of strings

    # ── AI-generated textual feedback (stored as JSON arrays) ─────────────────
    strengths              = Column(Text, default="[]")    # JSON list of strings
    weaknesses             = Column(Text, default="[]")    # JSON list of strings
    missing_topics         = Column(Text, default="[]")    # JSON list of strings (legacy layout support)
    improvements           = Column(Text, default="[]")    # JSON list of strings

    # ── Ideal answer comparison ───────────────────────────────────────────────
    ideal_answer           = Column(Text, default="")
    similarity_percentage  = Column(Float, default=0.0)    # 0–100

    # ── Follow-up questions & recommendation ──────────────────────────────────
    follow_up_question     = Column(Text, nullable=True)   # Single string follow-up
    follow_up_questions    = Column(Text, default="[]")    # JSON list of strings (legacy array)
    hiring_recommendation  = Column(String(50), default="Lean Hire")

    # ── Interviewer comment ───────────────────────────────────────────────────
    interviewer_comment    = Column(Text, default="")

    created_at             = Column(DateTime, default=datetime.utcnow)

    # ── Relationships ─────────────────────────────────────────────────────────
    answer = relationship("Answer", back_populates="evaluation")

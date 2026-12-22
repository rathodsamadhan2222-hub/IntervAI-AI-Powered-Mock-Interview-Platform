"""
coding.py — SQLAlchemy ORM models for the Coding Round.

Defines CodingQuestion, CodingTestCase, CodingSubmission, CodingEvaluation, and CodingReport.
"""

from datetime import datetime
from sqlalchemy import (
    Column, Integer, String, Float, Text, Boolean, DateTime, ForeignKey,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


class CodingQuestion(Base):
    __tablename__ = "coding_questions"

    id                        = Column(Integer, primary_key=True, index=True)
    session_id                = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    title                     = Column(String(255), nullable=False)
    description               = Column(Text, nullable=False)
    difficulty                = Column(String(50), nullable=False)
    constraints               = Column(Text, nullable=False)  # JSON list
    starter_code              = Column(Text, nullable=False)  # JSON dict {lang: code}
    harness_code              = Column(Text, nullable=False)  # JSON dict {lang: harness}
    expected_time_complexity  = Column(String(50), nullable=False)
    expected_space_complexity = Column(String(50), nullable=False)
    optimal_solution          = Column(Text, nullable=False)  # JSON dict {lang: code}
    order_index               = Column(Integer, default=0, nullable=False)  # 0-based position
    unlocked                  = Column(Boolean, default=False, nullable=False)  # only unlocked questions are served
    created_at                = Column(DateTime, default=datetime.utcnow)

    # Relationships
    session    = relationship("InterviewSession", back_populates="coding_questions")
    test_cases = relationship("CodingTestCase", back_populates="question", cascade="all, delete-orphan")
    submissions = relationship("CodingSubmission", back_populates="question", cascade="all, delete-orphan")


class CodingTestCase(Base):
    __tablename__ = "coding_test_cases"

    id              = Column(Integer, primary_key=True, index=True)
    question_id     = Column(Integer, ForeignKey("coding_questions.id"), nullable=False)
    input           = Column(Text, nullable=False)
    expected_output = Column(Text, nullable=False)
    is_hidden       = Column(Boolean, default=True)

    # Relationships
    question = relationship("CodingQuestion", back_populates="test_cases")


class CodingSubmission(Base):
    __tablename__ = "coding_submissions"

    id                 = Column(Integer, primary_key=True, index=True)
    session_id         = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False)
    question_id        = Column(Integer, ForeignKey("coding_questions.id"), nullable=False)
    language           = Column(String(50), nullable=False)
    source_code        = Column(Text, nullable=False)
    execution_time     = Column(Float, default=0.0)
    memory_used        = Column(Float, default=0.0)
    test_cases_passed  = Column(Integer, default=0)
    total_test_cases   = Column(Integer, default=0)
    submitted_at       = Column(DateTime, default=datetime.utcnow)

    # Relationships
    session    = relationship("InterviewSession", back_populates="coding_submissions")
    question   = relationship("CodingQuestion", back_populates="submissions")
    evaluation = relationship("CodingEvaluation", back_populates="submission", uselist=False, cascade="all, delete-orphan")


class CodingEvaluation(Base):
    __tablename__ = "coding_evaluations"

    id                       = Column(Integer, primary_key=True, index=True)
    submission_id            = Column(Integer, ForeignKey("coding_submissions.id"), nullable=False, unique=True)
    test_case_score          = Column(Float, nullable=False)
    complexity_score         = Column(Float, nullable=False)
    code_quality_score       = Column(Float, nullable=False)
    overall_score            = Column(Float, nullable=False)
    grade                    = Column(String(5), nullable=False)
    time_complexity          = Column(String(50), nullable=False)
    space_complexity         = Column(String(50), nullable=False)
    optimization_suggestions = Column(Text, nullable=True)
    feedback                 = Column(Text, nullable=True)

    # Relationships
    submission = relationship("CodingSubmission", back_populates="evaluation")


class CodingReport(Base):
    __tablename__ = "coding_reports"

    id                   = Column(Integer, primary_key=True, index=True)
    session_id           = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False, unique=True)
    overall_coding_score = Column(Float, nullable=False)
    final_grade          = Column(String(5), nullable=False)
    summary_feedback     = Column(Text, nullable=True)
    created_at           = Column(DateTime, default=datetime.utcnow)

    # Relationships
    session = relationship("InterviewSession", back_populates="coding_report")

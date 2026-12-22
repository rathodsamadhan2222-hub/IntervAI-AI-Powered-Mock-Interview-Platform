"""
resume.py — SQLAlchemy ORM models for the Resume Intelligence domain.
"""

from datetime import datetime
from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class Resume(Base):
    __tablename__ = "resumes"

    id          = Column(Integer, primary_key=True, index=True)
    user_id     = Column(Integer, ForeignKey("users.id"), nullable=False)
    filename    = Column(String(255), nullable=False)
    raw_text    = Column(Text, nullable=False)
    uploaded_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user     = relationship("User", back_populates="resumes")
    profile  = relationship("ResumeProfile", back_populates="resume", uselist=False, cascade="all, delete-orphan")
    analyses = relationship("ResumeAnalysis", back_populates="resume", cascade="all, delete-orphan")


class ResumeProfile(Base):
    __tablename__ = "resume_profiles"

    id              = Column(Integer, primary_key=True, index=True)
    resume_id       = Column(Integer, ForeignKey("resumes.id"), nullable=False, unique=True)
    candidate_name  = Column(String(255), nullable=True)
    role            = Column(String(255), nullable=True)
    experience      = Column(String(100), nullable=True)  # Student | Intern | Experienced | Senior
    resume_score    = Column(Integer, default=0)
    coding_language = Column(String(100), default="Python")
    target_role     = Column(String(255), nullable=True)
    strengths       = Column(Text, nullable=True)  # JSON list
    weak_areas      = Column(Text, nullable=True)  # JSON list
    difficulty      = Column(String(50), default="medium")

    # Relationships
    resume   = relationship("Resume", back_populates="profile")
    projects = relationship("ResumeProject", back_populates="profile", cascade="all, delete-orphan")
    skills   = relationship("ResumeSkill", back_populates="profile", cascade="all, delete-orphan")


class ResumeProject(Base):
    __tablename__ = "resume_projects"

    id           = Column(Integer, primary_key=True, index=True)
    profile_id   = Column(Integer, ForeignKey("resume_profiles.id"), nullable=False)
    title        = Column(String(255), nullable=False)
    description  = Column(Text, nullable=True)
    technologies = Column(Text, nullable=True)  # JSON list
    complexity   = Column(String(100), nullable=True)
    architecture = Column(Text, nullable=True)

    # Relationships
    profile = relationship("ResumeProfile", back_populates="projects")


class ResumeSkill(Base):
    __tablename__ = "resume_skills"

    id         = Column(Integer, primary_key=True, index=True)
    profile_id = Column(Integer, ForeignKey("resume_profiles.id"), nullable=False)
    name       = Column(String(255), nullable=False)
    category   = Column(String(255), nullable=True)  # Language | Framework | Database | DevOps | Cloud | Tool | Other

    # Relationships
    profile = relationship("ResumeProfile", back_populates="skills")


class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id                        = Column(Integer, primary_key=True, index=True)
    resume_id                 = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    session_id                = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False, unique=True)
    resume_authenticity_score = Column(Integer, default=0)
    project_knowledge_score   = Column(Integer, default=0)
    technical_depth           = Column(Integer, default=0)
    overall_score             = Column(Integer, default=0)
    recommendation            = Column(Text, nullable=True)

    # Relationships
    resume = relationship("Resume", back_populates="analyses")


class ResumeInterview(Base):
    __tablename__ = "resume_interviews"

    id         = Column(Integer, primary_key=True, index=True)
    resume_id  = Column(Integer, ForeignKey("resumes.id"), nullable=False)
    session_id = Column(Integer, ForeignKey("interview_sessions.id"), nullable=False, unique=True)

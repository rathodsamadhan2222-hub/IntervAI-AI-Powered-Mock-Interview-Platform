from sqlalchemy import Column, Integer, String, DateTime, Enum, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from app.core.database import Base


class User(Base):
    __tablename__ = "users"

    id             = Column(Integer, primary_key=True, index=True)
    name           = Column(String(255), nullable=False)
    email          = Column(String(255), unique=True, index=True, nullable=False)

    # Nullable — Google-only users have no password hash
    hashed_password = Column(String(255), nullable=True)

    role           = Column(Enum("candidate", "admin"), default="candidate", nullable=False)
    created_at     = Column(DateTime, default=datetime.utcnow)

    # ── OAuth fields ──────────────────────────────────────────────────────────
    # provider: "email" | "google" | "hybrid" (email user who linked Google)
    provider       = Column(String(50), nullable=False, default="email")
    google_id      = Column(String(255), unique=True, index=True, nullable=True)
    avatar_url     = Column(String(512), nullable=True)
    email_verified = Column(Boolean, nullable=False, default=False)

    # ── Relationships ─────────────────────────────────────────────────────────
    sessions = relationship("InterviewSession", back_populates="user", cascade="all, delete-orphan")
    progress = relationship("UserProgress",     back_populates="user", cascade="all, delete-orphan")
    resumes  = relationship("Resume",           back_populates="user", cascade="all, delete-orphan")


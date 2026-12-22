"""
migrate_coding_round.py — Migrates the database to create coding round tables.
"""

from app.core.config import settings
from app.core.database import Base
from sqlalchemy import create_engine

# Import models to register them on Base.metadata
from app.models.user import User
from app.models.interview import InterviewSession, Question, Answer, Score, UserProgress
from app.models.evaluation import Evaluation
from app.models.coding import CodingQuestion, CodingTestCase, CodingSubmission, CodingEvaluation, CodingReport

def migrate():
    print("Connecting to database...")
    engine = create_engine(settings.DATABASE_URL)
    
    print("Creating coding round tables (if they do not exist)...")
    Base.metadata.create_all(bind=engine)
    print("Database tables created successfully!")

if __name__ == "__main__":
    migrate()

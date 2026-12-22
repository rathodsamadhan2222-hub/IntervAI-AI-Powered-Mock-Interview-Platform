"""
migrate_questions.py — Safe database schema migration script.

Adds the following columns to the 'questions' table:
  • reference_answer
  • key_concepts
  • expected_keywords
  • difficulty
  • topic
  • expected_answer_time
"""

from app.core.config import settings
from sqlalchemy import create_engine, text

engine = create_engine(settings.DATABASE_URL)

COLUMNS_TO_ADD = {
    "reference_answer": "TEXT NULL",
    "key_concepts": "TEXT NULL",
    "expected_keywords": "TEXT NULL",
    "difficulty": "VARCHAR(50) NULL",
    "topic": "VARCHAR(255) NULL",
    "expected_answer_time": "INT NULL",
}

CHECK_SQL = """
    SELECT column_name
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'questions'
"""

with engine.connect() as conn:
    # Get currently existing columns
    existing_columns = {row[0] for row in conn.execute(text(CHECK_SQL)).fetchall()}
    
    # Check and add missing columns
    for col_name, col_def in COLUMNS_TO_ADD.items():
        if col_name not in existing_columns:
            alter_sql = f"ALTER TABLE questions ADD COLUMN {col_name} {col_def}"
            conn.execute(text(alter_sql))
            conn.commit()
            print(f"[OK] Added column '{col_name}' to the 'questions' table.")
        else:
            print(f"[INFO] Column '{col_name}' already exists — skipping.")

print("Migration completed successfully.")

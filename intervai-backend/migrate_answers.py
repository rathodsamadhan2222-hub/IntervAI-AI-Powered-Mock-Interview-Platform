"""
migrate_answers.py — Add missing 'created_at' column to the answers table.

The SQLAlchemy model has this column but SQLAlchemy's create_all() never
adds columns to existing tables, so older databases are missing it.
"""
from app.core.config import settings
from sqlalchemy import create_engine, text

engine = create_engine(settings.DATABASE_URL)

CHECK_SQL = """
    SELECT COUNT(*)
    FROM information_schema.columns
    WHERE table_schema = DATABASE()
      AND table_name = 'answers'
      AND column_name = 'created_at'
"""

ALTER_SQL = "ALTER TABLE answers ADD COLUMN created_at DATETIME DEFAULT CURRENT_TIMESTAMP"

with engine.connect() as conn:
    count = conn.execute(text(CHECK_SQL)).scalar()
    if count == 0:
        conn.execute(text(ALTER_SQL))
        conn.commit()
        print("✅  'created_at' column added to the answers table.")
    else:
        print("ℹ️  'created_at' column already exists — nothing to do.")

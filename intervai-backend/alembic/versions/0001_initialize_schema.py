"""Create missing application tables and add legacy columns.

Revision ID: 0001
Revises:
"""
from alembic import op
from alembic import context
from sqlalchemy import Column, DateTime, Integer, String, Text, inspect
from sqlalchemy.schema import CreateIndex, CreateTable
from sqlalchemy.engine import make_url

from app.core.config import settings
from app.core.database import Base, register_models

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

LEGACY_COLUMNS = {
    "questions": (
        Column("reference_answer", Text, nullable=True),
        Column("key_concepts", Text, nullable=True),
        Column("expected_keywords", Text, nullable=True),
        Column("difficulty", String(50), nullable=True),
        Column("topic", String(255), nullable=True),
        Column("expected_answer_time", Integer, nullable=True),
    ),
    "answers": (
        Column("created_at", DateTime, nullable=True),
    ),
    "evaluations": (
        Column("extra_useful_concepts", Text, nullable=True),
        Column("evaluation_status", String(50), nullable=True),
        Column("reason", String(255), nullable=True),
    ),
}


def upgrade() -> None:
    register_models()
    if context.is_offline_mode():
        dialect = make_url(settings.DATABASE_URL).get_dialect()()
        for table in Base.metadata.sorted_tables:
            if table.name == "auth_refresh_tokens":
                continue
            op.execute(str(CreateTable(table).compile(dialect=dialect)))
            for index in sorted(table.indexes, key=lambda item: item.name or ""):
                op.execute(str(CreateIndex(index).compile(dialect=dialect)))
        return

    bind = op.get_bind()
    Base.metadata.create_all(
        bind=bind,
        tables=[table for table in Base.metadata.sorted_tables if table.name != "auth_refresh_tokens"],
        checkfirst=True,
    )
    inspector = inspect(bind)
    for table_name, columns in LEGACY_COLUMNS.items():
        existing_columns = {column["name"] for column in inspector.get_columns(table_name)}
        for column in columns:
            if column.name not in existing_columns:
                op.add_column(table_name, column)
                existing_columns.add(column.name)


def downgrade() -> None:
    raise RuntimeError(
        "This schema initialization migration is intentionally irreversible "
        "to preserve existing application data."
    )

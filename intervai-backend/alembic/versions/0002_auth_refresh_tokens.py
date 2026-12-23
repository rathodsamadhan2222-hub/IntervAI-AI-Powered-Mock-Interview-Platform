"""Create persistent refresh-token state.

Revision ID: 0002
Revises: 0001
"""
from alembic import op
from alembic import context
from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, inspect

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None


def upgrade() -> None:
    if not context.is_offline_mode():
        bind = op.get_bind()
        if "auth_refresh_tokens" in inspect(bind).get_table_names():
            return

    op.create_table(
        "auth_refresh_tokens",
        Column("id", Integer, primary_key=True),
        Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False),
        Column("jti_hash", String(64), nullable=False, unique=True),
        Column("family_id", String(36), nullable=False),
        Column("created_at", DateTime, nullable=False),
        Column("expires_at", DateTime, nullable=False),
        Column("revoked_at", DateTime, nullable=True),
        Column("replaced_by_jti_hash", String(64), nullable=True),
    )
    op.create_index("ix_auth_refresh_tokens_family_id", "auth_refresh_tokens", ["family_id"])
    op.create_index("ix_auth_refresh_tokens_user_id", "auth_refresh_tokens", ["user_id"])


def downgrade() -> None:
    raise RuntimeError(
        "This authentication migration is intentionally irreversible to preserve refresh-token state."
    )

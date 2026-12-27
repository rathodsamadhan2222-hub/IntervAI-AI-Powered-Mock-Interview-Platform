import os
import subprocess
import sys
from pathlib import Path

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

from app.core import database
from app.core.config import settings
from app.core.database import Base, get_db, register_models


BACKEND_ROOT = Path(__file__).resolve().parents[1]


def _test_environment(database_url: str) -> dict[str, str]:
    env = os.environ.copy()
    env["DATABASE_URL"] = database_url
    env["SECRET_KEY"] = "test-only-secret-key-for-database-initialization-tests-0123456789abcdef"
    env["OPENAI_API_KEY"] = ""
    return env


def test_main_import_does_not_connect_to_database():
    result = subprocess.run(
        [
            sys.executable,
            "-c",
            "import app.main; print('main import ok')",
        ],
        cwd=BACKEND_ROOT,
        env=_test_environment(
            "mysql+pymysql://test:test@127.0.0.1:1/intervai_import_test"
        ),
        capture_output=True,
        text=True,
        timeout=30,
    )

    assert result.returncode == 0, result.stderr
    assert "main import ok" in result.stdout


def test_models_register_without_connecting():
    register_models()
    assert settings.REFRESH_TOKEN_EXPIRE_DAYS == 30
    assert {
        "users",
        "auth_refresh_tokens",
        "interview_sessions",
        "questions",
        "answers",
        "evaluations",
        "coding_questions",
        "coding_test_cases",
        "coding_submissions",
        "coding_evaluations",
        "coding_reports",
        "integrity_events",
        "integrity_reports",
        "resumes",
        "resume_profiles",
    }.issubset(Base.metadata.tables)


def test_get_db_closes_session(monkeypatch):
    class FakeSession:
        closed = False

        def close(self):
            self.closed = True

    session = FakeSession()
    monkeypatch.setattr(database, "SessionLocal", lambda: session)

    dependency = get_db()
    assert next(dependency) is session
    try:
        next(dependency)
    except StopIteration:
        pass

    assert session.closed


def test_fastapi_database_dependency_can_be_overridden(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'dependency.db'}")
    test_sessions = sessionmaker(bind=engine)
    app = FastAPI()

    def override_get_db():
        session = test_sessions()
        try:
            yield session
        finally:
            session.close()

    @app.get("/database")
    def database_route(session=Depends(get_db)):
        return {"connected": session.execute(text("SELECT 1")).scalar_one() == 1}

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as client:
        response = client.get("/database")

    engine.dispose()
    assert response.status_code == 200
    assert response.json() == {"connected": True}


def test_alembic_migration_preserves_existing_question_values(tmp_path):
    database_path = tmp_path / "migration.db"
    engine = create_engine(f"sqlite:///{database_path}")
    with engine.begin() as connection:
        connection.execute(
            text(
                "CREATE TABLE questions ("
                "id INTEGER PRIMARY KEY, "
                "session_id INTEGER NOT NULL, "
                "question_text TEXT NOT NULL, "
                "order_index INTEGER NOT NULL, "
                "reference_answer TEXT, "
                "key_concepts TEXT, "
                "expected_keywords TEXT, "
                "difficulty VARCHAR(50), "
                "topic VARCHAR(255), "
                "expected_answer_time INTEGER)"
            )
        )
        connection.execute(
            text(
                "INSERT INTO questions "
                "(id, session_id, question_text, order_index, reference_answer, "
                "key_concepts, expected_keywords, difficulty, topic, expected_answer_time) "
                "VALUES (1, 1, 'Existing question', 0, 'Keep this answer', "
                "'[\"Keep\"]', '[\"keep\"]', 'hard', 'Existing topic', 90)"
            )
        )
    engine.dispose()

    env = _test_environment(f"sqlite:///{database_path}")
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_ROOT / "alembic.ini"),
            "upgrade",
            "head",
        ],
        cwd=BACKEND_ROOT,
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert result.returncode == 0, result.stderr

    engine = create_engine(f"sqlite:///{database_path}")
    with engine.connect() as connection:
        row = connection.execute(
            text(
                "SELECT reference_answer, key_concepts, expected_keywords, "
                "difficulty, topic, expected_answer_time "
                "FROM questions WHERE id = 1"
            )
        ).one()
        version = connection.execute(
            text("SELECT version_num FROM alembic_version")
        ).scalar_one()
    engine.dispose()

    assert row == (
        "Keep this answer",
        '["Keep"]',
        '["keep"]',
        "hard",
        "Existing topic",
        90,
    )
    assert version == "0002"

    engine = create_engine(f"sqlite:///{database_path}")
    inspector = inspect(engine)
    assert {
        "id",
        "user_id",
        "jti_hash",
        "family_id",
        "created_at",
        "expires_at",
        "revoked_at",
        "replaced_by_jti_hash",
    }.issubset({column["name"] for column in inspector.get_columns("auth_refresh_tokens")})
    assert {
        "ix_auth_refresh_tokens_family_id",
        "ix_auth_refresh_tokens_user_id",
    }.issubset({index["name"] for index in inspector.get_indexes("auth_refresh_tokens")})
    assert inspector.get_foreign_keys("auth_refresh_tokens")[0]["referred_table"] == "users"
    engine.dispose()


def test_alembic_upgrade_from_existing_0001_database(tmp_path):
    database_path = tmp_path / "already_at_0001.db"
    engine = create_engine(f"sqlite:///{database_path}")
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE users (id INTEGER PRIMARY KEY)"))
        connection.execute(text("CREATE TABLE alembic_version (version_num VARCHAR(32) NOT NULL)"))
        connection.execute(text("INSERT INTO alembic_version (version_num) VALUES ('0001')"))
    engine.dispose()

    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_ROOT / "alembic.ini"),
            "upgrade",
            "head",
        ],
        cwd=BACKEND_ROOT,
        env=_test_environment(f"sqlite:///{database_path}"),
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert result.returncode == 0, result.stderr

    engine = create_engine(f"sqlite:///{database_path}")
    with engine.connect() as connection:
        version = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        tables = set(inspect(connection).get_table_names())
    engine.dispose()

    assert version == "0002"
    assert "auth_refresh_tokens" in tables


def test_alembic_fresh_database_applies_revisions_in_order(tmp_path):
    database_path = tmp_path / "fresh.db"
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_ROOT / "alembic.ini"),
            "upgrade",
            "head",
        ],
        cwd=BACKEND_ROOT,
        env=_test_environment(f"sqlite:///{database_path}"),
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert result.returncode == 0, result.stderr

    engine = create_engine(f"sqlite:///{database_path}")
    with engine.connect() as connection:
        version = connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one()
        tables = set(inspect(connection).get_table_names())
    engine.dispose()

    assert version == "0002"
    assert {"users", "auth_refresh_tokens"}.issubset(tables)


def test_alembic_migration_failure_is_reported(tmp_path):
    missing_parent = tmp_path / "missing" / "migration.db"
    result = subprocess.run(
        [
            sys.executable,
            "-m",
            "alembic",
            "-c",
            str(BACKEND_ROOT / "alembic.ini"),
            "upgrade",
            "head",
        ],
        cwd=BACKEND_ROOT,
        env=_test_environment(f"sqlite:///{missing_parent}"),
        capture_output=True,
        text=True,
        timeout=60,
    )

    assert result.returncode != 0
    assert "OperationalError" in result.stderr or "unable to open database file" in result.stderr

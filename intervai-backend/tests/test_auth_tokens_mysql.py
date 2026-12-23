import hashlib
import re
import os
import threading
from concurrent.futures import ThreadPoolExecutor
from uuid import uuid4

import pymysql.connections
import pymysql.err
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError, DBAPIError
from sqlalchemy.orm import sessionmaker

from app.core.database import Base, get_db, register_models
from app.core.security import decode_token
from app.models.auth import AuthRefreshToken
from app.models.user import User
from app.routers.auth import router

_TEST_DATABASE_NAME = re.compile(r"intervai_test_[a-z0-9_]+\Z", re.IGNORECASE)
_LOOPBACK_HOSTS = {"localhost", "127.0.0.1", "::1"}


def _test_database_url() -> str:
    database_url = os.environ.get("INTERVAI_TEST_MYSQL_URL")
    if not database_url:
        pytest.skip("Set INTERVAI_TEST_MYSQL_URL to an isolated disposable MySQL test database")

    try:
        url = make_url(database_url)
    except ArgumentError:
        pytest.fail("INTERVAI_TEST_MYSQL_URL must be a valid SQLAlchemy URL", pytrace=False)
    if (
        url.drivername != "mysql+pymysql"
        or (url.host or "").lower() not in _LOOPBACK_HOSTS
        or not url.database
        or not _TEST_DATABASE_NAME.fullmatch(url.database)
        or bool(url.query)
    ):
        pytest.fail(
            "INTERVAI_TEST_MYSQL_URL must use mysql+pymysql, a loopback host, "
            "an intervai_test_* database name, and no URL query options"
        )
    return database_url


@pytest.fixture
def mysql_auth_client():
    database_url = _test_database_url()
    register_models()
    engine = create_engine(
        database_url,
        pool_pre_ping=True,
        connect_args={"connect_timeout": 5},
        isolation_level="REPEATABLE READ",
    )
    if engine.dialect.name != "mysql":
        engine.dispose()
        pytest.fail("INTERVAI_TEST_MYSQL_URL did not create a MySQL engine")

    Base.metadata.create_all(engine, tables=[User.__table__, AuthRefreshToken.__table__])
    with engine.connect() as connection:
        if connection.get_isolation_level().upper() != "REPEATABLE READ":
            engine.dispose()
            pytest.fail("MySQL integration tests require REPEATABLE READ isolation")
        engines = dict(
            connection.execute(
                text(
                    "SELECT table_name, engine FROM information_schema.tables "
                    "WHERE table_schema = DATABASE() "
                    "AND table_name IN ('users', 'auth_refresh_tokens')"
                )
            ).all()
        )
    if set(engines) != {"users", "auth_refresh_tokens"} or any(
        engine_name != "InnoDB" for engine_name in engines.values()
    ):
        engine.dispose()
        pytest.fail("MySQL test tables users and auth_refresh_tokens must use InnoDB")

    sessions = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )
    app = FastAPI()
    app.include_router(router)

    def override_get_db():
        db = sessions()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    def cleanup_user(user_id):
        with sessions() as db:
            db.query(AuthRefreshToken).filter(AuthRefreshToken.user_id == user_id).delete()
            db.query(User).filter(User.id == user_id).delete()
            db.commit()

    try:
        yield app, sessions, cleanup_user, engine
    finally:
        engine.dispose()


def _register(app, suffix):
    with TestClient(app) as client:
        response = client.post(
            "/auth/register",
            json={
                "name": "MySQL Auth Test",
                "email": f"mysql-auth-{suffix}@example.com",
                "password": "test-only-password",
            },
        )
    assert response.status_code == 200, response.text
    data = response.json()
    claims = decode_token(data["refresh_token"], expected_type="refresh")
    assert claims is not None
    return data, claims


def test_concurrent_refresh_rotates_once_then_replay_revokes_family(mysql_auth_client):
    app, sessions, cleanup_user, engine = mysql_auth_client
    original, claims = _register(app, uuid4().hex)
    barrier = threading.Barrier(2)
    first_lock_acquired = threading.Event()
    second_lock_query_started = threading.Event()
    release_first_lock = threading.Event()
    any_request_completed = threading.Event()
    state_lock = threading.Lock()
    lock_connections = []
    first_lock_claimed = False

    def refresh():
        with TestClient(app) as client:
            barrier.wait(timeout=10)
            try:
                return client.post(
                    "/auth/refresh",
                    json={"refresh_token": original["refresh_token"]},
                )
            finally:
                any_request_completed.set()

    def is_refresh_lock(statement):
        normalized = statement.lower()
        return "auth_refresh_tokens" in normalized and "for update" in normalized

    def before_cursor_execute(connection, cursor, statement, parameters, context, executemany):
        if not is_refresh_lock(statement):
            return
        with state_lock:
            lock_connections.append(id(connection.connection.driver_connection))
            if len(lock_connections) == 2:
                second_lock_query_started.set()

    def after_cursor_execute(connection, cursor, statement, parameters, context, executemany):
        nonlocal first_lock_claimed
        if not is_refresh_lock(statement):
            return
        with state_lock:
            is_first_lock = not first_lock_claimed
            first_lock_claimed = True
        if is_first_lock:
            first_lock_acquired.set()
            if not release_first_lock.wait(timeout=15):
                raise TimeoutError("Timed out waiting to release the first refresh row lock")

    try:
        event.listen(engine, "before_cursor_execute", before_cursor_execute)
        event.listen(engine, "after_cursor_execute", after_cursor_execute)
        with ThreadPoolExecutor(max_workers=2) as executor:
            futures = [executor.submit(refresh) for _ in range(2)]
            try:
                assert first_lock_acquired.wait(timeout=10), "first refresh did not acquire its row lock"
                assert second_lock_query_started.wait(timeout=10), "second refresh did not reach the row lock"
                assert not any_request_completed.wait(timeout=0.5), (
                    "a refresh completed while the first transaction held the token row lock"
                )
            finally:
                release_first_lock.set()
            responses = [future.result(timeout=15) for future in futures]

        assert len(lock_connections) == 2
        assert len(set(lock_connections)) == 2, "refresh requests did not use separate DBAPI connections"
        assert sorted(response.status_code for response in responses) == [200, 401]
        winner = next(response.json() for response in responses if response.status_code == 200)
        winner_claims = decode_token(winner["refresh_token"], expected_type="refresh")
        assert winner_claims is not None
        assert winner_claims["family_id"] == claims["family_id"]

        with TestClient(app) as client:
            replay_descendant = client.post(
                "/auth/refresh",
                json={"refresh_token": winner["refresh_token"]},
            )
        assert replay_descendant.status_code == 401

        with sessions() as db:
            family = db.query(AuthRefreshToken).filter_by(family_id=claims["family_id"]).all()
            assert len(family) == 2
            assert all(token.revoked_at is not None for token in family)
    finally:
        release_first_lock.set()
        event.remove(engine, "before_cursor_execute", before_cursor_execute)
        event.remove(engine, "after_cursor_execute", after_cursor_execute)
        cleanup_user(int(claims["sub"]))


def test_rotation_commit_failure_rolls_back_entire_family(mysql_auth_client, monkeypatch):
    app, sessions, cleanup_user, engine = mysql_auth_client
    original, claims = _register(app, uuid4().hex)
    try:
        target_connection = [None]
        injected_connections = []
        replacement_inserts = []
        original_updates = []
        original_commit = pymysql.connections.Connection.commit

        def fail_before_driver_commit(connection):
            if connection is target_connection[0]:
                target_connection[0] = None
                injected_connections.append(id(connection))
                raise pymysql.err.OperationalError(1105, "injected pre-commit failure")
            return original_commit(connection)

        def capture_refresh_connection(connection, cursor, statement, parameters, context, executemany):
            normalized = statement.lower()
            if "auth_refresh_tokens" in normalized and "for update" in normalized:
                target_connection[0] = connection.connection.driver_connection
            if "insert into auth_refresh_tokens" in normalized:
                replacement_inserts.append(statement)
            if "update auth_refresh_tokens" in normalized:
                original_updates.append(statement)

        monkeypatch.setattr(pymysql.connections.Connection, "commit", fail_before_driver_commit)
        event.listen(engine, "before_cursor_execute", capture_refresh_connection)
        try:
            with TestClient(app) as client:
                with pytest.raises(DBAPIError, match="injected pre-commit failure"):
                    client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
        finally:
            event.remove(engine, "before_cursor_execute", capture_refresh_connection)

        assert len(injected_connections) == 1, "the DBAPI commit hook was not invoked exactly once"
        assert len(replacement_inserts) == 1, "replacement row was not flushed before the injected commit failure"
        assert len(original_updates) == 1, "original-token update was not issued before the injected commit failure"
        original_hash = hashlib.sha256(claims["jti"].encode("utf-8")).hexdigest()

        with sessions() as db:
            family = db.query(AuthRefreshToken).filter_by(family_id=claims["family_id"]).all()
            assert len(family) == 1
            assert family[0].jti_hash == original_hash
            assert family[0].revoked_at is None
            assert family[0].replaced_by_jti_hash is None

        # The injected failure happens before PyMySQL sends COMMIT; close rolls back
        # the uncommitted transaction, so retrying the unchanged original is valid.
        with TestClient(app) as client:
            retry = client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
        assert retry.status_code == 200, retry.text

        with sessions() as db:
            family = db.query(AuthRefreshToken).filter_by(family_id=claims["family_id"]).all()
            assert len(family) == 2
            assert family[0].revoked_at is not None
            assert family[0].replaced_by_jti_hash is not None
    finally:
        cleanup_user(int(claims["sub"]))

import hashlib
from datetime import datetime, timedelta

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.database import Base, get_db, register_models
from app.core.security import create_access_token, create_refresh_token, decode_token
from app.models.auth import AuthRefreshToken
from app.models.user import User
from app.routers import auth as auth_router
from app.routers.auth import router


@pytest.fixture
def auth_client(monkeypatch):
    register_models()
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    sessions = sessionmaker(bind=engine, autoflush=False, autocommit=False)
    app = FastAPI()
    app.include_router(router)

    def override_get_db():
        session = sessions()
        try:
            yield session
        finally:
            session.close()

    app.dependency_overrides[get_db] = override_get_db
    client = TestClient(app)
    yield client, sessions
    client.close()
    engine.dispose()


def _token_pair(response):
    assert response.status_code == 200, response.text
    data = response.json()
    assert set(("access_token", "refresh_token", "token_type")).issubset(data)
    assert data["token_type"] == "bearer"
    access = decode_token(data["access_token"], expected_type="access")
    refresh = decode_token(data["refresh_token"], expected_type="refresh")
    assert access is not None
    assert refresh is not None
    assert access["sub"] == refresh["sub"]
    assert access["jti"] and refresh["jti"]
    assert access["exp"] - access["iat"] == settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
    assert refresh["exp"] - refresh["iat"] == settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400
    return data, access, refresh


def test_register_and_password_login_issue_typed_token_pairs(auth_client):
    client, _ = auth_client
    registered, _, refresh_claims = _token_pair(
        client.post(
            "/auth/register",
            json={"name": "Test User", "email": "test@example.com", "password": "test-password"},
        )
    )
    login, _, _ = _token_pair(
        client.post(
            "/auth/login",
            data={"username": "test@example.com", "password": "test-password"},
        )
    )
    assert registered["refresh_token"] != login["refresh_token"]
    assert refresh_claims["family_id"]


def test_google_login_issues_token_pair_without_external_request(auth_client, monkeypatch):
    client, sessions = auth_client
    with sessions() as db:
        user = User(
            name="Google User",
            email="google@example.com",
            role="candidate",
            provider="google",
            google_id="mock-google-id",
            email_verified=True,
        )
        db.add(user)
        db.commit()
        db.refresh(user)
        user_id = user.id

    async def verify(_id_token):
        return {"sub": "mock-google-id", "email_verified": True}

    def get_user(db, _payload):
        return db.query(User).filter(User.id == user_id).one()

    monkeypatch.setattr(auth_router, "verify_google_token", verify)
    monkeypatch.setattr(auth_router, "get_or_create_google_user", get_user)
    response = client.post("/auth/google", json={"id_token": "mocked-id-token"})
    data, _, _ = _token_pair(response)
    assert data["user"]["email"] == "google@example.com"


def test_access_token_authorizes_me_but_refresh_token_does_not(auth_client):
    client, _ = auth_client
    response = client.post(
        "/auth/register",
        json={"name": "Test User", "email": "claims@example.com", "password": "test-password"},
    )
    data, _, _ = _token_pair(response)

    assert client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    ).status_code == 200
    assert client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {data['refresh_token']}"},
    ).status_code == 401

    refresh_with_access = client.post("/auth/refresh", json={"refresh_token": data["access_token"]})
    assert refresh_with_access.status_code == 401


def test_expired_access_token_is_rejected(auth_client):
    client, _ = auth_client
    response = client.post(
        "/auth/register",
        json={"name": "Test User", "email": "expired@example.com", "password": "test-password"},
    )
    _, access_claims, _ = _token_pair(response)
    expired = jwt.encode(
        {
            "sub": access_claims["sub"],
            "type": "access",
            "iat": datetime.utcnow() - timedelta(hours=2),
            "exp": datetime.utcnow() - timedelta(hours=1),
            "jti": "expired-access-jti",
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    assert client.get("/auth/me", headers={"Authorization": f"Bearer {expired}"}).status_code == 401


@pytest.mark.parametrize("subject", ["", "not-a-user", "0", "-1"])
def test_malformed_or_invalid_subject_returns_401(auth_client, subject):
    client, _ = auth_client
    token = jwt.encode(
        {
            "sub": subject,
            "type": "access",
            "iat": datetime.utcnow(),
            "exp": datetime.utcnow() + timedelta(minutes=5),
            "jti": "invalid-subject-jti",
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    response = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 401


def test_missing_required_claims_return_401(auth_client):
    client, _ = auth_client
    missing_claim = jwt.encode(
        {"sub": "1", "type": "access", "exp": datetime.utcnow() + timedelta(minutes=5)},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )
    response = client.get("/auth/me", headers={"Authorization": f"Bearer {missing_claim}"})
    assert response.status_code == 401


def test_refresh_rotation_reuse_revokes_descendant_family(auth_client):
    client, sessions = auth_client
    original, _, original_claims = _token_pair(
        client.post(
            "/auth/register",
            json={"name": "Test User", "email": "rotate@example.com", "password": "test-password"},
        )
    )

    rotated, _, rotated_claims = _token_pair(
        client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
    )
    assert rotated_claims["family_id"] == original_claims["family_id"]

    replay = client.post("/auth/refresh", json={"refresh_token": original["refresh_token"]})
    assert replay.status_code == 401
    descendant = client.post("/auth/refresh", json={"refresh_token": rotated["refresh_token"]})
    assert descendant.status_code == 401

    with sessions() as db:
        family = (
            db.query(AuthRefreshToken)
            .filter(AuthRefreshToken.family_id == original_claims["family_id"])
            .all()
        )
        assert len(family) == 2
        assert all(token.revoked_at is not None for token in family)
        assert all(token.jti_hash not in (original["refresh_token"], rotated["refresh_token"]) for token in family)


def test_logout_revokes_refresh_token_family(auth_client):
    client, sessions = auth_client
    issued, _, claims = _token_pair(
        client.post(
            "/auth/register",
            json={"name": "Test User", "email": "logout@example.com", "password": "test-password"},
        )
    )

    response = client.post("/auth/logout", json={"refresh_token": issued["refresh_token"]})
    assert response.status_code == 204
    assert client.post("/auth/refresh", json={"refresh_token": issued["refresh_token"]}).status_code == 401

    with sessions() as db:
        family = db.query(AuthRefreshToken).filter_by(family_id=claims["family_id"]).one()
        assert family.revoked_at is not None


def test_logout_revokes_only_the_selected_session(auth_client):
    client, sessions = auth_client
    first, _, first_claims = _token_pair(
        client.post(
            "/auth/register",
            json={"name": "Test User", "email": "sessions@example.com", "password": "test-password"},
        )
    )
    second, _, second_claims = _token_pair(
        client.post(
            "/auth/login",
            data={"username": "sessions@example.com", "password": "test-password"},
        )
    )
    assert first_claims["family_id"] != second_claims["family_id"]

    assert client.post("/auth/logout", json={"refresh_token": first["refresh_token"]}).status_code == 204
    assert client.post("/auth/refresh", json={"refresh_token": first["refresh_token"]}).status_code == 401
    _, _, rotated_second_claims = _token_pair(
        client.post("/auth/refresh", json={"refresh_token": second["refresh_token"]})
    )

    with sessions() as db:
        first_family = db.query(AuthRefreshToken).filter_by(family_id=first_claims["family_id"]).all()
        second_family = db.query(AuthRefreshToken).filter_by(family_id=second_claims["family_id"]).all()
        assert len(first_family) == 1
        assert len(second_family) == 2
        first_record = (
            db.query(AuthRefreshToken)
            .filter_by(
                family_id=first_claims["family_id"],
                jti_hash=hashlib.sha256(first_claims["jti"].encode("utf-8")).hexdigest(),
            )
            .one()
        )
        second_original_record = (
            db.query(AuthRefreshToken)
            .filter_by(
                family_id=second_claims["family_id"],
                jti_hash=hashlib.sha256(second_claims["jti"].encode("utf-8")).hexdigest(),
            )
            .one()
        )
        second_rotated_record = (
            db.query(AuthRefreshToken)
            .filter_by(
                family_id=second_claims["family_id"],
                jti_hash=hashlib.sha256(rotated_second_claims["jti"].encode("utf-8")).hexdigest(),
            )
            .one()
        )
        assert first_record.revoked_at is not None
        assert second_original_record.revoked_at is not None
        assert second_rotated_record.revoked_at is None


def test_expired_refresh_jwt_is_rejected(auth_client):
    client, _ = auth_client
    response = client.post(
        "/auth/register",
        json={"name": "Test User", "email": "expired-refresh-jwt@example.com", "password": "test-password"},
    )
    _, _, claims = _token_pair(response)
    expired = jwt.encode(
        {
            "sub": claims["sub"],
            "type": "refresh",
            "family_id": claims["family_id"],
            "iat": datetime.utcnow() - timedelta(days=2),
            "exp": datetime.utcnow() - timedelta(days=1),
            "jti": "expired-refresh-jwt",
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )

    assert client.post("/auth/refresh", json={"refresh_token": expired}).status_code == 401


def test_expired_refresh_database_record_is_rejected(auth_client):
    client, sessions = auth_client
    response = client.post(
        "/auth/register",
        json={"name": "Test User", "email": "expired-refresh-record@example.com", "password": "test-password"},
    )
    issued, _, claims = _token_pair(response)
    with sessions() as db:
        record = db.query(AuthRefreshToken).filter_by(family_id=claims["family_id"]).one()
        record.expires_at = datetime.utcnow() - timedelta(seconds=1)
        db.commit()

    assert client.post("/auth/refresh", json={"refresh_token": issued["refresh_token"]}).status_code == 401

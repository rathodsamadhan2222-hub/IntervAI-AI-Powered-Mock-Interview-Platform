import logging

import pytest
from fastapi import FastAPI, HTTPException, Request
from fastapi.testclient import TestClient
from pydantic import BaseModel

from app.core import middleware
from app.core.middleware import LoggingAndExceptionMiddleware


@pytest.mark.parametrize("environment", ["development", "production"])
def test_http_exception_response_is_preserved_by_middleware(monkeypatch, environment):
    monkeypatch.setattr(middleware.settings, "ENVIRONMENT", environment)
    app = FastAPI()
    app.add_middleware(LoggingAndExceptionMiddleware)

    @app.get("/forbidden")
    async def forbidden():
        raise HTTPException(status_code=403, detail="Forbidden")

    response = TestClient(app).get("/forbidden")

    assert response.status_code == 403
    assert response.json() == {"detail": "Forbidden"}


@pytest.mark.parametrize("environment", ["development", "production"])
def test_request_validation_response_is_preserved_by_middleware(monkeypatch, environment):
    monkeypatch.setattr(middleware.settings, "ENVIRONMENT", environment)
    app = FastAPI()
    app.add_middleware(LoggingAndExceptionMiddleware)

    class RequiredPayload(BaseModel):
        required: str

    @app.post("/validated")
    async def validated(payload: RequiredPayload):
        return {"required": payload.required}

    response = TestClient(app).post("/validated", json={})

    assert response.status_code == 422
    body = response.json()
    assert set(body) == {"detail"}
    assert len(body["detail"]) == 1
    assert body["detail"][0]["loc"] == ["body", "required"]
    assert body["detail"][0]["type"] == "missing"


def test_query_parameter_values_are_not_logged(caplog):
    app = FastAPI()
    app.add_middleware(LoggingAndExceptionMiddleware)

    @app.get("/diagnostic")
    async def diagnostic():
        return {"ok": True}

    markers = (
        "query-password-marker",
        "query-access-token-marker",
        "query-refresh-token-marker",
    )
    with caplog.at_level(logging.INFO, logger="intervai"):
        response = TestClient(app).get(
            "/diagnostic",
            params={"first": markers[0], "value": markers[1], "q": markers[2]},
        )

    assert response.status_code == 200
    assert "GET /diagnostic - Status: 200" in caplog.text
    for marker in markers:
        assert marker not in caplog.text


@pytest.mark.parametrize("environment", ["development", "production"])
def test_uncaught_exception_does_not_expose_credentials_or_request_data(
    caplog, monkeypatch, environment
):
    monkeypatch.setattr(middleware.settings, "ENVIRONMENT", environment)
    app = FastAPI()
    app.add_middleware(LoggingAndExceptionMiddleware)

    @app.post("/diagnostic")
    async def diagnostic(request: Request):
        payload = await request.json()
        raise RuntimeError(
            "diagnostic failure "
            f"{payload['password']} {payload['access_token']} {payload['refresh_token']} "
            f"{request.headers['authorization']}"
        )

    password = "log-test-password-marker"
    access_token = "log-test-access-token-marker"
    refresh_token = "log-test-refresh-token-marker"
    authorization = "Bearer log-test-authorization-marker"
    request_payload = {
        "password": password,
        "access_token": access_token,
        "refresh_token": refresh_token,
        "request_data": "log-test-payload-marker",
    }

    with caplog.at_level(logging.INFO, logger="intervai"):
        response = TestClient(app).post(
            "/diagnostic",
            json=request_payload,
            headers={"Authorization": authorization},
        )

    assert response.status_code == 500
    assert response.json() == {
        "detail": "An internal server error occurred. Please try again later."
    }
    output = caplog.text + response.text
    for secret in (password, access_token, refresh_token, authorization, "log-test-payload-marker"):
        assert secret not in output

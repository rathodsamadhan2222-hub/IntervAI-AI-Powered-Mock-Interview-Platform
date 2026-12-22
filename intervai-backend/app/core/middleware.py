"""
middleware.py — Production-grade FastAPI logging and exception shielding middleware.

Captures request timing, logs HTTP methods, status codes, and execution durations.
Intercepts all uncaught exceptions, shielding raw tracebacks from clients in production.
"""

import time
import logging
import traceback
from fastapi import Request, Response
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware
from app.core.config import settings

# ── Logger setup ─────────────────────────────────────────────────────────────
logger = logging.getLogger("intervai")
logger.setLevel(logging.INFO)
if not logger.handlers:
    ch = logging.StreamHandler()
    ch.setFormatter(logging.Formatter(
        "[%(asctime)s] %(levelname)s in %(module)s: %(message)s"
    ))
    logger.addHandler(ch)

SENSITIVE_KEYWORDS = {"password", "token", "secret", "api_key", "key", "authorization"}


def redact_sensitive_data(data: dict) -> dict:
    """Recursively replaces sensitive values in dictionary with redacts."""
    if not isinstance(data, dict):
        return data
    redacted = {}
    for k, v in data.items():
        if any(keyword in k.lower() for keyword in SENSITIVE_KEYWORDS):
            redacted[k] = "[REDACTED]"
        elif isinstance(v, dict):
            redacted[k] = redact_sensitive_data(v)
        else:
            redacted[k] = v
    return redacted


class LoggingAndExceptionMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        start_time = time.perf_counter()
        method = request.method
        path = request.url.path
        client_host = request.client.host if request.client else "unknown"

        # Log incoming request (safe params only)
        query_params = dict(request.query_params)
        safe_queries = redact_sensitive_data(query_params)
        
        try:
            response = await call_next(request)
            duration = round((time.perf_counter() - start_time) * 1000, 2)
            
            logger.info(
                f"{client_host} - {method} {path} - Status: {response.status_code} - {duration}ms"
                + (f" - Queries: {safe_queries}" if safe_queries else "")
            )
            return response
            
        except Exception as e:
            duration = round((time.perf_counter() - start_time) * 1000, 2)
            
            # Extract stack trace
            tb = traceback.format_exc()
            logger.error(
                f"[Uncaught Exception] {client_host} - {method} {path} - Failed in {duration}ms\n"
                f"Exception: {type(e).__name__}: {e}\n"
                f"Stack Trace:\n{tb}"
            )
            
            # Obfuscate tracebacks in production
            if settings.ENVIRONMENT == "production":
                error_detail = "An internal server error occurred. Please try again later."
            else:
                error_detail = f"Internal Server Error: {type(e).__name__}: {e}"
                
            return JSONResponse(
                status_code=500,
                content={"detail": error_detail}
            )

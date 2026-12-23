"""
middleware.py — Production-grade FastAPI logging and exception shielding middleware.

Captures request timing, logs HTTP methods, status codes, and execution durations.
Intercepts all uncaught exceptions, shielding raw tracebacks from clients in production.
"""

import time
import logging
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

class LoggingAndExceptionMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next) -> Response:
        start_time = time.perf_counter()
        method = request.method
        path = request.url.path
        client_host = request.client.host if request.client else "unknown"

        try:
            response = await call_next(request)
            duration = round((time.perf_counter() - start_time) * 1000, 2)
            
            logger.info(
                f"{client_host} - {method} {path} - Status: {response.status_code} - {duration}ms"
            )
            return response
            
        except Exception as e:
            duration = round((time.perf_counter() - start_time) * 1000, 2)
            logger.error(
                f"[Uncaught Exception] {client_host} - {method} {path} - Failed in {duration}ms\n"
                f"Exception type: {type(e).__name__}"
            )

            return JSONResponse(
                status_code=500,
                content={"detail": "An internal server error occurred. Please try again later."}
            )

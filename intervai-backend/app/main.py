"""
main.py — FastAPI application entry point.

All configuration (CORS origins, database URL, secrets) is read from
app.core.config.settings which loads values from the .env file.
No hardcoded URLs or secrets in this file.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.core.config import settings
from app.core.database import register_models
from app.core.middleware import LoggingAndExceptionMiddleware

# Import routers
from app.routers.auth import router as auth_router
from app.routers.interviews import router as interviews_router
from app.routers.results import router as results_router
from app.routers.users import router as users_router
from app.routers.admin import router as admin_router
from app.routers.coding_router import router as coding_router
from app.routers.resume_router import router as resume_router
from app.routers.integrity import router as integrity_router

# Register SQLAlchemy models without opening a database connection or
# modifying the database schema.
register_models()

# ------------------------------------------------------------------
# Ensure upload directory exists
# ------------------------------------------------------------------

os.makedirs(settings.UPLOAD_DIR, exist_ok=True)

# ------------------------------------------------------------------
# FastAPI Application
# ------------------------------------------------------------------

app = FastAPI(
    title="IntervAI API",
    description="AI Mock Interview Platform Backend",
    version="1.0.0",
    docs_url=None if settings.is_production else "/docs",
    redoc_url=None if settings.is_production else "/redoc",
)

# ------------------------------------------------------------------
# Middleware
# ------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(LoggingAndExceptionMiddleware)

# ------------------------------------------------------------------
# Register Routers
# ------------------------------------------------------------------

app.include_router(auth_router)
app.include_router(interviews_router)
app.include_router(results_router)
app.include_router(users_router)
app.include_router(admin_router)
app.include_router(coding_router)
app.include_router(resume_router)
app.include_router(integrity_router)

# ------------------------------------------------------------------
# Health Routes
# ------------------------------------------------------------------

@app.get("/", tags=["Health"])
def root():
    return {
        "status": "ok",
        "app": "IntervAI API",
        "version": "1.0.0",
        "environment": settings.ENVIRONMENT,
    }


@app.get("/ping", tags=["Health"])
def ping():
    return {"ping": "pong"}
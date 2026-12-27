
"""
config.py — Centralised application settings.

All environment variables are loaded from the .env file or the
system environment.

Loading priority:
  1. System environment variables
  2. .env file
  3. Default values defined in this class

Import `settings` anywhere in the application.
Avoid reading os.environ directly.
"""

import warnings
from typing import List

from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Database ─────────────────────────────────────────────────────────

    DATABASE_URL: str = (
        "mysql+pymysql://USER:PASSWORD@localhost:3306/intervai"
    )

    # ── JWT Authentication ───────────────────────────────────────────────

    SECRET_KEY: str = (
        "CHANGE_ME_generate_with_secrets_token_hex_32"
    )

    ALGORITHM: str = "HS256"

    # Token lifetime: 7 days
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── AI Providers ─────────────────────────────────────────────────────

    # Existing variable name retained for compatibility.
    # Used for OpenRouter if that is how your AI client is configured.
    OPENAI_API_KEY: str = ""

    # Direct OpenAI API key, used for services such as Whisper.
    OPENAI_DIRECT_API_KEY: str = ""

    # Google Gemini API key.
    GEMINI_API_KEY: str = ""

    # ── Google OAuth ─────────────────────────────────────────────────────

    GOOGLE_CLIENT_ID: str = ""

    # ── File Storage ─────────────────────────────────────────────────────

    UPLOAD_DIR: str = "uploads/audio"

    # ── CORS ─────────────────────────────────────────────────────────────

    CORS_ORIGINS: str = (
        "http://localhost:5173,"
        "http://localhost:5174,"
        "http://localhost:3000"
    )

    # ── Application Environment ──────────────────────────────────────────

    ENVIRONMENT: str = "development"

    # ── Coding Round Settings ────────────────────────────────────────────

    CODING_QUESTION_COUNT: int = 2

    # ── JWT Secret Validation ────────────────────────────────────────────

    @field_validator("SECRET_KEY")
    @classmethod
    def validate_secret_key(cls, value: str) -> str:

        if value.startswith("CHANGE_ME"):
            raise ValueError(
                "SECRET_KEY is still using the placeholder. "
                "Generate a secure key using: "
                "python -c \"import secrets; "
                "print(secrets.token_hex(32))\""
            )

        if len(value) < 64:
            raise ValueError(
                "SECRET_KEY must contain at least 64 characters."
            )

        return value

    # ── Environment Validation ──────────────────────────────────────────

    @field_validator("ENVIRONMENT")
    @classmethod
    def validate_environment(cls, value: str) -> str:

        value = value.strip().lower()

        allowed_environments = {
            "development",
            "production",
            "testing",
        }

        if value not in allowed_environments:
            raise ValueError(
                f"Invalid ENVIRONMENT: {value}. "
                f"Allowed values: {allowed_environments}"
            )

        return value

    # ── Database Validation ──────────────────────────────────────────────

    @field_validator("DATABASE_URL")
    @classmethod
    def validate_database_url(cls, value: str) -> str:

        if not value.strip():
            raise ValueError("DATABASE_URL cannot be empty.")

        if "USER:PASSWORD" in value:
            raise ValueError(
                "DATABASE_URL still contains placeholder credentials."
            )

        return value

    # ── Coding Question Validation ───────────────────────────────────────

    @field_validator("CODING_QUESTION_COUNT")
    @classmethod
    def validate_coding_question_count(cls, value: int) -> int:

        if value < 1:
            raise ValueError(
                "CODING_QUESTION_COUNT must be at least 1."
            )

        return value

    # ── Production Configuration Validation ──────────────────────────────

    @model_validator(mode="after")
    def validate_production_settings(self):

        if self.ENVIRONMENT == "production":

            if "localhost" in self.DATABASE_URL.lower():
                raise ValueError(
                    "Production DATABASE_URL cannot use localhost."
                )

            if "127.0.0.1" in self.DATABASE_URL:
                raise ValueError(
                    "Production DATABASE_URL cannot use 127.0.0.1."
                )

            if not self.GOOGLE_CLIENT_ID:
                warnings.warn(
                    "GOOGLE_CLIENT_ID is not configured.",
                    stacklevel=2,
                )

        return self

    # ── CORS Origins ────────────────────────────────────────────────────

    @property
    def cors_origins_list(self) -> List[str]:
        """
        Convert comma-separated CORS origins into a clean list.
        """

        return [
            origin.strip()
            for origin in self.CORS_ORIGINS.split(",")
            if origin.strip()
        ]

    # ── Environment Properties ───────────────────────────────────────────

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT == "production"

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT == "development"

    @property
    def is_testing(self) -> bool:
        return self.ENVIRONMENT == "testing"


# ── Application Settings Singleton ───────────────────────────────────────

settings = Settings()

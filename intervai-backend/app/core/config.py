"""
config.py — Centralised settings loaded from environment / .env file.

All environment variables are defined here with types, defaults, and
validation. Import `settings` anywhere in the app — never read
os.environ directly.

Loading order (Pydantic-settings):
  1. .env file  (if it exists)
  2. Environment variables  (override .env)
  3. Default values defined in the class  (fallback)
"""

from typing import List
from pydantic import field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file        = ".env",
        env_file_encoding = "utf-8",
        case_sensitive  = False,   # VITE_API_URL and vite_api_url are the same
        extra           = "ignore", # silently ignore unknown env vars
    )

    # ── Database ─────────────────────────────────────────────────────────────
    # mysql+pymysql://USER:PASSWORD@localhost:3306/intervai
    # Special chars in password must be URL-encoded: @ → %40
    DATABASE_URL: str = "mysql+pymysql://USER:PASSWORD@localhost:3306/intervai"

    # ── JWT ───────────────────────────────────────────────────────────────────
    # Generate: python -c "import secrets; print(secrets.token_hex(32))"
    SECRET_KEY: str = "CHANGE_ME_generate_with_secrets_token_hex_32"
    ALGORITHM: str  = "HS256"
    # Token lifetime in minutes  (default 7 days)
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 10080
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30

    # ── OpenAI ────────────────────────────────────────────────────────────────
    OPENAI_API_KEY: str = ""           # OpenRouter key (sk-or-v1-...) for GPT-4o
    OPENAI_DIRECT_API_KEY: str = ""    # Real OpenAI key (sk-...) for Whisper audio transcription

    # ── Google Gemini ─────────────────────────────────────────────────────────
    # Used for per-answer evaluation/scoring with the full rubric
    # Get one at: https://aistudio.google.com/apikey
    GEMINI_API_KEY: str = ""

    # ── Google OAuth ──────────────────────────────────────────────────────────
    # OAuth 2.0 Client ID from Google Cloud Console.
    # Used to verify Google ID tokens on POST /auth/google.
    # Get one at: https://console.cloud.google.com/apis/credentials
    GOOGLE_CLIENT_ID: str = ""


    # ── File storage ─────────────────────────────────────────────────────────
    # Relative to project root — created automatically on first upload
    UPLOAD_DIR: str = "uploads/audio"

    # ── CORS ──────────────────────────────────────────────────────────────────
    # Stored as comma-separated string in .env; parsed into list by validator.
    # Example: CORS_ORIGINS=http://localhost:5173,https://yourdomain.com
    CORS_ORIGINS: str = "http://localhost:5173,http://localhost:5174,http://localhost:3000"

    # ── App environment ───────────────────────────────────────────────────────
    ENVIRONMENT: str = "development"  # "development" | "production"

    # ── Coding Round Settings ──────────────────────────────────────────────────
    CODING_QUESTION_COUNT: int = 2

    # ── Computed / validated ──────────────────────────────────────────────────
    @field_validator("SECRET_KEY")
    @classmethod
    def secret_key_must_be_strong(cls, v: str) -> str:
        if v.startswith("CHANGE_ME"):
            import warnings
            warnings.warn(
                "SECRET_KEY is still the placeholder value. "
                "Generate one with: python -c \"import secrets; print(secrets.token_hex(32))\"",
                stacklevel=2,
            )
        if len(v) < 32:
            raise ValueError("SECRET_KEY must be at least 32 characters long.")
        return v

    @field_validator("OPENAI_API_KEY")
    @classmethod
    def warn_if_openai_missing(cls, v: str) -> str:
        if not v:
            import warnings
            warnings.warn(
                "OPENAI_API_KEY is not set. "
                "GPT-4o question generation and Whisper transcription will fail.",
                stacklevel=2,
            )
        return v

    @property
    def cors_origins_list(self) -> List[str]:
        """Parse CORS_ORIGINS string into a list of stripped origin URLs."""
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

    @property
    def is_development(self) -> bool:
        return self.ENVIRONMENT.lower() == "development"


# Singleton — import this everywhere
settings = Settings()

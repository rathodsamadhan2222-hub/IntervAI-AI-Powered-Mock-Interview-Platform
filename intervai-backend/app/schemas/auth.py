from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import Optional


class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class GoogleAuthRequest(BaseModel):
    """Body for POST /auth/google — frontend sends the raw Google ID token."""
    id_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    # Included so the frontend can show the avatar immediately after login
    user: Optional["UserResponse"] = None


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    role: str
    created_at: datetime
    # OAuth fields — may be None for email/password users
    avatar_url: Optional[str] = None
    provider: str = "email"
    email_verified: bool = False

    class Config:
        from_attributes = True


# Needed for forward reference in TokenResponse
TokenResponse.model_rebuild()

"""
google_auth_service.py — Google ID Token verification and user management.

Verification strategy: call Google's tokeninfo endpoint
  (https://oauth2.googleapis.com/tokeninfo?id_token=TOKEN)
This is the simplest approach — no extra dependencies needed.
For high-throughput production you would verify the JWT signature locally
using google-auth library, but the tokeninfo endpoint is perfectly fine for
most apps and is officially supported by Google.

Exported functions:
  verify_google_token(id_token)         → dict (Google payload)
  get_or_create_google_user(db, payload) → User
"""

import httpx
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.core.config import settings
from app.models.user import User


# ─── Token verification ───────────────────────────────────────────────────────

async def verify_google_token(id_token: str) -> dict:
    """
    Verify a Google ID token by calling the Google tokeninfo endpoint.

    Returns the decoded payload on success. Raises HTTPException on failure.

    Validates:
    - Token is valid and not expired (Google's server checks this)
    - audience (aud) matches our GOOGLE_CLIENT_ID
    - email_verified is true
    """
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Google OAuth is not configured on the server. Set GOOGLE_CLIENT_ID in .env",
        )

    url = f"https://oauth2.googleapis.com/tokeninfo?id_token={id_token}"

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
    except httpx.RequestError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Failed to reach Google authentication servers: {exc}",
        )

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired Google ID token.",
        )

    payload = response.json()

    # ── Validate audience ─────────────────────────────────────────────────────
    # The 'aud' field must match our Client ID — prevents token substitution attacks
    if payload.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google token audience mismatch. Token was not issued for this app.",
        )

    # ── Validate email verification ───────────────────────────────────────────
    if payload.get("email_verified") not in (True, "true"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account email is not verified. Please verify your Google email first.",
        )

    return payload


# ─── User management ──────────────────────────────────────────────────────────

def get_or_create_google_user(db: Session, payload: dict) -> User:
    """
    Given a verified Google token payload, find or create the corresponding User.

    Logic:
    1. Look up by google_id  → already linked, return user
    2. Look up by email      → existing email/password user → link Google account
    3. Neither found         → create brand-new Google user

    Fields extracted from payload:
      sub         → google_id (stable unique identifier — prefer over email)
      email       → used for email look-up and stored on new users
      name        → display name
      picture     → avatar URL
      email_verified → stored on user
    """
    google_id   = payload["sub"]           # 'sub' is the stable Google user ID
    email       = payload.get("email", "").lower().strip()
    name        = payload.get("name") or email.split("@")[0]
    avatar_url  = payload.get("picture")
    email_verified = payload.get("email_verified") in (True, "true")

    # 1. Already linked via google_id
    user = db.query(User).filter(User.google_id == google_id).first()
    if user:
        # Refresh avatar / name in case they changed on Google's side
        user.avatar_url     = avatar_url
        user.email_verified = email_verified
        db.commit()
        db.refresh(user)
        return user

    # 2. Existing email/password account — link the Google account
    user = db.query(User).filter(User.email == email).first()
    if user:
        user.google_id      = google_id
        user.avatar_url     = avatar_url or user.avatar_url
        user.email_verified = email_verified
        user.provider       = "hybrid"       # now supports both auth methods
        db.commit()
        db.refresh(user)
        return user

    # 3. Brand new Google user
    user = User(
        name           = name,
        email          = email,
        hashed_password = None,             # Google users have no password
        role           = "candidate",
        provider       = "google",
        google_id      = google_id,
        avatar_url     = avatar_url,
        email_verified = email_verified,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user

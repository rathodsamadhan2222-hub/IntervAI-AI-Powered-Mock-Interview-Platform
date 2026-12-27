import hashlib
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.models.auth import AuthRefreshToken
from app.models.user import User
from app.schemas.auth import (
    GoogleAuthRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)
from app.services.google_auth_service import (
    get_or_create_google_user,
    verify_google_token,
)


class RefreshRequest(BaseModel):
    refresh_token: str


def _token_hash(jti: str) -> str:
    return hashlib.sha256(jti.encode("utf-8")).hexdigest()


def _issue_token_pair(
    db: Session,
    user: User,
    family_id: str | None = None,
    commit: bool = True,
) -> TokenResponse:
    claims = {"sub": str(user.id)}

    access_token = create_access_token(claims)
    refresh_token = create_refresh_token(claims, family_id=family_id)

    refresh_claims = decode_token(
        refresh_token,
        expected_type="refresh",
    )

    if refresh_claims is None:
        raise RuntimeError("Generated refresh token failed validation")

    refresh_expiry = (
        datetime.fromtimestamp(
            refresh_claims["exp"],
            tz=timezone.utc,
        ).replace(tzinfo=None)
    )

    db.add(
        AuthRefreshToken(
            user_id=user.id,
            jti_hash=_token_hash(refresh_claims["jti"]),
            family_id=refresh_claims["family_id"],
            expires_at=refresh_expiry,
        )
    )

    if commit:
        db.commit()

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


def _revoke_family(db: Session, family_id: str) -> None:
    db.query(AuthRefreshToken).filter(
        AuthRefreshToken.family_id == family_id,
        AuthRefreshToken.revoked_at.is_(None),
    ).update(
        {
            AuthRefreshToken.revoked_at: datetime.utcnow(),
        },
        synchronize_session=False,
    )

    db.commit()


def _unauthorized_refresh() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid or expired refresh token",
    )


router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/google", response_model=TokenResponse)
async def google_login(
    data: GoogleAuthRequest,
    db: Session = Depends(get_db),
):
    """
    Verifies the Google ID token, finds or creates the user,
    and returns application access and refresh tokens.
    """
    google_payload = await verify_google_token(data.id_token)

    user = get_or_create_google_user(db, google_payload)

    token_response = _issue_token_pair(db, user)

    user_response = UserResponse.from_orm(user)
    token_response.user = user_response

    return token_response


@router.post("/register", response_model=TokenResponse)
def register(
    data: RegisterRequest,
    db: Session = Depends(get_db),
):
    existing_user = (
        db.query(User)
        .filter(User.email == data.email)
        .first()
    )

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )

    user = User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role="candidate",
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return _issue_token_pair(db, user)


@router.post("/login", response_model=TokenResponse)
def login(
    form: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    user = (
        db.query(User)
        .filter(User.email == form.username)
        .first()
    )

    if not user or not verify_password(
        form.password,
        user.hashed_password,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )

    return _issue_token_pair(db, user)


@router.get("/me", response_model=UserResponse)
def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    payload: RefreshRequest,
    db: Session = Depends(get_db),
):
    token_data = decode_token(
        payload.refresh_token,
        expected_type="refresh",
    )

    if token_data is None:
        raise _unauthorized_refresh()

    old_hash = _token_hash(token_data["jti"])

    record = (
        db.query(AuthRefreshToken)
        .filter(AuthRefreshToken.jti_hash == old_hash)
        .with_for_update()
        .first()
    )

    if record is None:
        raise _unauthorized_refresh()

    if (
        record.family_id != token_data["family_id"]
        or record.user_id != int(token_data["sub"])
    ):
        raise _unauthorized_refresh()

    if record.revoked_at is not None:
        if record.replaced_by_jti_hash:
            _revoke_family(db, record.family_id)

        raise _unauthorized_refresh()

    if record.expires_at <= datetime.utcnow():
        raise _unauthorized_refresh()

    user = (
        db.query(User)
        .filter(User.id == record.user_id)
        .first()
    )

    if user is None:
        raise _unauthorized_refresh()

    # Generate the replacement token without committing yet.
    next_response = _issue_token_pair(
        db,
        user,
        family_id=record.family_id,
        commit=False,
    )

    next_claims = decode_token(
        next_response.refresh_token,
        expected_type="refresh",
    )

    if next_claims is None:
        raise RuntimeError("Generated refresh token failed validation")

    next_hash = _token_hash(next_claims["jti"])

    # Revoke the old token and link it to the replacement token.
    consumed = db.execute(
        update(AuthRefreshToken)
        .where(
            AuthRefreshToken.id == record.id,
            AuthRefreshToken.revoked_at.is_(None),
        )
        .values(
            revoked_at=datetime.utcnow(),
            replaced_by_jti_hash=next_hash,
        )
    )

    if consumed.rowcount != 1:
        db.rollback()
        raise _unauthorized_refresh()

    # Commit the replacement and old-token revocation together.
    try:
        db.commit()
    except Exception:
        db.rollback()
        raise

    return next_response


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    payload: RefreshRequest,
    db: Session = Depends(get_db),
):
    token_data = decode_token(
        payload.refresh_token,
        expected_type="refresh",
    )

    if token_data is None:
        raise _unauthorized_refresh()

    record = (
        db.query(AuthRefreshToken)
        .filter(
            AuthRefreshToken.jti_hash
            == _token_hash(token_data["jti"])
        )
        .with_for_update()
        .first()
    )

    if record is None:
        return Response(
            status_code=status.HTTP_204_NO_CONTENT,
        )

    if (
        record.family_id != token_data["family_id"]
        or record.user_id != int(token_data["sub"])
    ):
        raise _unauthorized_refresh()

    _revoke_family(db, record.family_id)

    return Response(
        status_code=status.HTTP_204_NO_CONTENT,
    )
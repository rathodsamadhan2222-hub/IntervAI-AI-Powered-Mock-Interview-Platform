from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, get_current_user
from app.models.user import User
from app.schemas.auth import RegisterRequest, TokenResponse, UserResponse, GoogleAuthRequest
from app.services.google_auth_service import verify_google_token, get_or_create_google_user
from pydantic import BaseModel

class RefreshRequest(BaseModel):
    refresh_token: str

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/google", response_model=TokenResponse)
async def google_login(data: GoogleAuthRequest, db: Session = Depends(get_db)):
    """
    Endpoint for Google Sign-In. Verifies the ID token with Google's servers,
    finds or creates/links a user account, and returns an application JWT.
    """
    google_payload = await verify_google_token(data.id_token)
    user = get_or_create_google_user(db, google_payload)
    
    # Generate the local JWT access token
    token = create_access_token({"sub": str(user.id)})
    
    # Return token response along with user details
    user_response = UserResponse.from_orm(user)
    return TokenResponse(access_token=token, user=user_response)


@router.post("/register", response_model=TokenResponse)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        name=data.name,
        email=data.email,
        hashed_password=hash_password(data.password),
        role="candidate",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token)


@router.post("/login", response_model=TokenResponse)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
        )
    token = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=token)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.post("/refresh", response_model=TokenResponse)
def refresh_token(
    payload: RefreshRequest,
    db: Session = Depends(get_db),
):
    """
    Accepts { refresh_token: str } and issues a new access token.
    The refresh token is the previous access token (stateless JWT strategy).
    For a production app, use a separate long-lived refresh token with a
    revocation list — this implementation reuses the JWT for simplicity.
    """
    from fastapi import HTTPException, status as http_status
    from app.core.security import decode_token

    rt = payload.refresh_token
    token_data = decode_token(rt)
    if not token_data:
        raise HTTPException(
            status_code=http_status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    user_id = token_data.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    from app.models.user import User as UserModel
    user = db.query(UserModel).filter(UserModel.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    new_access = create_access_token({"sub": str(user.id)})
    return TokenResponse(access_token=new_access)

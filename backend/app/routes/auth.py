"""Authentication REST endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthConfigResponse,
    GoogleLoginRequest,
    LoginRequest,
    RegisterRequest,
    TokenResponse,
    UserSummary,
)
from app.services.auth_service import (
    authenticate_google_user,
    authenticate_user,
    register_user,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.get("/config", response_model=AuthConfigResponse)
def get_auth_config():
    """Return public authentication configuration (such as Google Client ID)."""
    settings = get_settings()
    cid = settings.google_client_id.strip() or None
    return AuthConfigResponse(google_enabled=bool(cid), google_client_id=cid)


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new user account and return a JWT access token."""
    user, token = register_user(db, payload)
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate an existing user and issue a JWT token."""
    user, token = authenticate_user(db, payload)
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.post("/google", response_model=TokenResponse)
def google_login(payload: GoogleLoginRequest, db: Session = Depends(get_db)):
    """Authenticate or auto-register a user using a verified Google ID token."""
    user, token = authenticate_google_user(db, payload)
    return TokenResponse(access_token=token, user=UserSummary.model_validate(user))


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the currently authenticated user's account summary."""
    return UserSummary.model_validate(current_user)

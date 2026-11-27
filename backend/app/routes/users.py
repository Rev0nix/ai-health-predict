"""User profile and account management endpoints."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.auth import UserSummary
from app.schemas.user import PasswordChangeRequest, UserProfileUpdate
from app.services.auth_service import (
    change_user_password,
    delete_user_account,
    update_user_profile,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/users", tags=["Users"])


@router.get("/profile", response_model=UserSummary)
def get_profile(current_user: User = Depends(get_current_user)):
    """Get authenticated user's profile."""
    return UserSummary.model_validate(current_user)


@router.put("/profile", response_model=UserSummary)
def update_profile(
    payload: UserProfileUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Update authenticated user's profile information."""
    updated = update_user_profile(db, current_user, payload)
    return UserSummary.model_validate(updated)


@router.put("/password", status_code=status.HTTP_200_OK)
def update_password(
    payload: PasswordChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change authenticated user's password."""
    change_user_password(db, current_user, payload)
    return {"message": "Password updated successfully."}


@router.delete("/profile", status_code=status.HTTP_200_OK)
def delete_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Permanently delete user account and all associated health records."""
    delete_user_account(db, current_user)
    return {"message": "Account and associated records permanently deleted."}

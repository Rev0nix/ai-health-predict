"""Authentication and user account service functions."""

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.user import AdminUser, User
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.user import PasswordChangeRequest, UserProfileUpdate
from app.utils.logger import logger
from app.utils.security import create_access_token, hash_password, verify_password


def register_user(db: Session, payload: RegisterRequest) -> tuple[User, str]:
    """Create a new user account with hashed password and return (user, jwt_token)."""
    normalized_email = payload.email.lower().strip()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email address already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        age=payload.age,
        gender=payload.gender,
        role="user",
        is_active=True,
        consent_given=payload.consent_given,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(subject=str(user.id), role=user.role)
    logger.info("Registered new user id=%s", user.id)
    return user, token


def authenticate_user(db: Session, payload: LoginRequest) -> tuple[User, str]:
    """Verify credentials and return (user, jwt_token)."""
    normalized_email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator.",
        )

    token = create_access_token(subject=str(user.id), role=user.role)
    logger.info("User authenticated id=%s role=%s", user.id, user.role)
    return user, token


def update_user_profile(
    db: Session, user: User, payload: UserProfileUpdate
) -> User:
    """Update editable user profile fields."""
    if payload.full_name is not None:
        user.full_name = payload.full_name.strip()
    if payload.age is not None:
        user.age = payload.age
    if payload.gender is not None:
        user.gender = payload.gender
    if payload.consent_given is not None:
        user.consent_given = payload.consent_given

    db.commit()
    db.refresh(user)
    logger.info("Updated profile for user id=%s", user.id)
    return user


def change_user_password(
    db: Session, user: User, payload: PasswordChangeRequest
) -> None:
    """Verify current password and update with a new bcrypt hash."""
    if not verify_password(payload.current_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    user.hashed_password = hash_password(payload.new_password)
    db.commit()
    logger.info("Changed password for user id=%s", user.id)


def delete_user_account(db: Session, user: User) -> None:
    """Permanently delete a user account and all cascading health data."""
    user_id = user.id
    db.delete(user)
    db.commit()
    logger.info("Deleted user account id=%s", user_id)


def ensure_default_admin(db: Session, email: str, password: str) -> None:
    """Seed an admin user when ADMIN_PASSWORD is explicitly configured."""
    if not email or not password:
        return
    normalized_email = email.lower().strip()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        if existing.role != "admin":
            existing.role = "admin"
            db.commit()
        if not existing.admin_profile:
            db.add(AdminUser(user_id=existing.id, admin_level="superadmin"))
            db.commit()
        return

    admin_user = User(
        full_name="System Administrator",
        email=normalized_email,
        hashed_password=hash_password(password),
        age=30,
        gender="unspecified",
        role="admin",
        is_active=True,
        consent_given=True,
    )
    db.add(admin_user)
    db.flush()
    db.add(AdminUser(user_id=admin_user.id, admin_level="superadmin"))
    db.commit()
    logger.info("Bootstrapped admin account id=%s", admin_user.id)

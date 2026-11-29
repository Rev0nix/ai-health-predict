"""Authentication request and response schemas."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    """Schema for new user registration."""

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    age: int = Field(..., ge=13, le=120)
    gender: Optional[str] = Field(default=None, max_length=32)
    consent_given: bool = Field(default=True)


class LoginRequest(BaseModel):
    """Schema for email/password login."""

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserSummary(BaseModel):
    """Public user representation without sensitive password fields."""

    id: int
    full_name: str
    email: EmailStr
    age: Optional[int] = None
    gender: Optional[str] = None
    role: str
    is_active: bool
    consent_given: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    """JWT authentication response."""

    access_token: str
    token_type: str = "bearer"
    user: UserSummary


class GoogleLoginRequest(BaseModel):
    """Schema for Google Identity Services ID token authentication."""

    credential: str = Field(..., min_length=10)
    consent_given: bool = Field(default=True)


class AuthConfigResponse(BaseModel):
    """Public authentication configuration flags."""

    google_enabled: bool
    google_client_id: Optional[str] = None

"""User profile management schemas."""

from typing import Optional
from pydantic import BaseModel, Field


class UserProfileUpdate(BaseModel):
    """Fields allowed when updating user profile."""

    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    age: Optional[int] = Field(default=None, ge=13, le=120)
    gender: Optional[str] = Field(default=None, max_length=32)
    consent_given: Optional[bool] = None


class PasswordChangeRequest(BaseModel):
    """Schema for changing account password."""

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)

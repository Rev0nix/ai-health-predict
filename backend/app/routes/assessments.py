"""Comprehensive health assessment CRUD endpoints."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.assessment import HealthAssessmentCreate, HealthAssessmentResponse
from app.services.assessment_service import (
    create_assessment,
    delete_user_assessment,
    get_user_assessment,
    list_user_assessments,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/assessments", tags=["Health Assessments"])


@router.post("", response_model=HealthAssessmentResponse, status_code=status.HTTP_201_CREATED)
def submit_assessment(
    payload: HealthAssessmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Submit health vital signs, calculate BMI, execute ML risk models, and persist record."""
    return create_assessment(db, current_user, payload)


@router.get("", response_model=List[HealthAssessmentResponse])
def get_assessments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all health assessments created by the current user."""
    return list_user_assessments(db, current_user)


@router.get("/{assessment_id}", response_model=HealthAssessmentResponse)
def get_assessment(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Get a specific health assessment owned by the current user."""
    return get_user_assessment(db, current_user, assessment_id)


@router.delete("/{assessment_id}", status_code=status.HTTP_200_OK)
def delete_assessment(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Delete a health assessment owned by the current user."""
    delete_user_assessment(db, current_user, assessment_id)
    return {"message": "Health assessment deleted."}

"""Comprehensive health assessment orchestration service."""

import json
from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.ml.predict import (
    predict_diabetes,
    predict_general_health,
    predict_heart_disease,
)
from app.models.assessment import HealthAssessment
from app.models.history import HealthHistory
from app.models.prediction import PredictionResult
from app.models.user import User
from app.schemas.assessment import (
    HealthAssessmentCreate,
    HealthAssessmentResponse,
    PredictionSummary,
)
from app.services.prediction_service import _persist_prediction
from app.utils.bmi import calculate_bmi
from app.utils.logger import logger


def _serialize_assessment(record: HealthAssessment) -> HealthAssessmentResponse:
    preds = [
        PredictionSummary(
            id=p.id,
            prediction_type=p.prediction_type,
            model_name=p.model_name,
            risk_score=p.risk_score,
            risk_category=p.risk_category,
            prediction_label=p.prediction_label,
            indicators=json.loads(p.indicators_json),
            recommendations=json.loads(p.recommendations_json),
            disclaimer=p.disclaimer,
            created_at=p.created_at,
        )
        for p in record.predictions
    ]
    return HealthAssessmentResponse(
        id=record.id,
        user_id=record.user_id,
        age=record.age,
        biological_sex=record.biological_sex,
        height_cm=record.height_cm,
        weight_kg=record.weight_kg,
        bmi=record.bmi,
        bmi_category=record.bmi_category,
        systolic_bp=record.systolic_bp,
        diastolic_bp=record.diastolic_bp,
        heart_rate=record.heart_rate,
        blood_glucose=record.blood_glucose,
        cholesterol=record.cholesterol,
        body_temperature=record.body_temperature,
        physical_activity_level=record.physical_activity_level,
        smoking_status=record.smoking_status,
        family_history=record.family_history,
        consent_given=record.consent_given,
        notes=record.notes,
        created_at=record.created_at,
        updated_at=record.updated_at,
        predictions=preds,
    )


def create_assessment(
    db: Session, user: User, payload: HealthAssessmentCreate
) -> HealthAssessmentResponse:
    """Validate consent, compute BMI, run all 3 ML risk models, and store assessment + history."""
    if not payload.consent_given:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User consent is required before storing personal health assessments.",
        )

    bmi_val, bmi_cat = calculate_bmi(payload.height_cm, payload.weight_kg)
    sex_str = payload.biological_sex or "unspecified"

    assessment = HealthAssessment(
        user_id=user.id,
        age=payload.age,
        biological_sex=sex_str,
        height_cm=payload.height_cm,
        weight_kg=payload.weight_kg,
        bmi=bmi_val,
        bmi_category=bmi_cat,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        heart_rate=payload.heart_rate,
        blood_glucose=payload.blood_glucose,
        cholesterol=payload.cholesterol,
        body_temperature=payload.body_temperature,
        physical_activity_level=payload.physical_activity_level,
        smoking_status=payload.smoking_status,
        family_history=payload.family_history,
        consent_given=payload.consent_given,
        notes=payload.notes,
    )
    db.add(assessment)
    db.flush()

    general_res = predict_general_health(
        age=payload.age,
        biological_sex=sex_str,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        bmi=bmi_val,
        cholesterol=payload.cholesterol,
        blood_glucose=payload.blood_glucose,
        heart_rate=payload.heart_rate,
        smoking_status=payload.smoking_status,
        physical_activity_level=payload.physical_activity_level,
    )
    diabetes_res = predict_diabetes(
        age=payload.age,
        blood_glucose=payload.blood_glucose,
        diastolic_bp=payload.diastolic_bp,
        bmi=bmi_val,
        family_history=payload.family_history,
    )
    heart_res = predict_heart_disease(
        age=payload.age,
        biological_sex=sex_str,
        systolic_bp=payload.systolic_bp,
        cholesterol=payload.cholesterol,
        blood_glucose=payload.blood_glucose,
        heart_rate=payload.heart_rate,
    )

    for res in (general_res, diabetes_res, heart_res):
        _persist_prediction(db, user, res, assessment_id=assessment.id)

    history = HealthHistory(
        user_id=user.id,
        assessment_id=assessment.id,
        bmi=bmi_val,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        heart_rate=payload.heart_rate,
        blood_glucose=payload.blood_glucose,
        cholesterol=payload.cholesterol,
        general_risk_score=general_res["risk_score"],
        general_risk_category=general_res["risk_category"],
    )
    db.add(history)
    db.commit()

    saved = (
        db.query(HealthAssessment)
        .options(joinedload(HealthAssessment.predictions))
        .filter(HealthAssessment.id == assessment.id)
        .first()
    )
    logger.info("Created health assessment id=%s for user id=%s", assessment.id, user.id)
    return _serialize_assessment(saved)


def list_user_assessments(db: Session, user: User) -> List[HealthAssessmentResponse]:
    """Return all assessments belonging to the authenticated user."""
    records = (
        db.query(HealthAssessment)
        .options(joinedload(HealthAssessment.predictions))
        .filter(HealthAssessment.user_id == user.id)
        .order_by(HealthAssessment.created_at.desc())
        .all()
    )
    return [_serialize_assessment(r) for r in records]


def get_user_assessment(
    db: Session, user: User, assessment_id: int
) -> HealthAssessmentResponse:
    """Return a single assessment if owned by the user."""
    record = (
        db.query(HealthAssessment)
        .options(joinedload(HealthAssessment.predictions))
        .filter(
            HealthAssessment.id == assessment_id,
            HealthAssessment.user_id == user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Health assessment not found.",
        )
    return _serialize_assessment(record)


def delete_user_assessment(db: Session, user: User, assessment_id: int) -> None:
    """Delete an assessment owned by the authenticated user."""
    record = (
        db.query(HealthAssessment)
        .filter(
            HealthAssessment.id == assessment_id,
            HealthAssessment.user_id == user.id,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Health assessment not found.",
        )
    db.delete(record)
    db.commit()
    logger.info("Deleted assessment id=%s for user id=%s", assessment_id, user.id)

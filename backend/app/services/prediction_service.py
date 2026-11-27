"""Prediction persistence and ML execution service."""

import json
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from app.ml.predict import (
    predict_diabetes,
    predict_general_health,
    predict_heart_disease,
)
from app.models.prediction import PredictionResult
from app.models.user import User
from app.schemas.prediction import (
    DiabetesPredictionRequest,
    GeneralHealthPredictionRequest,
    HeartDiseasePredictionRequest,
    PredictionOutput,
)


def _persist_prediction(
    db: Session,
    user: User,
    result: Dict[str, Any],
    assessment_id: Optional[int] = None,
) -> PredictionResult:
    record = PredictionResult(
        user_id=user.id,
        assessment_id=assessment_id,
        prediction_type=result["prediction_type"],
        model_name=result["model_name"],
        risk_score=result["risk_score"],
        risk_category=result["risk_category"],
        prediction_label=result["prediction_label"],
        indicators_json=json.dumps(result["key_indicators"]),
        recommendations_json=json.dumps(result["wellness_suggestions"]),
        disclaimer=result["disclaimer"],
    )
    db.add(record)
    db.flush()
    return record


def run_diabetes_prediction(
    db: Session, user: User, payload: DiabetesPredictionRequest
) -> PredictionOutput:
    """Execute diabetes risk ML prediction and optionally persist result."""
    res = predict_diabetes(
        age=payload.age,
        blood_glucose=payload.blood_glucose,
        diastolic_bp=payload.diastolic_bp,
        bmi=payload.bmi,
        pregnancies=payload.pregnancies,
        skin_thickness=payload.skin_thickness,
        insulin=payload.insulin,
        diabetes_pedigree=payload.diabetes_pedigree,
        family_history=payload.family_history,
    )
    if payload.save_result:
        rec = _persist_prediction(db, user, res)
        db.commit()
        db.refresh(rec)
        res["id"] = rec.id
        res["created_at"] = rec.created_at
    return PredictionOutput(**res)


def run_heart_prediction(
    db: Session, user: User, payload: HeartDiseasePredictionRequest
) -> PredictionOutput:
    """Execute heart disease risk ML prediction and optionally persist result."""
    res = predict_heart_disease(
        age=payload.age,
        biological_sex=payload.biological_sex,
        systolic_bp=payload.systolic_bp,
        cholesterol=payload.cholesterol,
        blood_glucose=payload.blood_glucose,
        heart_rate=payload.heart_rate,
        chest_pain_type=payload.chest_pain_type,
        exercise_angina=payload.exercise_angina,
        oldpeak=payload.oldpeak,
    )
    if payload.save_result:
        rec = _persist_prediction(db, user, res)
        db.commit()
        db.refresh(rec)
        res["id"] = rec.id
        res["created_at"] = rec.created_at
    return PredictionOutput(**res)


def run_general_prediction(
    db: Session, user: User, payload: GeneralHealthPredictionRequest
) -> PredictionOutput:
    """Execute general health risk ML prediction and optionally persist result."""
    res = predict_general_health(
        age=payload.age,
        biological_sex=payload.biological_sex,
        systolic_bp=payload.systolic_bp,
        diastolic_bp=payload.diastolic_bp,
        bmi=payload.bmi,
        cholesterol=payload.cholesterol,
        blood_glucose=payload.blood_glucose,
        heart_rate=payload.heart_rate,
        smoking_status=payload.smoking_status,
        physical_activity_level=payload.physical_activity_level,
    )
    if payload.save_result:
        rec = _persist_prediction(db, user, res)
        db.commit()
        db.refresh(rec)
        res["id"] = rec.id
        res["created_at"] = rec.created_at
    return PredictionOutput(**res)

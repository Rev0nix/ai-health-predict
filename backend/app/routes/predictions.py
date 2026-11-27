"""Disease risk ML prediction endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.ml.predict import get_metrics_report
from app.models.user import User
from app.schemas.prediction import (
    DiabetesPredictionRequest,
    GeneralHealthPredictionRequest,
    HeartDiseasePredictionRequest,
    PredictionOutput,
)
from app.services.prediction_service import (
    run_diabetes_prediction,
    run_general_prediction,
    run_heart_prediction,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/predictions", tags=["Predictions"])


@router.get("/models-info")
def models_info():
    """Return real evaluation metrics and dataset provenance for all trained ML models."""
    return get_metrics_report()


@router.post("/diabetes", response_model=PredictionOutput)
def predict_diabetes_endpoint(
    payload: DiabetesPredictionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run statistical Diabetes risk prediction."""
    return run_diabetes_prediction(db, current_user, payload)


@router.post("/heart-disease", response_model=PredictionOutput)
def predict_heart_endpoint(
    payload: HeartDiseasePredictionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run statistical Heart Disease risk prediction."""
    return run_heart_prediction(db, current_user, payload)


@router.post("/general", response_model=PredictionOutput)
def predict_general_endpoint(
    payload: GeneralHealthPredictionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Run General Cardiometabolic Health risk prediction."""
    return run_general_prediction(db, current_user, payload)

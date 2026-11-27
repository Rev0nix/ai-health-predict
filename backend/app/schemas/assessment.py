"""Health assessment request and response schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class HealthAssessmentCreate(BaseModel):
    """Input payload for a comprehensive AI health assessment."""

    age: int = Field(..., ge=13, le=120)
    biological_sex: Optional[str] = Field(default="unspecified", max_length=20)
    height_cm: float = Field(..., ge=80.0, le=250.0)
    weight_kg: float = Field(..., ge=20.0, le=350.0)
    systolic_bp: float = Field(..., ge=60.0, le=260.0)
    diastolic_bp: float = Field(..., ge=40.0, le=160.0)
    heart_rate: float = Field(..., ge=30.0, le=220.0)
    blood_glucose: float = Field(..., ge=40.0, le=600.0)
    cholesterol: float = Field(..., ge=80.0, le=600.0)
    body_temperature: float = Field(default=36.8, ge=33.0, le=43.0)
    physical_activity_level: str = Field(..., pattern="^(sedentary|light|moderate|vigorous)$")
    smoking_status: str = Field(..., pattern="^(never|former|current)$")
    family_history: bool = False
    consent_given: bool = True
    notes: Optional[str] = Field(default=None, max_length=1000)


class PredictionSummary(BaseModel):
    """Embedded prediction result returned with an assessment."""

    id: int
    prediction_type: str
    model_name: str
    risk_score: float
    risk_category: str
    prediction_label: str
    indicators: List[Dict[str, Any]]
    recommendations: List[str]
    disclaimer: str
    created_at: datetime


class HealthAssessmentResponse(BaseModel):
    """Full health assessment record with calculated BMI and ML predictions."""

    id: int
    user_id: int
    age: int
    biological_sex: Optional[str]
    height_cm: float
    weight_kg: float
    bmi: float
    bmi_category: str
    systolic_bp: float
    diastolic_bp: float
    heart_rate: float
    blood_glucose: float
    cholesterol: float
    body_temperature: float
    physical_activity_level: str
    smoking_status: str
    family_history: bool
    consent_given: bool
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
    predictions: List[PredictionSummary] = []

    model_config = {"from_attributes": True}

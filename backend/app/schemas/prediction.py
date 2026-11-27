"""Standalone disease risk prediction request and response schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field


class DiabetesPredictionRequest(BaseModel):
    """Inputs aligned with Pima Indians Diabetes model."""

    age: int = Field(..., ge=13, le=120)
    blood_glucose: float = Field(..., ge=40.0, le=600.0, description="Plasma glucose (mg/dL)")
    diastolic_bp: float = Field(..., ge=40.0, le=160.0, description="Diastolic BP (mm Hg)")
    bmi: float = Field(..., ge=10.0, le=80.0, description="Body Mass Index (kg/m^2)")
    pregnancies: Optional[int] = Field(default=None, ge=0, le=20)
    skin_thickness: Optional[float] = Field(default=None, ge=0.0, le=100.0)
    insulin: Optional[float] = Field(default=None, ge=0.0, le=900.0)
    diabetes_pedigree: Optional[float] = Field(default=None, ge=0.05, le=2.5)
    family_history: bool = False
    save_result: bool = True


class HeartDiseasePredictionRequest(BaseModel):
    """Inputs aligned with UCI Cleveland Heart Disease model."""

    age: int = Field(..., ge=13, le=120)
    biological_sex: str = Field(default="male", pattern="^(male|female|other|unspecified)$")
    systolic_bp: float = Field(..., ge=60.0, le=260.0, description="Resting systolic BP (mm Hg)")
    cholesterol: float = Field(..., ge=80.0, le=600.0, description="Serum cholesterol (mg/dL)")
    blood_glucose: float = Field(..., ge=40.0, le=600.0, description="Fasting blood glucose (mg/dL)")
    heart_rate: float = Field(..., ge=30.0, le=220.0, description="Heart rate (bpm)")
    chest_pain_type: Optional[int] = Field(default=None, ge=1, le=4, description="1=typical, 2=atypical, 3=non-anginal, 4=asymptomatic")
    exercise_angina: Optional[bool] = None
    oldpeak: Optional[float] = Field(default=None, ge=0.0, le=7.0)
    save_result: bool = True


class GeneralHealthPredictionRequest(BaseModel):
    """Inputs aligned with Framingham Cardiometabolic & General Health Risk model."""

    age: int = Field(..., ge=13, le=120)
    biological_sex: str = Field(default="male", pattern="^(male|female|other|unspecified)$")
    systolic_bp: float = Field(..., ge=60.0, le=260.0)
    diastolic_bp: float = Field(..., ge=40.0, le=160.0)
    bmi: float = Field(..., ge=10.0, le=80.0)
    cholesterol: float = Field(..., ge=80.0, le=600.0)
    blood_glucose: float = Field(..., ge=40.0, le=600.0)
    heart_rate: float = Field(..., ge=30.0, le=220.0)
    smoking_status: str = Field(default="never", pattern="^(never|former|current)$")
    physical_activity_level: str = Field(default="moderate", pattern="^(sedentary|light|moderate|vigorous)$")
    save_result: bool = True


class PredictionOutput(BaseModel):
    """Structured statistical prediction response."""

    id: Optional[int] = None
    prediction_type: str
    model_name: str
    is_demo_mode: bool = False
    risk_score: float
    risk_category: str
    prediction_label: str
    key_indicators: List[Dict[str, Any]]
    wellness_suggestions: List[str]
    disclaimer: str
    created_at: datetime

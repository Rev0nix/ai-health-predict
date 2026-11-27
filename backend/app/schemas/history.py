"""Health history and trend chart schemas."""

from datetime import datetime
from typing import List
from pydantic import BaseModel


class HealthHistoryItem(BaseModel):
    """Single historical vital-sign and risk snapshot."""

    id: int
    assessment_id: int
    recorded_at: datetime
    bmi: float
    systolic_bp: float
    diastolic_bp: float
    heart_rate: float
    blood_glucose: float
    cholesterol: float
    general_risk_score: float
    general_risk_category: str

    model_config = {"from_attributes": True}


class HealthTrendResponse(BaseModel):
    """Aggregated history data for dashboard and history trend graphs."""

    total_assessments: int
    latest_bmi: float | None = None
    latest_risk_score: float | None = None
    latest_risk_category: str | None = None
    points: List[HealthHistoryItem]

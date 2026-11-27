"""Health history and trend analytics endpoints."""

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.history import HealthHistory
from app.models.user import User
from app.schemas.history import HealthHistoryItem, HealthTrendResponse
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/history", tags=["Health History"])


@router.get("", response_model=List[HealthHistoryItem])
def list_history(
    start_date: Optional[str] = Query(default=None, description="ISO date YYYY-MM-DD"),
    end_date: Optional[str] = Query(default=None, description="ISO date YYYY-MM-DD"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List user's historical health assessment snapshots with optional date filtering."""
    query = db.query(HealthHistory).filter(HealthHistory.user_id == current_user.id)

    if start_date:
        start_dt = datetime.fromisoformat(start_date).replace(tzinfo=timezone.utc)
        query = query.filter(HealthHistory.recorded_at >= start_dt)
    if end_date:
        end_dt = datetime.fromisoformat(end_date).replace(
            hour=23, minute=59, second=59, tzinfo=timezone.utc
        )
        query = query.filter(HealthHistory.recorded_at <= end_dt)

    rows = query.order_by(HealthHistory.recorded_at.desc()).all()
    return [HealthHistoryItem.model_validate(row) for row in rows]


@router.get("/trends", response_model=HealthTrendResponse)
def get_trends(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return chronological vital sign and risk score series for trend charts."""
    rows = (
        db.query(HealthHistory)
        .filter(HealthHistory.user_id == current_user.id)
        .order_by(HealthHistory.recorded_at.asc())
        .all()
    )
    latest = rows[-1] if rows else None
    return HealthTrendResponse(
        total_assessments=len(rows),
        latest_bmi=latest.bmi if latest else None,
        latest_risk_score=latest.general_risk_score if latest else None,
        latest_risk_category=latest.general_risk_category if latest else None,
        points=[HealthHistoryItem.model_validate(row) for row in rows],
    )

"""Administrator operational overview and privacy-preserving activity telemetry."""

from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.ml.predict import get_metrics_report
from app.models.assessment import HealthAssessment
from app.models.chat import ChatMessage
from app.models.prediction import PredictionResult
from app.models.user import AdminUser, User
from app.schemas.admin import AdminDashboardResponse, AdminUserOverview, UserStatusUpdate


def build_admin_dashboard(db: Session) -> AdminDashboardResponse:
    """Assemble aggregate system statistics, ML metrics, and non-PHI user list."""
    total_users = db.query(func.count(User.id)).scalar() or 0
    active_users = db.query(func.count(User.id)).filter(User.is_active.is_(True)).scalar() or 0
    total_assessments = db.query(func.count(HealthAssessment.id)).scalar() or 0
    total_predictions = db.query(func.count(PredictionResult.id)).scalar() or 0
    total_chat_messages = db.query(func.count(ChatMessage.id)).scalar() or 0

    counts_by_user = dict(
        db.query(HealthAssessment.user_id, func.count(HealthAssessment.id))
        .group_by(HealthAssessment.user_id)
        .all()
    )

    users = db.query(User).order_by(User.created_at.desc()).limit(50).all()
    user_overviews = [
        AdminUserOverview(
            id=u.id,
            full_name=u.full_name,
            email=u.email,
            role=u.role,
            is_active=u.is_active,
            assessment_count=counts_by_user.get(u.id, 0),
            created_at=u.created_at,
        )
        for u in users
    ]

    # De-identified recent system events (no personal vital signs exposed)
    recent_assessments = (
        db.query(HealthAssessment.id, HealthAssessment.created_at)
        .order_by(HealthAssessment.created_at.desc())
        .limit(8)
        .all()
    )
    recent_predictions = (
        db.query(
            PredictionResult.id,
            PredictionResult.prediction_type,
            PredictionResult.risk_category,
            PredictionResult.created_at,
        )
        .order_by(PredictionResult.created_at.desc())
        .limit(8)
        .all()
    )

    activity = [
        {
            "event_type": "Health Assessment Completed",
            "reference": f"Assessment #{row.id}",
            "detail": "De-identified screening record saved",
            "timestamp": row.created_at.isoformat(),
        }
        for row in recent_assessments
    ] + [
        {
            "event_type": "ML Risk Prediction",
            "reference": f"Prediction #{row.id}",
            "detail": f"{row.prediction_type} ({row.risk_category} tier)",
            "timestamp": row.created_at.isoformat(),
        }
        for row in recent_predictions
    ]
    activity.sort(key=lambda item: item["timestamp"], reverse=True)

    return AdminDashboardResponse(
        total_users=total_users,
        active_users=active_users,
        total_assessments=total_assessments,
        total_predictions=total_predictions,
        total_chat_messages=total_chat_messages,
        system_status="healthy",
        model_metrics=get_metrics_report(),
        recent_activity=activity[:12],
        users=user_overviews,
        disclaimer=(
            "Privacy Guardrail: Administrators view aggregate operational statistics, "
            "ML evaluation metrics, and account status only. Individual medical inputs "
            "are not exposed on the admin console."
        ),
        generated_at=datetime.now(timezone.utc),
    )


def update_user_account_by_admin(
    db: Session, admin_user: User, target_user_id: int, payload: UserStatusUpdate
) -> AdminUserOverview:
    """Allow admin to activate/deactivate an account or change role."""
    target = db.query(User).filter(User.id == target_user_id).first()
    if not target:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Target user not found."
        )
    if target.id == admin_user.id and payload.is_active is False:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Administrators cannot deactivate their own account.",
        )

    if payload.is_active is not None:
        target.is_active = payload.is_active
    if payload.role is not None:
        if payload.role not in ("user", "admin"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Role must be 'user' or 'admin'.",
            )
        target.role = payload.role
        if payload.role == "admin" and not target.admin_profile:
            db.add(AdminUser(user_id=target.id, admin_level="standard"))

    if admin_user.admin_profile:
        admin_user.admin_profile.last_admin_action = (
            f"Updated user #{target.id} (active={target.is_active}, role={target.role})"
        )

    db.commit()
    db.refresh(target)
    count = (
        db.query(func.count(HealthAssessment.id))
        .filter(HealthAssessment.user_id == target.id)
        .scalar()
        or 0
    )
    return AdminUserOverview(
        id=target.id,
        full_name=target.full_name,
        email=target.email,
        role=target.role,
        is_active=target.is_active,
        assessment_count=count,
        created_at=target.created_at,
    )

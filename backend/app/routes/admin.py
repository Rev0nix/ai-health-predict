"""Administrator dashboard and user management endpoints."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.admin import AdminDashboardResponse, AdminUserOverview, UserStatusUpdate
from app.services.admin_service import build_admin_dashboard, update_user_account_by_admin
from app.utils.security import get_current_admin

router = APIRouter(prefix="/api/admin", tags=["Admin"])


@router.get("/dashboard", response_model=AdminDashboardResponse)
def get_admin_dashboard(
    _admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Return aggregate system statistics, ML model metrics, and user overview."""
    return build_admin_dashboard(db)


@router.patch("/users/{user_id}", response_model=AdminUserOverview)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    admin_user: User = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    """Update a user's active status or role."""
    return update_user_account_by_admin(db, admin_user, user_id, payload)

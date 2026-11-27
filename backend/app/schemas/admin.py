"""Administrator dashboard and ML metrics schemas."""

from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel


class AdminUserOverview(BaseModel):
    """De-identified user account summary for admin user management."""

    id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    assessment_count: int
    created_at: datetime


class AdminDashboardResponse(BaseModel):
    """System-wide operational metrics and ML model evaluation report."""

    total_users: int
    active_users: int
    total_assessments: int
    total_predictions: int
    total_chat_messages: int
    system_status: str
    model_metrics: Dict[str, Any]
    recent_activity: List[Dict[str, Any]]
    users: List[AdminUserOverview]
    disclaimer: str
    generated_at: datetime


class UserStatusUpdate(BaseModel):
    """Allow admin to toggle user active status or role."""

    is_active: Optional[bool] = None
    role: Optional[str] = None

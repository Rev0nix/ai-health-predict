"""Export all SQLAlchemy ORM models so metadata registration is automatic."""

from app.models.assessment import HealthAssessment
from app.models.chat import ChatMessage
from app.models.history import HealthHistory
from app.models.prediction import PredictionResult
from app.models.user import AdminUser, User

__all__ = [
    "User",
    "AdminUser",
    "HealthAssessment",
    "PredictionResult",
    "HealthHistory",
    "ChatMessage",
]

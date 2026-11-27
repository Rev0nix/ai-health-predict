"""HealthHistory SQLAlchemy model."""

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.user import utcnow


class HealthHistory(Base):
    """Time-series snapshot of user measurements and overall risk for trend charts."""

    __tablename__ = "health_history"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assessment_id = Column(
        Integer,
        ForeignKey("health_assessments.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    recorded_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    bmi = Column(Float, nullable=False)
    systolic_bp = Column(Float, nullable=False)
    diastolic_bp = Column(Float, nullable=False)
    heart_rate = Column(Float, nullable=False)
    blood_glucose = Column(Float, nullable=False)
    cholesterol = Column(Float, nullable=False)
    general_risk_score = Column(Float, nullable=False)
    general_risk_category = Column(String(32), nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User", back_populates="history_entries")
    assessment = relationship("HealthAssessment", back_populates="history_entry")

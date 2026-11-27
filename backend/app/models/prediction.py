"""PredictionResult SQLAlchemy model."""

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.user import utcnow


class PredictionResult(Base):
    """Stores statistical ML risk estimation results."""

    __tablename__ = "prediction_results"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    assessment_id = Column(
        Integer,
        ForeignKey("health_assessments.id", ondelete="CASCADE"),
        nullable=True,
        index=True,
    )
    prediction_type = Column(String(40), nullable=False, index=True)
    model_name = Column(String(100), nullable=False)
    risk_score = Column(Float, nullable=False)
    risk_category = Column(String(32), nullable=False)
    prediction_label = Column(String(80), nullable=False)
    indicators_json = Column(Text, nullable=False)
    recommendations_json = Column(Text, nullable=False)
    disclaimer = Column(Text, nullable=False)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User", back_populates="predictions")
    assessment = relationship("HealthAssessment", back_populates="predictions")

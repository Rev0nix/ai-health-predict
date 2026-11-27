"""HealthAssessment SQLAlchemy model."""

from sqlalchemy import Boolean, Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base
from app.models.user import utcnow


class HealthAssessment(Base):
    """Stores user-submitted health vital signs and lifestyle indicators."""

    __tablename__ = "health_assessments"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    age = Column(Integer, nullable=False)
    biological_sex = Column(String(20), nullable=True)
    height_cm = Column(Float, nullable=False)
    weight_kg = Column(Float, nullable=False)
    bmi = Column(Float, nullable=False)
    bmi_category = Column(String(32), nullable=False)

    systolic_bp = Column(Float, nullable=False)
    diastolic_bp = Column(Float, nullable=False)
    heart_rate = Column(Float, nullable=False)
    blood_glucose = Column(Float, nullable=False)
    cholesterol = Column(Float, nullable=False)
    body_temperature = Column(Float, nullable=False)
    physical_activity_level = Column(String(32), nullable=False)
    smoking_status = Column(String(32), nullable=False)
    family_history = Column(Boolean, default=False, nullable=False)
    consent_given = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user = relationship("User", back_populates="assessments")
    predictions = relationship(
        "PredictionResult", back_populates="assessment", cascade="all, delete-orphan"
    )
    history_entry = relationship(
        "HealthHistory",
        back_populates="assessment",
        uselist=False,
        cascade="all, delete-orphan",
    )

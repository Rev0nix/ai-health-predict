"""Conversation history persistence and health context retrieval."""

from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.assessment import HealthAssessment
from app.models.chat import ChatMessage
from app.models.user import User


def get_recent_conversation_turns(
    db: Session, user: User, limit: int = 16
) -> List[Dict[str, str]]:
    """Retrieve recent non-empty user/assistant turns chronologically for LLM context."""
    rows = (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id)
        .order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc())
        .limit(limit)
        .all()
    )
    rows.reverse()
    return [{"role": row.role, "content": row.content} for row in rows]


def get_user_chat_history(db: Session, user: User) -> List[ChatMessage]:
    """Return full chronological chat history for a user."""
    return (
        db.query(ChatMessage)
        .filter(ChatMessage.user_id == user.id)
        .order_by(ChatMessage.created_at.asc(), ChatMessage.id.asc())
        .all()
    )


def clear_user_chat_history(db: Session, user: User) -> None:
    """Delete all chat messages belonging to a user."""
    db.query(ChatMessage).filter(ChatMessage.user_id == user.id).delete()
    db.commit()


def build_health_context_summary(db: Session, user: User) -> Optional[str]:
    """Build a concise de-identified summary of the user's latest saved assessment."""
    latest = (
        db.query(HealthAssessment)
        .filter(HealthAssessment.user_id == user.id)
        .order_by(HealthAssessment.created_at.desc())
        .first()
    )
    if not latest:
        return None
    return (
        f"Age: {latest.age}, BMI: {latest.bmi} ({latest.bmi_category}), "
        f"Blood Pressure: {latest.systolic_bp:.0f}/{latest.diastolic_bp:.0f} mmHg, "
        f"Resting Heart Rate: {latest.heart_rate:.0f} bpm, "
        f"Blood Glucose: {latest.blood_glucose:.0f} mg/dL, "
        f"Cholesterol: {latest.cholesterol:.0f} mg/dL, "
        f"Physical Activity: {latest.physical_activity_level}, "
        f"Smoking Status: {latest.smoking_status}."
    )


def save_chat_exchange(
    db: Session,
    user: User,
    user_text: str,
    assistant_text: str,
    used_health_context: bool,
    is_emergency: bool,
) -> tuple[ChatMessage, ChatMessage]:
    """Persist a user message and its assistant response atomically."""
    user_msg = ChatMessage(
        user_id=user.id,
        role="user",
        content=user_text,
        used_health_context=used_health_context,
        is_emergency=is_emergency,
    )
    assistant_msg = ChatMessage(
        user_id=user.id,
        role="assistant",
        content=assistant_text,
        used_health_context=used_health_context,
        is_emergency=is_emergency,
    )
    db.add(user_msg)
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)
    return user_msg, assistant_msg

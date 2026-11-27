"""Chatbot orchestration service: validation, emergency guardrails, context, and AI integration."""

from typing import Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.chat import ChatMessage
from app.models.user import User
from app.services.ai_service import AIProviderError, generate_ai_response
from app.services.conversation_service import (
    build_health_context_summary,
    get_recent_conversation_turns,
    save_chat_exchange,
)

EMERGENCY_KEYWORDS = (
    "chest pain",
    "chest pressure",
    "crushing pain",
    "difficulty breathing",
    "shortness of breath",
    "can't breathe",
    "cannot breathe",
    "heart attack",
    "stroke",
    "slurred speech",
    "face drooping",
    "sudden numbness",
    "severe bleeding",
    "unconscious",
    "fainting",
    "suicidal",
    "kill myself",
    "self-harm",
    "overdose",
    "anaphylaxis",
    "throat swelling",
)

EMERGENCY_GUIDANCE = (
    "### Urgent Safety Notice\n\n"
    "The symptoms you described (such as chest pain, breathing difficulty, stroke warning signs, "
    "severe bleeding, or an acute crisis) may indicate a potentially life-threatening medical emergency.\n\n"
    "- **Call emergency services immediately** (e.g., **911** in the US/Canada, **112** in India/Europe, or your local emergency number) or go to the nearest emergency department.\n"
    "- **Do not drive yourself** if you feel dizzy, faint, short of breath, or have chest discomfort.\n"
    "- If you are experiencing thoughts of self-harm, please reach out to a crisis helpline immediately (such as **988** in the US/Canada or local emergency services)."
)


def detect_emergency(text: str) -> bool:
    """Return True if message contains acute medical emergency indicators."""
    lowered = text.lower()
    return any(keyword in lowered for keyword in EMERGENCY_KEYWORDS)


async def handle_chat_turn(
    db: Session, user: User, message: str, include_health_context: bool
) -> Tuple[ChatMessage, ChatMessage, str]:
    """Validate message, apply emergency guardrails, query AI provider with history, and save turn."""
    cleaned = message.strip()
    if not cleaned:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Message cannot be empty or whitespace only.",
        )

    is_emergency = detect_emergency(cleaned)
    health_context: Optional[str] = None
    used_context = False
    if include_health_context:
        health_context = build_health_context_summary(db, user)
        used_context = health_context is not None

    if is_emergency:
        user_msg, assistant_msg = save_chat_exchange(
            db=db,
            user=user,
            user_text=cleaned,
            assistant_text=EMERGENCY_GUIDANCE,
            used_health_context=used_context,
            is_emergency=True,
        )
        return user_msg, assistant_msg, "emergency_safety"

    history = get_recent_conversation_turns(db, user, limit=16)

    try:
        reply_text, provider_tag = await generate_ai_response(
            user_message=cleaned,
            conversation_history=history,
            health_context=health_context,
        )
    except AIProviderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message)

    user_msg, assistant_msg = save_chat_exchange(
        db=db,
        user=user,
        user_text=cleaned,
        assistant_text=reply_text,
        used_health_context=used_context,
        is_emergency=False,
    )
    return user_msg, assistant_msg, provider_tag

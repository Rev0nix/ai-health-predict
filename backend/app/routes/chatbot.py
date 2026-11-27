"""AI Health Assistant chat endpoints."""

from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.schemas.chat import ChatMessageResponse, ChatRequest, ChatResponse
from app.services.chatbot_service import handle_chat_turn
from app.services.conversation_service import (
    clear_user_chat_history,
    get_user_chat_history,
)
from app.utils.security import get_current_user

router = APIRouter(prefix="/api/chat", tags=["AI Health Assistant"])


@router.post("", response_model=ChatResponse)
async def send_chat_message(
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Send a health question to the configured LLM assistant and return the response."""
    user_msg, assistant_msg, mode = await handle_chat_turn(
        db=db,
        user=current_user,
        message=payload.message,
        include_health_context=payload.include_health_context,
    )
    return ChatResponse(
        user_message=ChatMessageResponse.model_validate(user_msg),
        assistant_message=ChatMessageResponse.model_validate(assistant_msg),
        mode=mode,
    )


@router.get("/history", response_model=List[ChatMessageResponse])
def get_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Retrieve authenticated user's chat history chronologically."""
    messages = get_user_chat_history(db, current_user)
    return [ChatMessageResponse.model_validate(m) for m in messages]


@router.delete("/history", status_code=status.HTTP_200_OK)
def clear_chat_history(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Clear authenticated user's chat messages."""
    clear_user_chat_history(db, current_user)
    return {"message": "Chat history cleared."}

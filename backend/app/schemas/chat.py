"""AI Health Assistant chat schemas."""

from datetime import datetime
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    """Incoming user message for the AI wellness assistant."""

    message: str = Field(..., min_length=1, max_length=2000)
    include_health_context: bool = Field(default=False)


class ChatMessageResponse(BaseModel):
    """Persisted chat message item."""

    id: int
    role: str
    content: str
    used_health_context: bool
    is_emergency: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class ChatResponse(BaseModel):
    """Assistant response wrapper with mode metadata."""

    user_message: ChatMessageResponse
    assistant_message: ChatMessageResponse
    mode: str

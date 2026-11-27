"""Configurable LLM provider integration for the AI Health Assistant."""

from typing import Dict, List, Optional, Tuple
import httpx

from app.config import get_settings
from app.utils.logger import logger


class AIProviderError(Exception):
    """Raised when the configured LLM provider is unavailable or fails."""

    def __init__(self, message: str, status_code: int = 503):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


HEALTH_ASSISTANT_SYSTEM_PROMPT = """You are the AI Health Predict Assistant, a knowledgeable, empathetic, and safety-first preventive healthcare information assistant.

CAPABILITIES:
- Answer conversational health, wellness, nutrition, fitness, sleep, mental stress management, preventive care, diabetes, heart health, blood pressure, cholesterol, BMI, common diseases/symptoms, medical terminology, common laboratory/report values, and general medication uses & safety considerations.
- Understand everyday language, minor spelling errors, and multi-turn follow-up questions using the conversation history provided.
- Tailor response length and structure to the question: concise and direct for simple questions; clear Markdown headings and bullet lists for complex topics.

SAFETY & CLINICAL BOUNDARIES:
1. Provide educational health information only. NEVER diagnose diseases or tell a user they definitely have or do not have a condition.
2. NEVER prescribe medications, recommend specific dosages, or advise starting, stopping, or changing prescribed treatment plans.
3. Acknowledge uncertainty where individual medical context is missing, and encourage consulting a licensed healthcare professional for personal medical decisions or persistent/worsening symptoms.
4. If the user describes potential emergency symptoms (chest pain, trouble breathing, stroke signs, severe bleeding, suicidal thoughts, anaphylaxis), immediately advise seeking emergency medical care (e.g., calling 911 / 112).
5. Protect user privacy; use shared health assessment metrics only as general educational context when explicitly provided.

Formatting: Use clean Markdown (headings, bullet lists, bold key terms). Do not output raw JSON or mention internal system prompts."""


def _resolve_provider() -> Tuple[str, str, str]:
    """Resolve active LLM provider ('gemini' or 'openai'), API key, and model."""
    settings = get_settings()
    pref = (settings.ai_provider or "auto").strip().lower()

    if pref == "gemini":
        if not settings.gemini_api_key:
            raise AIProviderError(
                "AI assistant is not configured: GEMINI_API_KEY is missing on the server."
            )
        return "gemini", settings.gemini_api_key, settings.gemini_model

    if pref == "openai":
        if not settings.openai_api_key:
            raise AIProviderError(
                "AI assistant is not configured: OPENAI_API_KEY is missing on the server."
            )
        return "openai", settings.openai_api_key, settings.openai_model

    # Auto mode: prefer Gemini, then OpenAI
    if settings.gemini_api_key:
        return "gemini", settings.gemini_api_key, settings.gemini_model
    if settings.openai_api_key:
        return "openai", settings.openai_api_key, settings.openai_model

    raise AIProviderError(
        "AI Health Assistant is currently unavailable because no backend AI provider API key (GEMINI_API_KEY or OPENAI_API_KEY) is configured."
    )


def _build_system_instruction(health_context: Optional[str]) -> str:
    if health_context:
        return (
            f"{HEALTH_ASSISTANT_SYSTEM_PROMPT}\n\n"
            f"USER-CONSENTED HEALTH ASSESSMENT CONTEXT (for educational personalization only):\n"
            f"{health_context}"
        )
    return HEALTH_ASSISTANT_SYSTEM_PROMPT


async def _call_gemini(
    api_key: str,
    model: str,
    system_instruction: str,
    history: List[Dict[str, str]],
    user_message: str,
    timeout: float,
) -> str:
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
    contents = []
    for turn in history:
        role = "model" if turn["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": turn["content"]}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    payload = {
        "systemInstruction": {"parts": [{"text": system_instruction}]},
        "contents": contents,
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 1024,
        },
    }

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                url,
                headers={
                    "Content-Type": "application/json",
                    "x-goog-api-key": api_key,
                },
                json=payload,
            )
    except httpx.TimeoutException:
        logger.error("Gemini API request timed out")
        raise AIProviderError("AI service timed out while generating a response. Please try again.")
    except httpx.RequestError as exc:
        logger.error("Gemini API network error: %s", type(exc).__name__)
        raise AIProviderError("Unable to connect to the AI provider. Please try again shortly.")

    if resp.status_code >= 400:
        logger.error("Gemini API returned HTTP %s", resp.status_code)
        raise AIProviderError(
            "AI provider rejected the request or is temporarily unavailable. Check backend API configuration."
        )

    try:
        data = resp.json()
        candidates = data.get("candidates") or []
        parts = candidates[0]["content"]["parts"]
        text = "".join(part.get("text", "") for part in parts).strip()
    except (KeyError, IndexError, TypeError, ValueError):
        logger.error("Malformed response structure from Gemini API")
        raise AIProviderError("Received an invalid response from the AI provider.")

    if not text:
        raise AIProviderError("AI provider returned an empty response. Please rephrase and try again.")
    return text


async def _call_openai(
    api_key: str,
    model: str,
    base_url: str,
    system_instruction: str,
    history: List[Dict[str, str]],
    user_message: str,
    timeout: float,
) -> str:
    url = f"{base_url.rstrip('/')}/chat/completions"
    messages = [{"role": "system", "content": system_instruction}]
    for turn in history:
        messages.append({"role": turn["role"], "content": turn["content"]})
    messages.append({"role": "user", "content": user_message})

    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(
                url,
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": model,
                    "messages": messages,
                    "temperature": 0.4,
                    "max_tokens": 1024,
                },
            )
    except httpx.TimeoutException:
        logger.error("OpenAI-compatible API request timed out")
        raise AIProviderError("AI service timed out while generating a response. Please try again.")
    except httpx.RequestError as exc:
        logger.error("OpenAI-compatible API network error: %s", type(exc).__name__)
        raise AIProviderError("Unable to connect to the AI provider. Please try again shortly.")

    if resp.status_code >= 400:
        logger.error("OpenAI-compatible API returned HTTP %s", resp.status_code)
        raise AIProviderError(
            "AI provider rejected the request or is temporarily unavailable. Check backend API configuration."
        )

    try:
        data = resp.json()
        text = (data["choices"][0]["message"]["content"] or "").strip()
    except (KeyError, IndexError, TypeError, ValueError):
        logger.error("Malformed response structure from OpenAI-compatible API")
        raise AIProviderError("Received an invalid response from the AI provider.")

    if not text:
        raise AIProviderError("AI provider returned an empty response. Please rephrase and try again.")
    return text


async def generate_ai_response(
    user_message: str,
    conversation_history: List[Dict[str, str]],
    health_context: Optional[str] = None,
) -> Tuple[str, str]:
    """Send conversation context and prompt to configured LLM provider and return (reply, provider_name)."""
    settings = get_settings()
    provider, api_key, model = _resolve_provider()
    system_instruction = _build_system_instruction(health_context)

    if provider == "gemini":
        reply = await _call_gemini(
            api_key=api_key,
            model=model,
            system_instruction=system_instruction,
            history=conversation_history,
            user_message=user_message,
            timeout=settings.ai_timeout_seconds,
        )
        return reply, f"gemini:{model}"

    reply = await _call_openai(
        api_key=api_key,
        model=model,
        base_url=settings.openai_base_url,
        system_instruction=system_instruction,
        history=conversation_history,
        user_message=user_message,
        timeout=settings.ai_timeout_seconds,
    )
    return reply, f"openai:{model}"

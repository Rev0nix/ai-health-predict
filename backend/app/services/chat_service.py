"""AI Health Assistant chat service with emergency detection, LLM option, and rule-based fallback."""

from typing import Optional, Tuple
import httpx
from sqlalchemy.orm import Session

from app.config import get_settings
from app.models.assessment import HealthAssessment
from app.models.chat import ChatMessage
from app.models.user import User
from app.utils.logger import logger

settings = get_settings()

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

RESTRICTED_MEDICAL_KEYWORDS = (
    "diagnose",
    "do i have",
    "prescribe",
    "prescription",
    "dosage",
    "stop taking",
    "replace my medication",
    "change my medicine",
    "cure my",
)

STANDARD_DISCLAIMER = (
    "\n\n---\n*Educational wellness guidance only — not a medical diagnosis, "
    "prescription, or substitute for professional healthcare advice.*"
)


def _detect_emergency(text: str) -> bool:
    lowered = text.lower()
    return any(keyword in lowered for keyword in EMERGENCY_KEYWORDS)


def _detect_restricted_request(text: str) -> bool:
    lowered = text.lower()
    return any(keyword in lowered for keyword in RESTRICTED_MEDICAL_KEYWORDS)


def _build_health_context_summary(db: Session, user: User) -> Optional[str]:
    latest = (
        db.query(HealthAssessment)
        .filter(HealthAssessment.user_id == user.id)
        .order_by(HealthAssessment.created_at.desc())
        .first()
    )
    if not latest:
        return None
    return (
        f"Latest saved screening snapshot: Age {latest.age}, BMI {latest.bmi} "
        f"({latest.bmi_category}), BP {latest.systolic_bp:.0f}/{latest.diastolic_bp:.0f} mmHg, "
        f"Resting HR {latest.heart_rate:.0f} bpm, Blood Glucose {latest.blood_glucose:.0f} mg/dL, "
        f"Cholesterol {latest.cholesterol:.0f} mg/dL, Activity: {latest.physical_activity_level}, "
        f"Smoking: {latest.smoking_status}."
    )


def _rule_based_reply(
    user_message: str, context_summary: Optional[str]
) -> str:
    lowered = user_message.lower()
    sections = []

    if _detect_restricted_request(lowered):
        sections.append(
            "I cannot diagnose medical conditions, prescribe medications, or advise "
            "changing prescribed treatments. Please consult a licensed physician or "
            "pharmacist for decisions about diagnoses or medications."
        )

    if any(k in lowered for k in ("glucose", "sugar", "diabetes", "insulin", "a1c")):
        sections.append(
            "**Blood Sugar & Metabolic Wellness:**\n"
            "- Prioritize high-fiber, minimally processed foods (leafy greens, legumes, whole grains, lean proteins) to support steady post-meal glucose.\n"
            "- A 10–15 minute walk after meals can help improve glucose uptake.\n"
            "- Limit sugar-sweetened beverages and refined carbohydrates."
        )
    elif any(k in lowered for k in ("blood pressure", "bp", "hypertension", "heart", "cholesterol")):
        sections.append(
            "**Cardiovascular Wellness:**\n"
            "- Aim for sodium moderation (generally under 2,300 mg/day unless advised otherwise by a clinician) and potassium-rich whole foods.\n"
            "- Combine aerobic movement (such as brisk walking or cycling for 150 minutes/week) with stress-recovery habits.\n"
            "- Favor unsaturated fats (olive oil, nuts, fatty fish) over trans and excess saturated fats to support healthy lipid balance."
        )
    elif any(k in lowered for k in ("bmi", "weight", "diet", "nutrition", "eat", "food")):
        sections.append(
            "**Balanced Nutrition & Healthy Weight Habits:**\n"
            "- Build meals around half non-starchy vegetables, one-quarter lean protein, and one-quarter complex carbohydrates.\n"
            "- Remember that BMI is only a general screening measure and does not directly measure body composition or muscle mass.\n"
            "- Focus on sustainable routines, hydration, and adequate protein rather than restrictive crash diets."
        )
    elif any(k in lowered for k in ("exercise", "workout", "fitness", "active", "walk")):
        sections.append(
            "**Physical Activity Guidance:**\n"
            "- General adult wellness guidelines recommend at least 150 minutes of moderate aerobic activity per week plus 2 days of muscle-strengthening activity.\n"
            "- If you are starting from a sedentary baseline, begin with 10–15 minute daily walks and increase intensity gradually."
        )
    elif any(k in lowered for k in ("sleep", "stress", "tired", "fatigue", "anxiety")):
        sections.append(
            "**Sleep & Stress Recovery:**\n"
            "- Aim for 7–9 hours of consistent sleep with a regular wake time and reduced screen exposure 60 minutes before bed.\n"
            "- Short breathing exercises, daylight exposure in the morning, and regular physical movement support autonomic balance."
        )
    else:
        sections.append(
            "**General Preventive Wellness Guidance:**\n"
            "- Maintain balanced whole-food nutrition, regular movement, 7–9 hours of sleep, and adequate daily hydration.\n"
            "- Track your vital trends periodically and share significant changes with a qualified healthcare provider during routine check-ups."
        )

    if context_summary:
        sections.append(f"**With Your Permission (Saved Context):**\n{context_summary}")

    return "\n\n".join(sections) + STANDARD_DISCLAIMER


async def _call_openai_chat(
    user_message: str, context_summary: Optional[str]
) -> Optional[str]:
    if not settings.openai_api_key:
        return None

    system_prompt = (
        "You are AI Health Predict Assistant, an educational wellness assistant. "
        "NEVER diagnose diseases, NEVER prescribe medications, and NEVER tell users "
        "to start, stop, or alter prescribed treatments. Provide clear, practical, "
        "evidence-aligned general nutrition, exercise, sleep, and preventive wellness "
        "information. Always encourage consulting a licensed healthcare professional."
    )
    if context_summary:
        system_prompt += f"\nUser-consented health context: {context_summary}"

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {settings.openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": settings.openai_model,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": user_message},
                    ],
                    "temperature": 0.4,
                    "max_tokens": 450,
                },
            )
            resp.raise_for_status()
            data = resp.json()
            reply = data["choices"][0]["message"]["content"].strip()
            return reply + STANDARD_DISCLAIMER
    except Exception as exc:
        logger.warning("LLM API fallback triggered: %s", type(exc).__name__)
        return None


async def process_chat_message(
    db: Session, user: User, message: str, include_health_context: bool
) -> Tuple[ChatMessage, ChatMessage, str]:
    """Persist user message, generate safe assistant response, and persist reply."""
    cleaned = message.strip()
    is_emergency = _detect_emergency(cleaned)

    context_summary: Optional[str] = None
    used_context = False
    if include_health_context:
        context_summary = _build_health_context_summary(db, user)
        used_context = context_summary is not None

    user_msg = ChatMessage(
        user_id=user.id,
        role="user",
        content=cleaned,
        used_health_context=used_context,
        is_emergency=is_emergency,
    )
    db.add(user_msg)
    db.flush()

    if is_emergency:
        mode = "emergency_safety"
        reply_text = (
            "URGENT SAFETY NOTICE: The symptoms you mentioned (such as chest pain, "
            "breathing difficulty, stroke warning signs, severe bleeding, or acute crisis) "
            "can indicate a potentially life-threatening medical emergency.\n\n"
            "- Please call your local emergency number (such as **911** in the US, **112** in Europe/India, or your local emergency medical service) immediately, or go to the nearest emergency department.\n"
            "- Do not drive yourself if you are experiencing dizziness, chest pain, or shortness of breath.\n"
            "- If you are experiencing thoughts of self-harm, please contact a crisis helpline immediately (e.g., 988 in the US/Canada or local emergency services)."
        )
    else:
        llm_reply = await _call_openai_chat(cleaned, context_summary)
        if llm_reply:
            mode = "llm"
            reply_text = llm_reply
        else:
            mode = "rule_based"
            reply_text = _rule_based_reply(cleaned, context_summary)

    assistant_msg = ChatMessage(
        user_id=user.id,
        role="assistant",
        content=reply_text,
        used_health_context=used_context,
        is_emergency=is_emergency,
    )
    db.add(assistant_msg)
    db.commit()
    db.refresh(user_msg)
    db.refresh(assistant_msg)

    return user_msg, assistant_msg, mode

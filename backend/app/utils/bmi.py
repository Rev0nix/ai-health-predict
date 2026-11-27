"""BMI calculation and WHO screening categorization helpers."""

from typing import Dict, Tuple


def calculate_bmi(height_cm: float, weight_kg: float) -> Tuple[float, str]:
    """Calculate BMI from height (cm) and weight (kg) and return (bmi, category)."""
    height_m = height_cm / 100.0
    if height_m <= 0:
        raise ValueError("Height must be greater than zero.")
    bmi = round(weight_kg / (height_m ** 2), 2)

    if bmi < 18.5:
        category = "Underweight"
    elif bmi < 25.0:
        category = "Normal weight"
    elif bmi < 30.0:
        category = "Overweight"
    else:
        category = "Obesity"

    return bmi, category


def get_bmi_guidance(category: str) -> Dict[str, str]:
    """Return educational screening context and general wellness tips for a BMI category."""
    guidance_map = {
        "Underweight": {
            "summary": "BMI is below 18.5. Being underweight may be linked with nutritional gaps or low energy reserves.",
            "wellness_tip": "Consider nutrient-dense balanced meals with adequate protein and healthy fats, and discuss unintentional weight loss with a healthcare professional.",
        },
        "Normal weight": {
            "summary": "BMI is within the standard screening range of 18.5 to 24.9.",
            "wellness_tip": "Maintain regular physical activity (at least 150 minutes/week of moderate exercise), balanced whole-food nutrition, and routine check-ups.",
        },
        "Overweight": {
            "summary": "BMI is between 25.0 and 29.9, above the standard screening range.",
            "wellness_tip": "Focus on gradual lifestyle habits such as daily walking, portion awareness, fiber-rich foods, and consistent sleep.",
        },
        "Obesity": {
            "summary": "BMI is 30.0 or higher. Elevated BMI can be associated with higher cardiometabolic workload over time.",
            "wellness_tip": "Sustainable nutrition changes, low-impact regular exercise, and personalized guidance from a qualified healthcare provider are recommended.",
        },
    }
    return guidance_map.get(category, guidance_map["Normal weight"])

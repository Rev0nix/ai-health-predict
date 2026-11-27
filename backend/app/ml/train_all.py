"""Orchestrate training and metric aggregation for all ML prediction models."""

import json
from datetime import datetime, timezone
from pathlib import Path

from app.ml.train_diabetes import train_diabetes_model
from app.ml.train_general import train_general_model
from app.ml.train_heart import train_heart_models

MODELS_DIR = Path(__file__).resolve().parent / "models"


def train_all_models() -> dict:
    """Train Diabetes, Heart Disease, and General Health models and save metrics report."""
    diabetes_report = train_diabetes_model()
    heart_reports = train_heart_models()
    general_report = train_general_model()

    summary = {
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "note": (
            "Metrics are computed on held-out 20% stratified test splits from public "
            "academic datasets. These models are for educational statistical risk "
            "estimation only and are NOT clinically validated medical devices."
        ),
        "models": {
            "diabetes": diabetes_report,
            "heart_disease_full": heart_reports["full_model"],
            "heart_disease_screening": heart_reports["screening_model"],
            "general_health": general_report,
        },
    }

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    with open(MODELS_DIR / "metrics_report.json", "w", encoding="utf-8") as fh:
        json.dump(summary, fh, indent=2)

    return summary


if __name__ == "__main__":
    report = train_all_models()
    print(json.dumps(report, indent=2))

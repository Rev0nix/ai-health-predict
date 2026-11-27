"""Train Heart Disease Risk Prediction models on the UCI Cleveland Heart Disease Dataset."""

import json
from pathlib import Path
import joblib
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from app.ml.eval_utils import evaluate_and_select_model

BASE_DIR = Path(__file__).resolve().parents[2]
DATASET_PATH = BASE_DIR / "datasets" / "heart_cleveland.data"
MODELS_DIR = Path(__file__).resolve().parent / "models"
PLOTS_DIR = MODELS_DIR / "plots"

CLEVELAND_COLUMNS = [
    "age",
    "sex",
    "cp",
    "trestbps",
    "chol",
    "fbs",
    "restecg",
    "thalach",
    "exang",
    "oldpeak",
    "slope",
    "ca",
    "thal",
    "target",
]

SCREENING_FEATURES = ["age", "sex", "trestbps", "chol", "fbs", "thalach"]


def _build_candidates() -> dict[str, Pipeline]:
    return {
        "LogisticRegression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, random_state=42)),
        ]),
        "RandomForest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=200, max_depth=5, random_state=42)),
        ]),
        "DecisionTree": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", DecisionTreeClassifier(max_depth=4, min_samples_leaf=8, random_state=42)),
        ]),
        "GradientBoosting": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", GradientBoostingClassifier(n_estimators=100, max_depth=3, random_state=42)),
        ]),
    }


def train_heart_models() -> dict:
    """Train both full 13-feature Cleveland model and 6-feature vital-screening model."""
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df = pd.read_csv(
        DATASET_PATH,
        header=None,
        names=CLEVELAND_COLUMNS,
        na_values=["?"],
    )
    for col in CLEVELAND_COLUMNS:
        df[col] = pd.to_numeric(df[col], errors="coerce")

    y = (df["target"] > 0).astype(int)
    full_features = [c for c in CLEVELAND_COLUMNS if c != "target"]
    X_full = df[full_features]

    best_full_name, best_full_pipe, full_report = evaluate_and_select_model(
        candidates=_build_candidates(),
        X=X_full,
        y=y,
        dataset_name="UCI Cleveland Heart Disease (13 Clinical Features)",
        plot_dir=PLOTS_DIR,
        file_prefix="heart_full",
    )

    X_screen = df[SCREENING_FEATURES]
    best_screen_name, best_screen_pipe, screen_report = evaluate_and_select_model(
        candidates=_build_candidates(),
        X=X_screen,
        y=y,
        dataset_name="UCI Cleveland Heart Disease (6 Vital Screening Features)",
        plot_dir=PLOTS_DIR,
        file_prefix="heart_screening",
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_full_pipe,
            "feature_names": full_features,
            "feature_medians": X_full.median().to_dict(),
            "algorithm": best_full_name,
            "report": full_report,
        },
        MODELS_DIR / "heart_full_model.joblib",
    )
    joblib.dump(
        {
            "pipeline": best_screen_pipe,
            "feature_names": SCREENING_FEATURES,
            "feature_medians": X_screen.median().to_dict(),
            "algorithm": best_screen_name,
            "report": screen_report,
        },
        MODELS_DIR / "heart_screening_model.joblib",
    )
    return {"full_model": full_report, "screening_model": screen_report}


if __name__ == "__main__":
    result = train_heart_models()
    print(json.dumps(result, indent=2))

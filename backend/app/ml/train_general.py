"""Train General Cardiometabolic Health Risk model on the Framingham Heart Study dataset."""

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
DATASET_PATH = BASE_DIR / "datasets" / "framingham.csv"
MODELS_DIR = Path(__file__).resolve().parent / "models"
PLOTS_DIR = MODELS_DIR / "plots"

GENERAL_FEATURES = [
    "male",
    "age",
    "currentSmoker",
    "totChol",
    "sysBP",
    "diaBP",
    "BMI",
    "heartRate",
    "glucose",
]


def _build_candidates() -> dict[str, Pipeline]:
    return {
        "LogisticRegression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, class_weight="balanced", random_state=42)),
        ]),
        "RandomForest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=200, max_depth=6, class_weight="balanced", random_state=42)),
        ]),
        "DecisionTree": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", DecisionTreeClassifier(max_depth=5, min_samples_leaf=20, class_weight="balanced", random_state=42)),
        ]),
        "GradientBoosting": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", GradientBoostingClassifier(n_estimators=120, max_depth=3, random_state=42)),
        ]),
    }


def train_general_model() -> dict:
    """Load Framingham dataset, impute missing values, evaluate classifiers, and save."""
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df = pd.read_csv(DATASET_PATH, na_values=["NA", "?"])
    X = df[GENERAL_FEATURES].apply(pd.to_numeric, errors="coerce")
    y = df["TenYearCHD"].astype(int)

    best_name, best_pipe, report = evaluate_and_select_model(
        candidates=_build_candidates(),
        X=X,
        y=y,
        dataset_name="Framingham Heart Study (Cardiometabolic Risk)",
        plot_dir=PLOTS_DIR,
        file_prefix="general_health",
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": best_pipe,
            "feature_names": GENERAL_FEATURES,
            "feature_medians": X.median().to_dict(),
            "algorithm": best_name,
            "report": report,
        },
        MODELS_DIR / "general_health_model.joblib",
    )
    return report


if __name__ == "__main__":
    result = train_general_model()
    print(json.dumps(result, indent=2))

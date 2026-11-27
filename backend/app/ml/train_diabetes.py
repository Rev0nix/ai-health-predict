"""Train Diabetes Risk Prediction model on the Pima Indians Diabetes Dataset."""

import json
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from app.ml.eval_utils import evaluate_and_select_model

BASE_DIR = Path(__file__).resolve().parents[2]
DATASET_PATH = BASE_DIR / "datasets" / "pima_diabetes.csv"
MODELS_DIR = Path(__file__).resolve().parent / "models"
PLOTS_DIR = MODELS_DIR / "plots"

PIMA_COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
    "Outcome",
]


def _build_candidates() -> dict[str, Pipeline]:
    return {
        "LogisticRegression": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(max_iter=1000, random_state=42)),
        ]),
        "RandomForest": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", RandomForestClassifier(n_estimators=200, max_depth=6, random_state=42)),
        ]),
        "DecisionTree": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", DecisionTreeClassifier(max_depth=5, min_samples_leaf=10, random_state=42)),
        ]),
        "GradientBoosting": Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", GradientBoostingClassifier(n_estimators=120, max_depth=3, random_state=42)),
        ]),
    }


def train_diabetes_model() -> dict:
    """Load Pima Indians Diabetes dataset, preprocess zeros as missing, train, and save."""
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Dataset not found at {DATASET_PATH}")

    df = pd.read_csv(DATASET_PATH, header=None, names=PIMA_COLUMNS)
    # Zero is physiologically impossible for these measurements and represents missing values in Pima
    zero_as_missing = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]
    df[zero_as_missing] = df[zero_as_missing].replace(0, np.nan)

    feature_cols = [c for c in PIMA_COLUMNS if c != "Outcome"]
    X = df[feature_cols]
    y = df["Outcome"].astype(int)

    best_name, best_pipe, report = evaluate_and_select_model(
        candidates=_build_candidates(),
        X=X,
        y=y,
        dataset_name="Pima Indians Diabetes (NIDDK/UCI)",
        plot_dir=PLOTS_DIR,
        file_prefix="diabetes",
    )

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    artifact = {
        "pipeline": best_pipe,
        "feature_names": feature_cols,
        "feature_medians": X.median().to_dict(),
        "algorithm": best_name,
        "report": report,
    }
    joblib.dump(artifact, MODELS_DIR / "diabetes_model.joblib")
    return report


if __name__ == "__main__":
    result = train_diabetes_model()
    print(json.dumps(result, indent=2))

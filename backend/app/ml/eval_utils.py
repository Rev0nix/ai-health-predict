"""Shared ML evaluation, model comparison, and plotting utilities."""

from pathlib import Path
from typing import Any, Dict, Tuple

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline


def evaluate_and_select_model(
    candidates: Dict[str, Pipeline],
    X,
    y,
    dataset_name: str,
    plot_dir: Path,
    file_prefix: str,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[str, Pipeline, Dict[str, Any]]:
    """Train candidate pipelines on an 80/20 stratified split, evaluate all, and return the best."""
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=test_size, random_state=random_state, stratify=y
    )

    comparison = {}
    best_name = None
    best_pipeline = None
    best_score = -1.0
    best_probs = None
    best_preds = None

    for name, pipe in candidates.items():
        pipe.fit(X_train, y_train)
        preds = pipe.predict(X_test)
        probs = (
            pipe.predict_proba(X_test)[:, 1]
            if hasattr(pipe, "predict_proba")
            else preds.astype(float)
        )

        acc = float(accuracy_score(y_test, preds))
        prec = float(precision_score(y_test, preds, zero_division=0))
        rec = float(recall_score(y_test, preds, zero_division=0))
        f1 = float(f1_score(y_test, preds, zero_division=0))
        auc = float(roc_auc_score(y_test, probs)) if len(np.unique(y_test)) > 1 else 0.0

        comparison[name] = {
            "accuracy": round(acc, 4),
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1_score": round(f1, 4),
            "roc_auc": round(auc, 4),
        }

        # Rank by ROC-AUC + F1 balance to handle class imbalance fairly
        composite = 0.6 * auc + 0.4 * f1
        if composite > best_score:
            best_score = composite
            best_name = name
            best_pipeline = pipe
            best_probs = probs
            best_preds = preds

    plot_dir.mkdir(parents=True, exist_ok=True)
    cm = confusion_matrix(y_test, best_preds)

    # Save Confusion Matrix & ROC Curve figure
    fig, axes = plt.subplots(1, 2, figsize=(10, 4))
    sns.heatmap(
        cm,
        annot=True,
        fmt="d",
        cmap="Blues",
        ax=axes[0],
        xticklabels=["Low/Negative", "Elevated/Positive"],
        yticklabels=["Low/Negative", "Elevated/Positive"],
    )
    axes[0].set_title(f"{dataset_name} ({best_name}) - Confusion Matrix")
    axes[0].set_xlabel("Predicted")
    axes[0].set_ylabel("Actual")

    fpr, tpr, _ = roc_curve(y_test, best_probs)
    best_auc = comparison[best_name]["roc_auc"]
    axes[1].plot(fpr, tpr, color="#0d9488", lw=2, label=f"ROC AUC = {best_auc:.3f}")
    axes[1].plot([0, 1], [0, 1], color="#94a3b8", linestyle="--")
    axes[1].set_title(f"{dataset_name} ({best_name}) - ROC Curve")
    axes[1].set_xlabel("False Positive Rate")
    axes[1].set_ylabel("True Positive Rate")
    axes[1].legend(loc="lower right")

    plt.tight_layout()
    plot_path = plot_dir / f"{file_prefix}_evaluation.png"
    fig.savefig(plot_path, dpi=140)
    plt.close(fig)

    report = {
        "dataset": dataset_name,
        "total_samples": int(len(y)),
        "train_samples": int(len(y_train)),
        "test_samples": int(len(y_test)),
        "positive_rate": round(float(np.mean(y)), 4),
        "selected_algorithm": best_name,
        "selected_metrics": comparison[best_name],
        "all_candidates": comparison,
        "confusion_matrix": cm.tolist(),
        "evaluation_plot": f"{file_prefix}_evaluation.png",
        "clinical_validation_status": "Not clinically validated (educational screening model only)",
    }
    return best_name, best_pipeline, report

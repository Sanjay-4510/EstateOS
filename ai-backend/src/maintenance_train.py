
"""
EstateOS - Predictive Maintenance Model Training

Trains an Isolation Forest using normal equipment
operating patterns only.

Synthetic unusual patterns are reserved for evaluation.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import IsolationForest
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from src.maintenance_config import (
    DATASET_PATH,
    FEATURE_COLUMNS,
    MODEL_PATH,
    METADATA_PATH,
    METRICS_PATH,
    MAINTENANCE_MODEL_NAME,
    MAINTENANCE_MODEL_VERSION,
    N_ESTIMATORS,
    CONTAMINATION,
    RANDOM_STATE,
)


def load_dataset():
    if not DATASET_PATH.exists():
        raise FileNotFoundError(
            "Dataset not found. Run "
            "python -m src.maintenance_data_generator first."
        )

    data = pd.read_csv(DATASET_PATH)

    required = FEATURE_COLUMNS + ["is_anomaly"]

    if not all(column in data.columns for column in required):
        raise ValueError("Dataset is missing required columns.")

    if data[required].isnull().any().any():
        raise ValueError("Dataset contains missing values.")

    X = data[FEATURE_COLUMNS].astype(float)
    y = data["is_anomaly"].astype(int)

    if not set(y.unique()).issubset({0, 1}):
        raise ValueError("Invalid anomaly labels.")

    return X, y


def train():

    print("\nESTATEOS PREDICTIVE MAINTENANCE TRAINING")
    print("========================================")

    X, y = load_dataset()

    # Split into training, validation and test sets.
    X_remaining, X_test, y_remaining, y_test = (
        train_test_split(
            X,
            y,
            test_size=0.20,
            random_state=RANDOM_STATE,
            stratify=y,
        )
    )

    X_train, X_validation, y_train, y_validation = (
        train_test_split(
            X_remaining,
            y_remaining,
            test_size=0.25,
            random_state=RANDOM_STATE,
            stratify=y_remaining,
        )
    )

    print("\nDATA PARTITION")
    print("--------------")
    print(f"Training:   {len(X_train):,}")
    print(f"Validation: {len(X_validation):,}")
    print(f"Testing:    {len(X_test):,}")

    # Train only on normal training observations.
    X_normal = X_train.loc[y_train == 0]

    model = IsolationForest(
        n_estimators=N_ESTIMATORS,
        contamination=CONTAMINATION,
        max_samples="auto",
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )

    print("\nTraining Isolation Forest...")
    model.fit(X_normal)
    print("Training completed.")

    # Calibrate threshold using validation data.
    validation_scores = -model.score_samples(X_validation)

    precision, recall, thresholds = precision_recall_curve(
        y_validation,
        validation_scores,
    )

    if len(thresholds) == 0:
        raise ValueError("Threshold calibration failed.")

    f1_values = (
        2 * precision[:-1] * recall[:-1]
        / (precision[:-1] + recall[:-1] + 1e-12)
    )

    best_index = int(np.argmax(f1_values))
    threshold = float(thresholds[best_index])

    validation_f1 = float(f1_values[best_index])

    # Independent test evaluation.
    test_scores = -model.score_samples(X_test)
    predictions = (test_scores >= threshold).astype(int)

    report = classification_report(
        y_test,
        predictions,
        output_dict=True,
        zero_division=0,
    )

    metrics = {
        "precision": float(report["1"]["precision"]),
        "recall": float(report["1"]["recall"]),
        "f1_score": float(
            f1_score(y_test, predictions, zero_division=0)
        ),
        "roc_auc": float(
            roc_auc_score(y_test, test_scores)
        ),
        "threshold": threshold,
        "validation_f1": validation_f1,
        "test_samples": int(len(y_test)),
        "confusion_matrix": confusion_matrix(
            y_test,
            predictions,
        ).tolist(),
        "dataset_type": "synthetic",
    }

    print("\nINDEPENDENT TEST RESULTS")
    print("========================")
    print(
        classification_report(
            y_test,
            predictions,
            target_names=["Normal pattern", "Unusual pattern"],
            zero_division=0,
        )
    )

    print("Confusion matrix:")
    print(confusion_matrix(y_test, predictions))

    print(f"\nPrecision: {metrics['precision']:.4f}")
    print(f"Recall:    {metrics['recall']:.4f}")
    print(f"F1-score:  {metrics['f1_score']:.4f}")
    print(f"ROC-AUC:   {metrics['roc_auc']:.4f}")

    # Save model artifacts.
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    METADATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)

    joblib.dump(model, MODEL_PATH)

    metadata = {
        "project": "EstateOS",
        "model_name": MAINTENANCE_MODEL_NAME,
        "model_version": MAINTENANCE_MODEL_VERSION,
        "algorithm": "IsolationForest",
        "training_type": "unsupervised",
        "dataset_type": "synthetic_equipment_telemetry",
        "features": FEATURE_COLUMNS,
        "anomaly_score_threshold": threshold,
        "estimators": N_ESTIMATORS,
        "contamination": CONTAMINATION,
        "random_state": RANDOM_STATE,
        "validation_f1": validation_f1,
        "test_metrics": metrics,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "limitations": (
            "Detects unusual synthetic telemetry patterns. "
            "Not trained on verified equipment failure labels."
        ),
    }

    with open(METADATA_PATH, "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=4)

    with open(METRICS_PATH, "w", encoding="utf-8") as file:
        json.dump(metrics, file, indent=4)

    print("\nMODEL ARTIFACTS SAVED")
    print("---------------------")
    print(f"Model:    {MODEL_PATH}")
    print(f"Metadata: {METADATA_PATH}")
    print(f"Metrics:  {METRICS_PATH}")


if __name__ == "__main__":
    train()

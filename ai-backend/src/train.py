
"""
EstateOS AI - Isolation Forest Training Pipeline

Trains an unsupervised anomaly detector using normal
sensor readings, calibrates its threshold on validation
data, and evaluates it on an independent test set.

Dataset: Synthetic water sensor measurements.
"""

from __future__ import annotations

import json
import warnings
from datetime import datetime, timezone

import joblib
import numpy as np

from sklearn.ensemble import IsolationForest
from sklearn.metrics import (
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split

from config import (
    CONTAMINATION,
    FEATURE_COLUMNS,
    MODEL_NAME,
    MODEL_VERSION,
    MODEL_PATH,
    MODEL_DIR,
    METRICS_PATH,
    N_ESTIMATORS,
    RANDOM_STATE,
    TEST_SIZE,
)

from src.features import prepare_training_data


def split_dataset(X, y):
    """Create independent training, validation and test sets."""

    X_remaining, X_test, y_remaining, y_test = train_test_split(
        X,
        y,
        test_size=TEST_SIZE,
        random_state=RANDOM_STATE,
        stratify=y,
    )

    X_train, X_validation, y_train, y_validation = (
        train_test_split(
            X_remaining,
            y_remaining,
            test_size=0.20,
            random_state=RANDOM_STATE,
            stratify=y_remaining,
        )
    )

    return (
        X_train,
        X_validation,
        X_test,
        y_train,
        y_validation,
        y_test,
    )


def select_threshold(model, X_validation, y_validation):
    """
    Select an anomaly-score threshold using validation labels.

    Isolation Forest produces lower scores for more anomalous
    observations. We negate the scores so higher means more
    anomalous.
    """

    validation_scores = -model.score_samples(X_validation)

    precision, recall, thresholds = precision_recall_curve(
        y_validation,
        validation_scores,
    )

    if len(thresholds) == 0:
        raise ValueError("Unable to calibrate anomaly threshold.")

    f1_values = (
        2 * precision[:-1] * recall[:-1]
        / (precision[:-1] + recall[:-1] + 1e-12)
    )

    best_index = int(np.argmax(f1_values))
    threshold = float(thresholds[best_index])

    return threshold, float(f1_values[best_index])


def evaluate_model(model, X_test, y_test, threshold):
    """Evaluate the calibrated detector on unseen test data."""

    test_scores = -model.score_samples(X_test)

    predictions = (
        test_scores >= threshold
    ).astype(int)

    metrics = {
        "precision": float(
            classification_report(
                y_test,
                predictions,
                output_dict=True,
                zero_division=0,
            )["1"]["precision"]
        ),
        "recall": float(
            classification_report(
                y_test,
                predictions,
                output_dict=True,
                zero_division=0,
            )["1"]["recall"]
        ),
        "f1_score": float(
            f1_score(
                y_test,
                predictions,
                zero_division=0,
            )
        ),
        "roc_auc": float(
            roc_auc_score(y_test, test_scores)
        ),
        "threshold": float(threshold),
        "test_samples": int(len(y_test)),
        "confusion_matrix": confusion_matrix(
            y_test,
            predictions,
        ).tolist(),
    }

    print("\nINDEPENDENT TEST RESULTS")
    print("========================")
    print(
        classification_report(
            y_test,
            predictions,
            target_names=["Normal", "Anomaly"],
            zero_division=0,
        )
    )

    print("Confusion matrix:")
    print(confusion_matrix(y_test, predictions))

    print(f"\nPrecision: {metrics['precision']:.4f}")
    print(f"Recall:    {metrics['recall']:.4f}")
    print(f"F1-score:  {metrics['f1_score']:.4f}")
    print(f"ROC-AUC:   {metrics['roc_auc']:.4f}")

    return metrics


def train():
    """Execute the complete model training workflow."""

    warnings.filterwarnings(
        "ignore",
        category=UserWarning,
    )

    print("\nESTATEOS AI MODEL TRAINING")
    print("==========================")

    # 1. Load and validate sensor data.
    _, X, y = prepare_training_data()

    # 2. Create independent data partitions.
    (
        X_train,
        X_validation,
        X_test,
        y_train,
        y_validation,
        y_test,
    ) = split_dataset(X, y)

    print("\nDATA PARTITION")
    print("-------------")
    print(f"Training:   {len(X_train):,}")
    print(f"Validation: {len(X_validation):,}")
    print(f"Testing:    {len(X_test):,}")

    # 3. Train only on normal training observations.
    X_normal = X_train.loc[y_train == 0]

    if len(X_normal) < 100:
        raise ValueError(
            "Insufficient normal training observations."
        )

    model = IsolationForest(
        n_estimators=N_ESTIMATORS,
        contamination=CONTAMINATION,
        max_samples="auto",
        max_features=1.0,
        bootstrap=False,
        random_state=RANDOM_STATE,
        n_jobs=-1,
    )

    print("\nTraining Isolation Forest...")

    model.fit(X_normal)

    print("Training completed.")

    # 4. Calibrate the threshold on validation data.
    threshold, validation_f1 = select_threshold(
        model,
        X_validation,
        y_validation,
    )

    print("\nVALIDATION CALIBRATION")
    print("----------------------")
    print(f"Selected threshold: {threshold:.8f}")
    print(f"Validation F1:      {validation_f1:.4f}")

    # 5. Evaluate once on independent test data.
    metrics = evaluate_model(
        model,
        X_test,
        y_test,
        threshold,
    )

    # 6. Save the model and metadata.
    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    METRICS_PATH.parent.mkdir(parents=True, exist_ok=True)

    joblib.dump(model, MODEL_PATH)

    metadata = {
        "project": "EstateOS",
        "model_name": MODEL_NAME,
        "model_version": MODEL_VERSION,
        "algorithm": "IsolationForest",
        "training_type": "unsupervised",
        "dataset_type": "synthetic",
        "features": FEATURE_COLUMNS,
        "random_state": RANDOM_STATE,
        "estimators": N_ESTIMATORS,
        "contamination": CONTAMINATION,
        "anomaly_score_threshold": threshold,
        "validation_f1": validation_f1,
        "test_metrics": metrics,
        "trained_at": datetime.now(
            timezone.utc
        ).isoformat(),
    }

    metadata_path = MODEL_DIR / "model_metadata.json"

    with open(metadata_path, "w", encoding="utf-8") as file:
        json.dump(metadata, file, indent=4)

    with open(METRICS_PATH, "w", encoding="utf-8") as file:
        json.dump(metrics, file, indent=4)

    print("\nMODEL ARTIFACTS SAVED")
    print("---------------------")
    print(f"Model:    {MODEL_PATH}")
    print(f"Metadata: {metadata_path}")
    print(f"Metrics:  {METRICS_PATH}")

    print("\nEstateOS AI training pipeline completed.")


if __name__ == "__main__":
    train()


"""
EstateOS - Water Sensor Feature Engineering

Validates sensor data and prepares numerical features
for model training and inference.
"""

from __future__ import annotations

import pandas as pd

from config import (
    DATASET_PATH,
    FEATURE_COLUMNS,
    TARGET_COLUMN,
)


REQUIRED_COLUMNS = [
    "timestamp",
    "apartment_id",
    *FEATURE_COLUMNS,
    TARGET_COLUMN,
]


def load_dataset(path=DATASET_PATH) -> pd.DataFrame:
    """Load and validate the generated sensor dataset."""

    if not path.exists():
        raise FileNotFoundError(
            f"Dataset not found: {path}. "
            "Run python -m src.data_generator first."
        )

    data = pd.read_csv(path, parse_dates=["timestamp"])

    missing = [
        column for column in REQUIRED_COLUMNS
        if column not in data.columns
    ]

    if missing:
        raise ValueError(
            f"Dataset is missing required columns: {missing}"
        )

    if data.empty:
        raise ValueError("Dataset contains no readings.")

    return data


def validate_sensor_data(data: pd.DataFrame) -> None:
    """Check sensor readings for invalid values."""

    numeric_columns = FEATURE_COLUMNS + [TARGET_COLUMN]

    if data[numeric_columns].isnull().any().any():
        raise ValueError(
            "Sensor dataset contains missing numerical values."
        )

    if (data["flow_rate"] < 0).any():
        raise ValueError("Negative flow rates are invalid.")

    if not data[TARGET_COLUMN].isin([0, 1]).all():
        raise ValueError(
            "Anomaly labels must contain only 0 or 1."
        )

    if not data["hour"].between(0, 23).all():
        raise ValueError("Hour values must be between 0 and 23.")


def extract_features(
    data: pd.DataFrame,
) -> tuple[pd.DataFrame, pd.Series]:
    """
    Extract model inputs and labels.

    Returns:
        X: Numerical sensor features.
        y: Ground-truth anomaly labels.
    """

    validate_sensor_data(data)

    X = data[FEATURE_COLUMNS].copy()
    y = data[TARGET_COLUMN].astype("int8").copy()

    return X, y


def prepare_training_data():
    """Load the dataset and prepare model-ready inputs."""

    data = load_dataset()
    X, y = extract_features(data)

    print("\nFEATURE ENGINEERING SUMMARY")
    print("---------------------------")
    print(f"Total samples: {len(X):,}")
    print(f"Features: {list(X.columns)}")
    print(f"Normal readings: {(y == 0).sum():,}")
    print(f"Anomalies: {(y == 1).sum():,}")

    return data, X, y


if __name__ == "__main__":
    prepare_training_data()
    print("\nFeature pipeline completed successfully.")

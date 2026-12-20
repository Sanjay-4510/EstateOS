
"""
EstateOS - Predictive Maintenance Dataset Generator

Synthetic equipment telemetry for anomaly detection.
These are unusual operating patterns, not verified failures.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from src.maintenance_config import (
    DATASET_PATH,
    FEATURE_COLUMNS,
)


def generate_equipment_data(
    samples: int = 12000,
    random_state: int = 42,
) -> pd.DataFrame:

    if samples < 1000:
        raise ValueError("Generate at least 1000 samples.")

    rng = np.random.default_rng(random_state)

    anomaly_count = int(samples * 0.08)
    normal_count = samples - anomaly_count

    # Normal operating patterns
    normal = pd.DataFrame({
        "temperature": rng.normal(55, 8, normal_count),
        "vibration": rng.normal(2.5, 0.7, normal_count),
        "usage": rng.normal(65, 15, normal_count),
        "is_anomaly": 0,
    })

    # Split unusual readings into three patterns
    high_temp_count = anomaly_count // 3
    high_vibration_count = anomaly_count // 3
    unusual_usage_count = (
        anomaly_count
        - high_temp_count
        - high_vibration_count
    )

    high_temperature = pd.DataFrame({
        "temperature": rng.normal(95, 10, high_temp_count),
        "vibration": rng.normal(2.5, 0.7, high_temp_count),
        "usage": rng.normal(65, 15, high_temp_count),
        "is_anomaly": 1,
    })

    high_vibration = pd.DataFrame({
        "temperature": rng.normal(55, 8, high_vibration_count),
        "vibration": rng.normal(7.5, 1.8, high_vibration_count),
        "usage": rng.normal(65, 15, high_vibration_count),
        "is_anomaly": 1,
    })

    unusual_usage = pd.DataFrame({
        "temperature": rng.normal(55, 8, unusual_usage_count),
        "vibration": rng.normal(2.5, 0.7, unusual_usage_count),
        "usage": rng.choice(
            [
                105.0,
                8.0,
            ],
            size=unusual_usage_count,
        ) + rng.normal(0, 3, unusual_usage_count),
        "is_anomaly": 1,
    })

    dataset = pd.concat(
        [
            normal,
            high_temperature,
            high_vibration,
            unusual_usage,
        ],
        ignore_index=True,
    )

    dataset["temperature"] = dataset["temperature"].clip(5, 150)
    dataset["vibration"] = dataset["vibration"].clip(0, 20)
    dataset["usage"] = dataset["usage"].clip(0, 120)

    dataset = dataset.sample(
        frac=1,
        random_state=random_state,
    ).reset_index(drop=True)

    return dataset[
        FEATURE_COLUMNS + ["is_anomaly"]
    ]


def generate_and_save() -> pd.DataFrame:

    dataset = generate_equipment_data()

    DATASET_PATH.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    dataset.to_csv(
        DATASET_PATH,
        index=False,
    )

    print("\nEQUIPMENT DATASET GENERATED")
    print("===========================")
    print(f"Dataset: {DATASET_PATH}")
    print(f"Total samples: {len(dataset):,}")
    print(
        f"Normal patterns: "
        f"{(dataset['is_anomaly'] == 0).sum():,}"
    )
    print(
        f"Unusual patterns: "
        f"{(dataset['is_anomaly'] == 1).sum():,}"
    )

    print("\nFeature summary:")
    print(dataset[FEATURE_COLUMNS].describe().round(2))

    return dataset


if __name__ == "__main__":
    generate_and_save()

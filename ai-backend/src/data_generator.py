
"""
EstateOS - Synthetic Water Sensor Data Generator

Generates reproducible, timestamped water consumption data.
All generated measurements are synthetic and must not be
represented as real IoT sensor readings.
"""

from __future__ import annotations

import numpy as np
import pandas as pd

from config import (
    RANDOM_STATE,
    RAW_DATA_DIR,
    PROCESSED_DATA_DIR,
    DATASET_PATH,
)


def generate_sensor_data(
    apartments: int = 30,
    days: int = 60,
    readings_per_day: int = 24,
    random_state: int = RANDOM_STATE,
) -> pd.DataFrame:

    rng = np.random.default_rng(random_state)

    records = []

    timestamps = pd.date_range(
        start="2026-01-01",
        periods=days * readings_per_day,
        freq=f"{24 // readings_per_day}h",
    )

    for apartment_id in range(1, apartments + 1):

        baseline = rng.uniform(0.15, 0.65)
        daily_usage = rng.uniform(100, 260)

        # Each apartment receives a different normal usage pattern.
        for index, timestamp in enumerate(timestamps):

            hour = timestamp.hour

            morning_peak = 0.35 if 6 <= hour <= 9 else 0
            evening_peak = 0.30 if 18 <= hour <= 22 else 0
            night_reduction = 0.15 if hour <= 5 else 0

            normal_flow = (
                baseline
                + morning_peak
                + evening_peak
                - night_reduction
                + rng.normal(0, 0.06)
            )

            flow_rate = max(0.01, normal_flow)

            is_anomaly = 0
            anomaly_type = "normal"

            # Introduce a persistent leak in selected apartments.
            if apartment_id % 7 == 0 and 500 <= index < 620:
                flow_rate += rng.uniform(1.0, 2.0)
                is_anomaly = 1
                anomaly_type = "continuous_leak"

            # Introduce sudden abnormal flow spikes.
            elif rng.random() < 0.008:
                flow_rate += rng.uniform(1.5, 3.0)
                is_anomaly = 1
                anomaly_type = "flow_spike"

            # Night-time wastage.
            elif hour <= 4 and rng.random() < 0.025:
                flow_rate += rng.uniform(0.8, 1.8)
                is_anomaly = 1
                anomaly_type = "night_wastage"

            consumption = max(
                0.0,
                flow_rate * 60 * rng.uniform(0.7, 1.3),
            )

            records.append({
                "timestamp": timestamp,
                "apartment_id": f"UNIT-{apartment_id:03d}",
                "flow_rate": round(flow_rate, 4),
                "hour": hour,
                "daily_consumption": round(
                    daily_usage + consumption, 3
                ),
                "is_anomaly": is_anomaly,
                "anomaly_type": anomaly_type,
            })

    data = pd.DataFrame(records)

    # Calculate flow change separately for each apartment.
    data["flow_change"] = (
        data.groupby("apartment_id")["flow_rate"]
        .diff()
        .fillna(0)
    )

    data["flow_change"] = data["flow_change"].round(4)

    return data


def save_sensor_data() -> pd.DataFrame:

    data = generate_sensor_data()

    RAW_DATA_DIR.mkdir(parents=True, exist_ok=True)
    PROCESSED_DATA_DIR.mkdir(parents=True, exist_ok=True)

    raw_path = RAW_DATA_DIR / "water_sensor_raw.csv"

    data.to_csv(raw_path, index=False)
    data.to_csv(DATASET_PATH, index=False)

    print("\nESTATEOS SENSOR DATA GENERATION")
    print("--------------------------------")
    print(f"Total readings: {len(data):,}")
    print(f"Apartments: {data['apartment_id'].nunique()}")
    print(f"Anomalies: {data['is_anomaly'].sum():,}")
    print(
        f"Normal readings: "
        f"{(data['is_anomaly'] == 0).sum():,}"
    )
    print("\nAnomaly categories:")
    print(data["anomaly_type"].value_counts())

    print(f"\nRaw dataset: {raw_path}")
    print(f"Processed dataset: {DATASET_PATH}")

    return data


if __name__ == "__main__":
    save_sensor_data()

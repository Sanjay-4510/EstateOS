
"""
EstateOS - Predictive Maintenance Inference Engine

Loads the trained equipment Isolation Forest model
and detects unusual operating patterns.
"""

from __future__ import annotations

import json
import math
from typing import Any

import joblib
import numpy as np
import pandas as pd

from src.maintenance_config import (
    FEATURE_COLUMNS,
    MODEL_PATH,
    METADATA_PATH,
)


class EquipmentAnomalyDetector:

    def __init__(self):
        self.model = None
        self.metadata = None
        self.threshold = None

        self.load_model()

    def load_model(self):

        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                "Maintenance model not found. "
                "Run src.maintenance_train first."
            )

        if not METADATA_PATH.exists():
            raise FileNotFoundError(
                "Maintenance model metadata not found."
            )

        with open(
            METADATA_PATH,
            "r",
            encoding="utf-8",
        ) as file:
            self.metadata = json.load(file)

        self.threshold = float(
            self.metadata["anomaly_score_threshold"]
        )

        self.model = joblib.load(MODEL_PATH)

        print(
            f"Loaded {self.metadata['model_name']} "
            f"v{self.metadata['model_version']}"
        )

    @staticmethod
    def validate_reading(
        reading: dict[str, Any],
    ) -> pd.DataFrame:

        values = {}

        for feature in FEATURE_COLUMNS:

            if feature not in reading:
                raise ValueError(
                    f"Missing feature: {feature}"
                )

            try:
                value = float(reading[feature])
            except (TypeError, ValueError):
                raise ValueError(
                    f"{feature} must be numeric."
                )

            if not math.isfinite(value):
                raise ValueError(
                    f"{feature} must be finite."
                )

            values[feature] = value

        if not 0 <= values["temperature"] <= 150:
            raise ValueError(
                "Temperature must be between 0 and 150 °C."
            )

        if not 0 <= values["vibration"] <= 20:
            raise ValueError(
                "Vibration must be between 0 and 20 mm/s."
            )

        if not 0 <= values["usage"] <= 120:
            raise ValueError(
                "Usage must be between 0 and 120%."
            )

        return pd.DataFrame(
            [values],
            columns=FEATURE_COLUMNS,
        )

    @staticmethod
    def explain_reading(
        reading: dict[str, Any],
        is_anomaly: bool,
    ) -> list[str]:

        explanations = []

        if reading["temperature"] > 80:
            explanations.append(
                "Temperature is elevated compared with "
                "the synthetic training reference."
            )

        if reading["vibration"] > 5:
            explanations.append(
                "Vibration is elevated compared with "
                "the synthetic training reference."
            )

        if reading["usage"] > 100:
            explanations.append(
                "Equipment usage exceeds the nominal "
                "100% operating reference."
            )

        if reading["usage"] < 15:
            explanations.append(
                "Equipment usage is unusually low "
                "compared with the synthetic reference."
            )

        if is_anomaly and not explanations:
            explanations.append(
                "The combination of sensor features differs "
                "from patterns learned during training."
            )

        if not is_anomaly:
            explanations.append(
                "The model did not flag this reading "
                "as an unusual operating pattern."
            )

        return explanations

    def predict(
        self,
        reading: dict[str, Any],
    ) -> dict[str, Any]:

        frame = self.validate_reading(reading)

        anomaly_score = float(
            -self.model.score_samples(frame)[0]
        )

        is_anomaly = (
            anomaly_score >= self.threshold
        )

        if is_anomaly:
            risk_level = "HIGH"
            prediction = "ANOMALY"
        elif anomaly_score >= self.threshold * 0.8:
            risk_level = "MEDIUM"
            prediction = "NORMAL"
        else:
            risk_level = "LOW"
            prediction = "NORMAL"

        return {
            "model": self.metadata["model_name"],
            "model_version": self.metadata["model_version"],
            "prediction": prediction,
            "is_anomaly": bool(is_anomaly),
            "risk_level": risk_level,
            "anomaly_score": round(anomaly_score, 6),
            "threshold": round(self.threshold, 6),
            "explanation": self.explain_reading(
                reading,
                bool(is_anomaly),
            ),
            "data_source": "synthetic_demo_telemetry",
            "prediction_scope": (
                "Unusual operating-pattern detection; "
                "not verified equipment failure prediction."
            ),
        }


if __name__ == "__main__":

    detector = EquipmentAnomalyDetector()

    sample = {
        "temperature": 105,
        "vibration": 8.5,
        "usage": 110,
    }

    print("\nMAINTENANCE MODEL PREDICTION")
    print("============================")

    print(
        json.dumps(
            detector.predict(sample),
            indent=4,
        )
    )

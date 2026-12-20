
"""
EstateOS AI - Water Anomaly Inference Engine

Uses validated ONNX Runtime inference with
Joblib fallback.
"""

from __future__ import annotations

import json
import math
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import onnxruntime as ort
import pandas as pd

from config import (
    FEATURE_COLUMNS,
    MODEL_PATH,
    MODEL_DIR,
    ONNX_MODEL_PATH,
)

METADATA_PATH = MODEL_DIR / "model_metadata.json"


class WaterAnomalyDetector:
    """Production-oriented water anomaly inference engine."""

    def __init__(self):
        self.model = None
        self.session = None
        self.input_name = None
        self.score_output_name = None

        self.threshold = None
        self.metadata = None
        self.model_offset = None
        self.inference_engine = None

        self.load_model()

    def load_model(self) -> None:
        """Load model metadata and ONNX or Joblib model."""

        if not METADATA_PATH.exists():
            raise FileNotFoundError(
                "Model metadata not found. "
                "Run the training pipeline first."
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

        if not MODEL_PATH.exists():
            raise FileNotFoundError(
                "Original Joblib model not found. "
                "The model is also required for its offset "
                "and fallback inference."
            )

        # Load original model to retain offset_ and fallback.
        self.model = joblib.load(MODEL_PATH)
        self.model_offset = float(self.model.offset_)

        # Prefer ONNX Runtime when the exported model exists.
        if ONNX_MODEL_PATH.exists():
            try:
                session = ort.InferenceSession(
                    str(ONNX_MODEL_PATH),
                    providers=["CPUExecutionProvider"],
                )

                inputs = session.get_inputs()
                outputs = session.get_outputs()

                if len(inputs) != 1:
                    raise RuntimeError(
                        "Unexpected number of ONNX inputs."
                    )

                output_names = [
                    output.name for output in outputs
                ]

                if "scores" not in output_names:
                    raise RuntimeError(
                        "ONNX scores output is missing."
                    )

                self.session = session
                self.input_name = inputs[0].name
                self.score_output_name = "scores"
                self.inference_engine = "ONNX Runtime"

            except Exception as error:
                print(
                    "ONNX loading failed. "
                    f"Using Joblib fallback: {error}"
                )

                self.session = None

        if self.session is None:
            self.inference_engine = "Joblib"

        print(
            f"Loaded {self.metadata['model_name']} "
            f"v{self.metadata['model_version']}"
        )

        print(
            f"Inference engine: {self.inference_engine}"
        )

        print(
            f"Anomaly threshold: {self.threshold}"
        )

    @staticmethod
    def validate_reading(
        reading: dict[str, Any],
    ) -> pd.DataFrame:
        """Validate and convert sensor readings."""

        missing = [
            feature for feature in FEATURE_COLUMNS
            if feature not in reading
        ]

        if missing:
            raise ValueError(
                f"Missing sensor features: {missing}"
            )

        values = {}

        for feature in FEATURE_COLUMNS:
            try:
                value = float(reading[feature])
            except (TypeError, ValueError):
                raise ValueError(
                    f"{feature} must be a valid number."
                )

            if not math.isfinite(value):
                raise ValueError(
                    f"{feature} must be a finite number."
                )

            values[feature] = value

        if values["flow_rate"] < 0:
            raise ValueError(
                "Flow rate cannot be negative."
            )

        if not 0 <= values["hour"] <= 23:
            raise ValueError(
                "Hour must be between 0 and 23."
            )

        if not values["hour"].is_integer():
            raise ValueError(
                "Hour must be a whole number."
            )

        return pd.DataFrame(
            [values],
            columns=FEATURE_COLUMNS,
        )

    def calculate_anomaly_score(
        self,
        frame: pd.DataFrame,
    ) -> float:
        """Calculate anomaly score using ONNX or Joblib."""

        if self.session is not None:
            features = frame.to_numpy(
                dtype=np.float32
            )

            decision_output = self.session.run(
                [self.score_output_name],
                {
                    self.input_name: features
                },
            )[0]

            decision_score = float(
                np.asarray(decision_output).reshape(-1)[0]
            )

            # sklearn:
            # decision_function = score_samples - offset_
            #
            # EstateOS anomaly score = -score_samples
            anomaly_score = -(
                decision_score + self.model_offset
            )

            return float(anomaly_score)

        # Joblib fallback.
        return float(
            -self.model.score_samples(frame)[0]
        )

    @staticmethod
    def explain_anomaly(
        reading: dict[str, Any],
        prediction: bool,
    ) -> list[str]:

        explanations = []

        flow = float(reading["flow_rate"])
        daily = float(reading["daily_consumption"])
        change = abs(float(reading["flow_change"]))
        hour = int(reading["hour"])

        if flow > 1.0:
            explanations.append(
                "Water flow is higher than the configured "
                "normal reference range."
            )

        if daily > 350:
            explanations.append(
                "Daily water consumption exceeds the "
                "configured reference level."
            )

        if change > 0.5:
            explanations.append(
                "A significant change in water flow was detected."
            )

        if hour <= 4 and flow > 0.5:
            explanations.append(
                "Elevated water flow occurred during "
                "night-time hours."
            )

        if prediction and not explanations:
            explanations.append(
                "The combination of sensor features differs "
                "from patterns learned during model training."
            )

        if not prediction:
            explanations.append(
                "The model did not classify this reading "
                "as an anomaly."
            )

        return explanations

    def predict(
        self,
        reading: dict[str, Any],
    ) -> dict[str, Any]:
        """Return an anomaly prediction for one reading."""

        frame = self.validate_reading(reading)

        anomaly_score = self.calculate_anomaly_score(frame)

        is_anomaly = (
            anomaly_score >= self.threshold
        )

        if is_anomaly:
            risk_level = "HIGH"
        elif anomaly_score >= self.threshold * 0.8:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"

        return {
            "model": self.metadata["model_name"],
            "model_version": self.metadata["model_version"],
            "prediction": (
                "ANOMALY" if is_anomaly else "NORMAL"
            ),
            "is_anomaly": bool(is_anomaly),
            "risk_level": risk_level,
            "anomaly_score": round(anomaly_score, 6),
            "threshold": round(self.threshold, 6),
            "explanation": self.explain_anomaly(
                reading,
                bool(is_anomaly),
            ),
            "data_source": "synthetic_demo_input",
        }


if __name__ == "__main__":

    detector = WaterAnomalyDetector()

    sample_reading = {
        "flow_rate": 2.4,
        "hour": 2,
        "daily_consumption": 650,
        "flow_change": 1.7,
    }

    result = detector.predict(sample_reading)

    print("\nESTATEOS AI INFERENCE")
    print("=====================")

    print(
        json.dumps(
            result,
            indent=4,
        )
    )

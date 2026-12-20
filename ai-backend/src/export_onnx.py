
import sys
import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

import joblib
import numpy as np
import pandas as pd
import onnx
import onnxruntime as ort

from skl2onnx import convert_sklearn
from skl2onnx.common.data_types import FloatTensorType

from config import (
    MODEL_PATH,
    MODEL_DIR,
    DATASET_PATH,
    FEATURE_COLUMNS,
)

METADATA_PATH = MODEL_DIR / "model_metadata.json"
ONNX_PATH = MODEL_DIR / "isolation_forest.onnx"


def main():
    print("Loading trained Isolation Forest...")

    model = joblib.load(MODEL_PATH)

    with open(METADATA_PATH, "r", encoding="utf-8") as file:
        metadata = json.load(file)

    threshold = float(metadata["anomaly_score_threshold"])

    print("Features:", metadata["features"])
    print("Threshold:", threshold)
    print("Model offset:", model.offset_)

    initial_types = [
        (
            "sensor_features",
            FloatTensorType([None, len(FEATURE_COLUMNS)])
        )
    ]

    print("\nExporting Isolation Forest to ONNX...")

    # Do not enable score_samples.
    # The standard 'scores' output is decision_function.
    onnx_model = convert_sklearn(
        model,
        initial_types=initial_types,
        target_opset={
            "": 17,
            "ai.onnx.ml": 3,
        },
    )

    print("\nChecking ONNX model...")

    onnx.checker.check_model(onnx_model)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    onnx.save_model(onnx_model, str(ONNX_PATH))

    print("ONNX model saved:", ONNX_PATH)

    print("\nLoading validation data...")

    dataset = pd.read_csv(DATASET_PATH)

    X = dataset[FEATURE_COLUMNS].astype(np.float32)

    sample = X.sample(
        n=min(500, len(X)),
        random_state=42,
    ).to_numpy(dtype=np.float32)

    print("Validation samples:", len(sample))

    print("\nRunning original Python model...")

    python_scores = -model.score_samples(sample)

    print("\nStarting ONNX Runtime...")

    session = ort.InferenceSession(
        str(ONNX_PATH),
        providers=["CPUExecutionProvider"],
    )

    input_name = session.get_inputs()[0].name

    output_names = [
        output.name for output in session.get_outputs()
    ]

    print("\nONNX outputs:")

    for output in session.get_outputs():
        print(
            output.name,
            "| Shape:", output.shape,
            "| Type:", output.type,
        )

    if "scores" not in output_names:
        raise RuntimeError(
            f"Expected 'scores' output. Found: {output_names}"
        )

    outputs = session.run(
        output_names,
        {input_name: sample},
    )

    scores_index = output_names.index("scores")

    # ONNX scores output = sklearn decision_function.
    onnx_decision = np.asarray(
        outputs[scores_index],
        dtype=np.float64,
    ).reshape(-1)

    # decision_function = score_samples - offset_
    # anomaly_score = -score_samples
    onnx_scores = -(
        onnx_decision + float(model.offset_)
    )

    if len(onnx_scores) != len(python_scores):
        raise RuntimeError(
            "Python and ONNX output lengths do not match."
        )

    python_predictions = python_scores >= threshold
    onnx_predictions = onnx_scores >= threshold

    max_difference = float(
        np.max(np.abs(python_scores - onnx_scores))
    )

    agreement = float(
        np.mean(
            python_predictions == onnx_predictions
        ) * 100
    )

    print("\n========== VALIDATION RESULTS ==========")

    print("Samples:", len(sample))
    print("Python anomaly count:", int(python_predictions.sum()))
    print("ONNX anomaly count:", int(onnx_predictions.sum()))
    print("Maximum score difference:", max_difference)
    print("Classification agreement:", f"{agreement:.2f}%")

    scores_match = np.allclose(
        python_scores,
        onnx_scores,
        rtol=1e-4,
        atol=1e-5,
    )

    if not scores_match:
        raise RuntimeError(
            "ONNX scores do not match Python scores."
        )

    if agreement < 99.0:
        raise RuntimeError(
            "Classification agreement is below 99%."
        )

    print("\nSUCCESS: ONNX export and validation passed.")
    print("Model location:", ONNX_PATH)


if __name__ == "__main__":
    main()

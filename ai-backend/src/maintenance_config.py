
from pathlib import Path

# ==========================================
# ESTATEOS - PREDICTIVE MAINTENANCE CONFIG
# ==========================================

from config import (
    PROJECT_ROOT,
    DATA_DIR,
    MODEL_DIR,
    REPORT_DIR,
)

MAINTENANCE_DATA_DIR = DATA_DIR / "maintenance"
MAINTENANCE_MODEL_DIR = MODEL_DIR / "maintenance"
MAINTENANCE_REPORT_DIR = REPORT_DIR / "maintenance"

for directory in (
    MAINTENANCE_DATA_DIR,
    MAINTENANCE_MODEL_DIR,
    MAINTENANCE_REPORT_DIR,
):
    directory.mkdir(parents=True, exist_ok=True)


# ==========================================
# MODEL DETAILS
# ==========================================

MAINTENANCE_MODEL_NAME = "equipment_isolation_forest"
MAINTENANCE_MODEL_VERSION = "1.0.0"

RANDOM_STATE = 42
N_ESTIMATORS = 300
CONTAMINATION = 0.05

# ==========================================
# EQUIPMENT FEATURES
# ==========================================

FEATURE_COLUMNS = [
    "temperature",
    "vibration",
    "usage",
]

# ==========================================
# MODEL ARTIFACTS
# ==========================================

MODEL_PATH = (
    MAINTENANCE_MODEL_DIR
    / "equipment_isolation_forest.joblib"
)

METADATA_PATH = (
    MAINTENANCE_MODEL_DIR
    / "model_metadata.json"
)

DATASET_PATH = (
    MAINTENANCE_DATA_DIR
    / "equipment_sensor_dataset.csv"
)

METRICS_PATH = (
    MAINTENANCE_REPORT_DIR
    / "evaluation_metrics.json"
)

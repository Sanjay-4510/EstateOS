
from pathlib import Path

# ==========================================
# ESTATEOS AI - CENTRAL CONFIGURATION
# ==========================================

PROJECT_ROOT = Path(__file__).resolve().parent

DATA_DIR = PROJECT_ROOT / "data"
RAW_DATA_DIR = DATA_DIR / "raw"
PROCESSED_DATA_DIR = DATA_DIR / "processed"

MODEL_DIR = PROJECT_ROOT / "models"
REPORT_DIR = PROJECT_ROOT / "reports"

# Create required directories automatically.
for directory in (
    RAW_DATA_DIR,
    PROCESSED_DATA_DIR,
    MODEL_DIR,
    REPORT_DIR,
):
    directory.mkdir(parents=True, exist_ok=True)


# ==========================================
# MODEL CONFIGURATION
# ==========================================

PROJECT_NAME = "EstateOS Water Anomaly Detection"

MODEL_NAME = "isolation_forest"
MODEL_VERSION = "1.0.0"

RANDOM_STATE = 42
TEST_SIZE = 0.20

N_ESTIMATORS = 300
CONTAMINATION = 0.05
MAX_SAMPLES = "auto"


# ==========================================
# SENSOR FEATURE DEFINITIONS
# ==========================================

FEATURE_COLUMNS = [
    "flow_rate",
    "hour",
    "daily_consumption",
    "flow_change",
]

TARGET_COLUMN = "is_anomaly"


# ==========================================
# SENSOR SETTINGS
# ==========================================

FLOW_RATE_UNIT = "litres_per_minute"

NORMAL_FLOW_MIN = 0.05
NORMAL_FLOW_MAX = 1.00

ANOMALY_SCORE_THRESHOLD = 0.0


# ==========================================
# MODEL ARTIFACT PATHS
# ==========================================

MODEL_PATH = MODEL_DIR / "isolation_forest.joblib"
SCALER_PATH = MODEL_DIR / "scaler.joblib"

ONNX_MODEL_PATH = MODEL_DIR / "isolation_forest.onnx"

METRICS_PATH = REPORT_DIR / "evaluation_metrics.json"
CONFUSION_MATRIX_PATH = REPORT_DIR / "confusion_matrix.png"
FEATURE_IMPORTANCE_PATH = REPORT_DIR / "feature_analysis.json"

DATASET_PATH = PROCESSED_DATA_DIR / "water_sensor_dataset.csv"

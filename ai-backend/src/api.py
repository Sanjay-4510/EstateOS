
"""
EstateOS AI - FastAPI Service

Provides two independent ML services:
1. Water consumption anomaly detection
2. Equipment operating-pattern anomaly detection
"""

from __future__ import annotations

from functools import lru_cache
from typing import Literal

from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict, Field

from src.inference import WaterAnomalyDetector
from src.maintenance_inference import EquipmentAnomalyDetector
from src.document_intelligence import analyze_pdf
from src.energy_intelligence import analyze_energy_usage


# ==========================================
# APPLICATION
# ==========================================

app = FastAPI(
    title="EstateOS AI",
    description=(
        "AI services for water consumption and "
        "equipment operating-pattern anomaly detection."
    ),
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
        allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://estate-os-snapdragon.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ==========================================
# MODEL LOADERS
# ==========================================

@lru_cache(maxsize=1)
def get_detector() -> WaterAnomalyDetector:
    """Load Water AI model once."""
    return WaterAnomalyDetector()


@lru_cache(maxsize=1)
def get_maintenance_detector() -> EquipmentAnomalyDetector:
    """Load Predictive Maintenance model once."""
    return EquipmentAnomalyDetector()


# ==========================================
# WATER AI SCHEMAS
# ==========================================

class SensorReading(BaseModel):
    model_config = ConfigDict(extra="forbid")

    apartment_id: str = Field(min_length=1, max_length=30)
    flow_rate: float = Field(ge=0, le=100)
    hour: int = Field(ge=0, le=23)
    daily_consumption: float = Field(ge=0, le=100000)
    flow_change: float = Field(ge=-100, le=100)


class PredictionResponse(BaseModel):
    apartment_id: str
    model: str
    model_version: str
    prediction: Literal["NORMAL", "ANOMALY"]
    is_anomaly: bool
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    anomaly_score: float
    threshold: float
    explanation: list[str]
    data_source: str


# ==========================================
# MAINTENANCE AI SCHEMAS
# ==========================================

class MaintenanceSensorReading(BaseModel):
    model_config = ConfigDict(extra="forbid")

    equipment_code: str = Field(min_length=1, max_length=50)

    temperature: float = Field(
        ge=0,
        le=150,
        description="Equipment temperature in Celsius",
    )

    vibration: float = Field(
        ge=0,
        le=20,
        description="Equipment vibration in mm/s",
    )

    usage: float = Field(
        ge=0,
        le=120,
        description="Equipment usage percentage",
    )


class MaintenancePredictionResponse(BaseModel):
    equipment_code: str
    model: str
    model_version: str
    prediction: Literal["NORMAL", "ANOMALY"]
    is_anomaly: bool
    risk_level: Literal["LOW", "MEDIUM", "HIGH"]
    anomaly_score: float
    threshold: float
    explanation: list[str]
    data_source: str
    prediction_scope: str


# ==========================================
# GENERAL HEALTH ENDPOINTS
# ==========================================

@app.get("/")
def root():
    return {
        "application": "EstateOS AI",
        "version": "2.0.0",
        "services": [
            "Water Anomaly Detection",
            "Equipment Operating-Pattern Detection",
        ],
        "status": "running",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "EstateOS AI",
    }


# ==========================================
# WATER AI HEALTH
# ==========================================

@app.get("/ready")
def readiness():
    try:
        detector = get_detector()

        return {
            "status": "ready",
            "model_loaded": detector.model is not None,
            "model_version": detector.metadata["model_version"],
        }

    except (FileNotFoundError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Water AI model is not available.",
        )


# ==========================================
# WATER AI MODEL INFORMATION
# ==========================================

@app.get("/model/info")
def model_info():
    try:
        detector = get_detector()

        return {
            "name": detector.metadata["model_name"],
            "version": detector.metadata["model_version"],
            "algorithm": detector.metadata["algorithm"],
            "training_type": detector.metadata["training_type"],
            "dataset_type": detector.metadata["dataset_type"],
            "features": detector.metadata["features"],
            "test_metrics": detector.metadata["test_metrics"],
        }

    except (FileNotFoundError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Water AI model information unavailable.",
        )


# ==========================================
# WATER AI PREDICTION
# ==========================================

@app.post(
    "/predict",
    response_model=PredictionResponse,
)
def predict_water_anomaly(reading: SensorReading):

    try:
        detector = get_detector()

        result = detector.predict({
            "flow_rate": reading.flow_rate,
            "hour": reading.hour,
            "daily_consumption": reading.daily_consumption,
            "flow_change": reading.flow_change,
        })

        result["apartment_id"] = reading.apartment_id
        result["data_source"] = "api_sensor_input"

        return result

    except FileNotFoundError:
        raise HTTPException(
            status_code=503,
            detail="Water AI model has not been trained yet.",
        )

    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An unexpected Water AI inference error occurred.",
        )


# ==========================================
# PREDICTIVE MAINTENANCE HEALTH
# ==========================================

@app.get("/maintenance/health")
def maintenance_health():
    try:
        detector = get_maintenance_detector()

        return {
            "status": "ready",
            "model_loaded": detector.model is not None,
            "model_version": detector.metadata["model_version"],
            "service": "Equipment Operating-Pattern Detection",
        }

    except (FileNotFoundError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Predictive Maintenance model is not available.",
        )


# ==========================================
# PREDICTIVE MAINTENANCE MODEL INFORMATION
# ==========================================

@app.get("/maintenance/model/info")
def maintenance_model_info():
    try:
        detector = get_maintenance_detector()

        return {
            "name": detector.metadata["model_name"],
            "version": detector.metadata["model_version"],
            "algorithm": detector.metadata["algorithm"],
            "features": detector.metadata["features"],
            "dataset_type": detector.metadata.get(
                "dataset_type",
                "synthetic",
            ),
            "test_metrics": detector.metadata.get(
                "test_metrics",
                {},
            ),
            "prediction_scope": (
                "Unusual operating-pattern detection; "
                "not verified equipment failure prediction."
            ),
        }

    except (FileNotFoundError, KeyError, ValueError):
        raise HTTPException(
            status_code=503,
            detail="Maintenance model information unavailable.",
        )


# ==========================================
# PREDICTIVE MAINTENANCE INFERENCE
# ==========================================

@app.post(
    "/predict/maintenance",
    response_model=MaintenancePredictionResponse,
)
def predict_equipment_anomaly(
    reading: MaintenanceSensorReading,
):

    try:
        detector = get_maintenance_detector()

        result = detector.predict({
            "temperature": reading.temperature,
            "vibration": reading.vibration,
            "usage": reading.usage,
        })

        result["equipment_code"] = reading.equipment_code

        return result

    except FileNotFoundError:
        raise HTTPException(
            status_code=503,
            detail="Maintenance AI model has not been trained yet.",
        )

    except (ValueError, KeyError) as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        )

    except Exception:
        raise HTTPException(
            status_code=500,
            detail="An unexpected Maintenance AI inference error occurred.",
        )


# ==========================================
# PROPERTY MATCHMAKER
# ==========================================

class MatchProperty(BaseModel):
    id: str
    name: str
    location: str
    property_type: str
    bedrooms: int = Field(ge=0, le=20)
    buy_price: float = Field(default=0, ge=0)
    monthly_rent: float = Field(default=0, ge=0)
    amenities: list[str] = Field(default_factory=list)


class MatchPreferences(BaseModel):
    transaction_type: Literal["Buy", "Rent"]
    budget: float = Field(default=0, ge=0)
    location: str = ""
    property_type: str = ""
    bedrooms: int = Field(default=0, ge=0, le=20)
    amenities: list[str] = Field(default_factory=list)


class PropertyMatchRequest(BaseModel):
    preferences: MatchPreferences
    properties: list[MatchProperty] = Field(min_length=1, max_length=100)


class EnergyAnalyzeRequest(BaseModel):
    readings: list[float] = Field(min_length=3, max_length=500)
    current_usage: float = Field(ge=0)
    threshold: float = Field(default=2.0, gt=0)


def calculate_property_match(
    property_item: MatchProperty,
    preferences: MatchPreferences,
):
    reasons = []
    missing_amenities = []

    price = (
        property_item.buy_price
        if preferences.transaction_type == "Buy"
        else property_item.monthly_rent
    )

    if preferences.budget <= 0:
        budget_score = 50
    elif price <= 0:
        budget_score = 0
    elif price <= preferences.budget:
        budget_score = 100
        reasons.append("Within your budget")
    else:
        budget_score = max(
            0,
            100 * (
                1 - (price - preferences.budget) / preferences.budget
            ),
        )
        if budget_score > 0:
            reasons.append("Slightly above your budget")

    if not preferences.location:
        location_score = 50
    elif preferences.location.lower() == property_item.location.lower():
        location_score = 100
        reasons.append("Preferred location")
    elif (
        preferences.location.lower() in property_item.location.lower()
        or property_item.location.lower() in preferences.location.lower()
    ):
        location_score = 70
        reasons.append("Nearby preferred location")
    else:
        location_score = 0

    requested = {
        item.strip().lower()
        for item in preferences.amenities
        if item.strip()
    }
    available = {
        item.strip().lower()
        for item in property_item.amenities
        if item.strip()
    }

    if not requested:
        amenity_score = 50
    else:
        matched = requested.intersection(available)
        amenity_score = len(matched) / len(requested) * 100
        missing_amenities = sorted(requested - available)

        if matched:
            reasons.append(f"{len(matched)} preferred amenities matched")

    if not preferences.property_type:
        type_score = 50
    elif (
        preferences.property_type.lower()
        == property_item.property_type.lower()
    ):
        type_score = 100
        reasons.append("Preferred property type")
    else:
        type_score = 0

    if preferences.bedrooms <= 0:
        bedroom_score = 50
    elif preferences.bedrooms == property_item.bedrooms:
        bedroom_score = 100
        reasons.append("Exact bedroom preference")
    elif abs(preferences.bedrooms - property_item.bedrooms) == 1:
        bedroom_score = 60
    else:
        bedroom_score = 0

    final_score = (
        budget_score * 0.35
        + location_score * 0.25
        + amenity_score * 0.20
        + type_score * 0.10
        + bedroom_score * 0.10
    )

    if not reasons:
        reasons.append("Some preferences match")

    return {
        "property": property_item.model_dump(),
        "match_score": round(final_score, 2),
        "reasons": reasons,
        "missing_amenities": missing_amenities,
    }


@app.post("/match/properties")
def match_properties(request: PropertyMatchRequest):
    results = [
        calculate_property_match(item, request.preferences)
        for item in request.properties
    ]

    results.sort(
        key=lambda item: item["match_score"],
        reverse=True,
    )

    return {
        "service": "EstateOS Property Matchmaker",
        "algorithm": "Explainable weighted preference ranking",
        "weights": {
            "budget": 0.35,
            "location": 0.25,
            "amenities": 0.20,
            "property_type": 0.10,
            "bedrooms": 0.10,
        },
        "total_properties": len(results),
        "results": results,
    }


# ==========================================
# AI DOCUMENT INTELLIGENCE
# ==========================================

@app.get("/documents/health")
def document_intelligence_health():
    return {
        "status": "ready",
        "service": "EstateOS AI Document Intelligence",
        "supported_formats": ["PDF"],
        "maximum_file_size_mb": 10,
        "capabilities": [
            "Document classification",
            "Text extraction",
            "Date and amount extraction",
            "Reference number extraction",
            "Basic document review flags",
        ],
    }


@app.post("/documents/analyze")
async def analyze_property_document(
    file: UploadFile = File(...),
):
    allowed_content_types = {
        "application/pdf",
        "application/x-pdf",
        "application/octet-stream",
    }

    if (
        file.content_type not in allowed_content_types
        and not (file.filename or "").lower().endswith(".pdf")
    ):
        raise HTTPException(
            status_code=415,
            detail="Only PDF documents are supported.",
        )

    if not (file.filename or "").lower().endswith(".pdf"):
        raise HTTPException(
            status_code=415,
            detail="Please upload a PDF file.",
        )

    try:
        file_bytes = await file.read(10 * 1024 * 1024 + 1)

        result = analyze_pdf(
            filename=file.filename or "document.pdf",
            file_bytes=file_bytes,
        )

        return {
            "service": "EstateOS AI Document Intelligence",
            "status": "success",
            **result,
        }

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    finally:
        await file.close()


@app.post("/energy/analyze")
def analyze_energy(request: EnergyAnalyzeRequest):
    try:
        return analyze_energy_usage(
            readings=request.readings,
            current_usage=request.current_usage,
            threshold=request.threshold,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        ) from error

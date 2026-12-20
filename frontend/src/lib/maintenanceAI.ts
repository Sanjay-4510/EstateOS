
import { supabase } from "./supabase";

const API_BASE = "https://estateos-kfz4.onrender.com";

export type MaintenanceReading = {
  equipment_code: string;
  temperature: number;
  vibration: number;
  usage: number;
};

export type MaintenancePrediction = {
  equipment_code: string;
  model: string;
  model_version: string;
  prediction: "NORMAL" | "ANOMALY";
  is_anomaly: boolean;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  anomaly_score: number;
  threshold: number;
  explanation: string[];
  data_source: string;
  prediction_scope: string;
};

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });
  } catch {
    throw new Error(
      "Cannot connect to EstateOS AI. Make sure the Python backend is running on port 8000."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `AI request failed (${response.status}).`
    );
  }

  return data as T;
}

export async function predictEquipmentAnomaly(
  reading: MaintenanceReading
): Promise<MaintenancePrediction> {
  return request<MaintenancePrediction>(
    "/predict/maintenance",
    {
      method: "POST",
      body: JSON.stringify(reading),
    }
  );
}

export async function checkMaintenanceAIHealth() {
  return request<{
    status: string;
    model_loaded: boolean;
    model_version: string;
    service: string;
  }>("/maintenance/health");
}

export async function getMaintenanceModelInfo() {
  return request<{
    name: string;
    version: string;
    algorithm: string;
    features: string[];
    dataset_type: string;
    test_metrics: Record<string, number>;
    prediction_scope: string;
  }>("/maintenance/model/info");
}

export type MaintenancePredictionRecord = {
  id: string;
  user_id: string;
  equipment_id: string;
  equipment_code: string;
  temperature: number;
  vibration: number;
  usage: number;
  prediction: string;
  is_anomaly: boolean;
  risk_level: string;
  anomaly_score: number;
  threshold: number;
  model_version: string;
  explanation: string[];
  data_source: string;
  created_at: string;
};

export async function saveMaintenancePrediction(
  userId: string,
  equipmentId: string,
  reading: MaintenanceReading,
  result: MaintenancePrediction
): Promise<MaintenancePredictionRecord> {
  const { data, error } = await supabase
    .from("maintenance_ai_predictions")
    .insert({
      user_id: userId,
      equipment_id: equipmentId,
      equipment_code: reading.equipment_code,
      temperature: reading.temperature,
      vibration: reading.vibration,
      usage: reading.usage,
      prediction: result.prediction,
      is_anomaly: result.is_anomaly,
      risk_level: result.risk_level,
      anomaly_score: result.anomaly_score,
      threshold: result.threshold,
      model_version: result.model_version,
      explanation: result.explanation,
      data_source: result.data_source,
    })
    .select()
    .single();

  if (error) {
    throw new Error(`Could not save maintenance prediction: ${error.message}`);
  }

  return data as MaintenancePredictionRecord;
}

export async function loadMaintenancePredictionHistory(
  userId: string,
  limit = 100
): Promise<MaintenancePredictionRecord[]> {
  const { data, error } = await supabase
    .from("maintenance_ai_predictions")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw new Error(`Could not load maintenance history: ${error.message}`);
  }

  return (data ?? []) as MaintenancePredictionRecord[];
}

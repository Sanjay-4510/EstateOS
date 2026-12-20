
const AI_API_URL = "https://estateos-kfz4.onrender.com";

export interface WaterSensorReading {
  apartment_id: string;
  flow_rate: number;
  hour: number;
  daily_consumption: number;
  flow_change: number;
}

export interface WaterAnomalyResult {
  apartment_id: string;
  model: string;
  model_version: string;
  prediction: "NORMAL" | "ANOMALY";
  is_anomaly: boolean;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  anomaly_score: number;
  threshold: number;
  explanation: string[];
  data_source: string;
}

export interface AIHealthResult {
  status: string;
  model_loaded: boolean;
  model_version: string;
}

async function request<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${AI_API_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.detail || `AI service error: ${response.status}`
    );
  }

  return response.json() as Promise<T>;
}

export const aiService = {
  async checkHealth(): Promise<AIHealthResult> {
    return request<AIHealthResult>("/ready");
  },

  async predictWaterAnomaly(
    reading: WaterSensorReading
  ): Promise<WaterAnomalyResult> {
    return request<WaterAnomalyResult>("/predict", {
      method: "POST",
      body: JSON.stringify(reading),
    });
  },
};

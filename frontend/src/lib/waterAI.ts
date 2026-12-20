import { supabase } from "./supabase";

export const WATER_AI_API = "https://estateos-kfz4.onrender.com";

export interface WaterPredictionInput {
  apartment_id: string;
  flow_rate: number;
  hour: number;
  daily_consumption: number;
  flow_change: number;
}

export interface WaterPrediction {
  apartment_id: string;
  model: string;
  model_version: string;
  prediction: "NORMAL" | "ANOMALY";
  is_anomaly: boolean;
  risk_level: "LOW" | "MEDIUM" | "HIGH";
  anomaly_score: number;
  threshold: number;
  explanation: string[];
  data_source?: string;
}

export interface WaterPredictionHistory extends WaterPredictionInput {
  id: string;
  user_id: string;
  prediction: string;
  is_anomaly: boolean;
  risk_level: string;
  anomaly_score: number;
  threshold: number;
  model: string | null;
  model_version: string | null;
  explanation: string[];
  data_source: string | null;
  created_at: string;
}

export async function checkWaterAIHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${WATER_AI_API}/ready`);
    if (!response.ok) return false;

    const result = await response.json();
    return result.status === "ready";
  } catch {
    return false;
  }
}

export async function predictWaterAnomaly(
  input: WaterPredictionInput
): Promise<WaterPrediction> {
  const response = await fetch(`${WATER_AI_API}/predict`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || "Water AI prediction failed.");
  }

  return response.json() as Promise<WaterPrediction>;
}

export async function saveWaterPrediction(
  input: WaterPredictionInput,
  result: WaterPrediction
): Promise<WaterPredictionHistory> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to save prediction history.");

  const { data, error } = await supabase
    .from("water_ai_predictions")
    .insert({
      user_id: user.id,
      apartment_id: input.apartment_id,
      flow_rate: input.flow_rate,
      hour: input.hour,
      daily_consumption: input.daily_consumption,
      flow_change: input.flow_change,
      prediction: result.prediction,
      is_anomaly: result.is_anomaly,
      risk_level: result.risk_level,
      anomaly_score: result.anomaly_score,
      threshold: result.threshold,
      model: result.model,
      model_version: result.model_version,
      explanation: result.explanation,
      data_source: result.data_source ?? "manual_test_input",
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as WaterPredictionHistory;
}

export async function loadWaterPredictionHistory(
  limit = 100
): Promise<WaterPredictionHistory[]> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please sign in to view prediction history.");

  const { data, error } = await supabase
    .from("water_ai_predictions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []) as WaterPredictionHistory[];
}

export async function deleteWaterPrediction(id: string): Promise<void> {
  const { error } = await supabase
    .from("water_ai_predictions")
    .delete()
    .eq("id", id);

  if (error) throw error;
}

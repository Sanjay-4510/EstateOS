import { supabase } from "./supabase";

export interface EnergyReading {
  id: string;
  user_id: string;
  reading_month: string;
  consumption_kwh: number;
  source: string;
  created_at: string;
}

export async function loadEnergyReadings(): Promise<EnergyReading[]> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData.user) {
    throw new Error("Please sign in to access energy records.");
  }

  const { data, error } = await supabase
    .from("energy_readings")
    .select("*")
    .eq("user_id", authData.user.id)
    .order("reading_month", { ascending: true });

  if (error) throw error;

  return (data ?? []) as EnergyReading[];
}

export async function addEnergyReading(
  readingMonth: string,
  consumptionKwh: number
): Promise<EnergyReading> {
  if (!Number.isFinite(consumptionKwh) || consumptionKwh < 0) {
    throw new Error("Enter a valid non-negative energy reading.");
  }

  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData.user) {
    throw new Error("Please sign in before adding energy readings.");
  }

  const { data, error } = await supabase
    .from("energy_readings")
    .insert({
      user_id: authData.user.id,
      reading_month: readingMonth,
      consumption_kwh: consumptionKwh,
      source: "manual",
    })
    .select()
    .single();

  if (error) throw error;

  return data as EnergyReading;
}

export async function deleteEnergyReading(id: string): Promise<void> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser();

  if (authError) throw authError;

  if (!authData.user) {
    throw new Error("Please sign in before deleting energy readings.");
  }

  const { error } = await supabase
    .from("energy_readings")
    .delete()
    .eq("id", id)
    .eq("user_id", authData.user.id);

  if (error) throw error;
}

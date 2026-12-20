
import { supabase } from "./supabase";
import type { PropertyHealthInputs } from "./propertyHealth";

export async function loadPropertyHealthInputs(
  userId: string
): Promise<PropertyHealthInputs> {
  // Load the user's AI, energy, and maintenance records.
  const [
    equipmentResult,
    waterResult,
    energyResult,
    recordsResult,
    buildingsResult,
  ] = await Promise.all([
    supabase
      .from("predictive_equipment")
      .select("id, risk")
      .eq("user_id", userId),

    supabase
      .from("water_ai_predictions")
      .select("id, is_anomaly")
      .eq("user_id", userId),

    supabase
      .from("energy_readings")
      .select("id, consumption_kwh")
      .eq("user_id", userId)
      .order("reading_month", { ascending: true }),

    supabase
      .from("portal_records")
      .select("id, category, status")
      .eq("user_id", userId),

    supabase
      .from("community_buildings")
      .select("id, total_units")
      .eq("created_by", userId),
  ]);

  if (equipmentResult.error) throw equipmentResult.error;
  if (waterResult.error) throw waterResult.error;
  if (energyResult.error) throw energyResult.error;
  if (recordsResult.error) throw recordsResult.error;
  if (buildingsResult.error) throw buildingsResult.error;

  const equipment = equipmentResult.data || [];
  const waterPredictions = waterResult.data || [];
  const energyReadings = energyResult.data ?? [];
  const records = recordsResult.data || [];
  const buildings = buildingsResult.data || [];

  // Predictive maintenance metrics.
  const equipmentCount = equipment.length;

  const highRiskEquipment = equipment.filter((item) => {
    const risk = String(item.risk || "").toLowerCase();
    return risk === "high" || risk === "critical";
  }).length;

  // Water AI metrics.
  const waterPredictionCount = waterPredictions.length;

  const waterAnomalyCount = waterPredictions.filter(
    (item) => item.is_anomaly === true
  ).length;

  const energyReadingCount = energyReadings.length;

  let energyAnomalyCount = 0;

  if (energyReadings.length >= 4) {
    const historical = energyReadings
      .slice(0, -1)
      .map((item) => Number(item.consumption_kwh));

    const current = Number(
      energyReadings[energyReadings.length - 1].consumption_kwh
    );

    const average =
      historical.reduce((sum, value) => sum + value, 0) /
      historical.length;

    const variance =
      historical.reduce(
        (sum, value) => sum + Math.pow(value - average, 2),
        0
      ) / historical.length;

    const standardDeviation = Math.sqrt(variance);

    const anomalyScore =
      standardDeviation === 0
        ? current > average ? 3 : 0
        : (current - average) / standardDeviation;

    energyAnomalyCount = anomalyScore >= 2 ? 1 : 0;
  }

  // Maintenance ticket metrics.
  const maintenanceRecords = records.filter((record) =>
    String(record.category || "").toLowerCase().includes("maintenance")
  );

  const totalMaintenanceTickets = maintenanceRecords.length;

  const resolvedMaintenanceTickets = maintenanceRecords.filter(
    (record) => String(record.status || "").toLowerCase() === "resolved"
  ).length;

  // Community occupancy metrics.
  const totalUnits = buildings.reduce(
    (total, building) => total + Number(building.total_units || 0),
    0
  );

  const buildingIds = buildings.map((building) => building.id);

  let occupiedUnits = 0;

  if (buildingIds.length > 0) {
    const { data: residents, error: residentsError } = await supabase
      .from("community_residents")
      .select("building_id, unit_number, occupancy_status")
      .in("building_id", buildingIds);

    if (residentsError) throw residentsError;

    // Count each active unit only once.
    const occupiedUnitKeys = new Set(
      (residents || [])
        .filter(
          (resident) =>
            String(resident.occupancy_status || "").toLowerCase() === "active"
        )
        .map(
          (resident) =>
            `${resident.building_id}:${String(
              resident.unit_number || ""
            ).trim().toLowerCase()}`
        )
        .filter((key) => !key.endsWith(":"))
    );

    occupiedUnits = occupiedUnitKeys.size;
  }

  return {
    equipmentCount,
    highRiskEquipment,
    waterPredictionCount,
    waterAnomalyCount,
    energyReadingCount,
    energyAnomalyCount,
    totalUnits,
    occupiedUnits,
    totalMaintenanceTickets,
    resolvedMaintenanceTickets,
  };
}

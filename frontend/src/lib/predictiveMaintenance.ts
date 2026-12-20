
import { supabase } from "./supabase";
import { createPortalRecord } from "./portalRecords";

// ==========================================
// TYPES
// ==========================================

export type EquipmentRisk = "Low" | "Medium" | "High" | "Critical";

export type EquipmentStatus =
  | "Active"
  | "Under Maintenance"
  | "Resolved";

export interface Equipment {
  id: string;
  equipmentCode: string;
  name: string;
  location: string;
  category: string;
  health: number;
  risk: EquipmentRisk;
  temperature: number;
  vibration: number;
  usage: number;
  lastService: string | null;
  prediction: string;
  recommendation: string;
  status: EquipmentStatus;
  maintenanceTicketId: string | null;
}

export type EquipmentInput = Omit<
  Equipment,
  "id" | "maintenanceTicketId"
> & Partial<Pick<Equipment, "maintenanceTicketId">>;

export interface SensorReadingInput {
  equipmentId: string;
  temperature: number;
  vibration: number;
  usage: number;
  health: number;
  risk: EquipmentRisk;
}

// ==========================================
// DATABASE ROW MAPPING
// ==========================================

type EquipmentRow = {
  id: string;
  equipment_code: string;
  name: string;
  location: string;
  category: string;
  health: number;
  risk: EquipmentRisk;
  temperature: number;
  vibration: number;
  usage: number;
  last_service: string | null;
  prediction: string | null;
  recommendation: string | null;
  status: EquipmentStatus;
  maintenance_ticket_id: string | null;
};

function mapEquipment(row: EquipmentRow): Equipment {
  return {
    id: row.id,
    equipmentCode: row.equipment_code,
    name: row.name,
    location: row.location,
    category: row.category,
    health: row.health,
    risk: row.risk,
    temperature: Number(row.temperature),
    vibration: Number(row.vibration),
    usage: Number(row.usage),
    lastService: row.last_service,
    prediction: row.prediction || "Monitoring",
    recommendation: row.recommendation || "Continue routine monitoring.",
    status: row.status,
    maintenanceTicketId: row.maintenance_ticket_id ?? null,
  };
}

function toDatabaseRecord(userId: string, equipment: EquipmentInput) {
  return {
    user_id: userId,
    equipment_code: equipment.equipmentCode,
    name: equipment.name,
    location: equipment.location,
    category: equipment.category,
    health: equipment.health,
    risk: equipment.risk,
    temperature: equipment.temperature,
    vibration: equipment.vibration,
    usage: equipment.usage,
    last_service: equipment.lastService || null,
    prediction: equipment.prediction,
    recommendation: equipment.recommendation,
    status: equipment.status,
    maintenance_ticket_id: equipment.maintenanceTicketId ?? null,
    updated_at: new Date().toISOString(),
  };
}

const EQUIPMENT_COLUMNS =
  "id, equipment_code, name, location, category, health, risk, temperature, vibration, usage, last_service, prediction, recommendation, status, maintenance_ticket_id";

// ==========================================
// LOAD EQUIPMENT
// ==========================================

export async function loadEquipment(
  userId: string
): Promise<Equipment[]> {
  const { data, error } = await supabase
    .from("predictive_equipment")
    .select(EQUIPMENT_COLUMNS)
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []).map((row) =>
    mapEquipment(row as EquipmentRow)
  );
}

// ==========================================
// CREATE EQUIPMENT
// ==========================================

export async function createEquipment(
  userId: string,
  equipment: EquipmentInput
): Promise<Equipment> {
  const { data, error } = await supabase
    .from("predictive_equipment")
    .insert(toDatabaseRecord(userId, equipment))
    .select(EQUIPMENT_COLUMNS)
    .single();

  if (error) throw error;

  return mapEquipment(data as EquipmentRow);
}

// ==========================================
// UPDATE EQUIPMENT
// ==========================================

export async function updateEquipment(
  userId: string,
  equipment: Equipment
): Promise<Equipment> {
  const { id, ...input } = equipment;

  const { data, error } = await supabase
    .from("predictive_equipment")
    .update(toDatabaseRecord(userId, input))
    .eq("id", id)
    .eq("user_id", userId)
    .select(EQUIPMENT_COLUMNS)
    .single();

  if (error) throw error;

  return mapEquipment(data as EquipmentRow);
}

// ==========================================
// DELETE EQUIPMENT
// ==========================================

export async function deleteEquipment(
  userId: string,
  equipmentId: string
): Promise<void> {
  const { error } = await supabase
    .from("predictive_equipment")
    .delete()
    .eq("id", equipmentId)
    .eq("user_id", userId);

  if (error) throw error;
}

// ==========================================
// SAVE SENSOR READING
// ==========================================

export async function saveSensorReading(
  userId: string,
  reading: SensorReadingInput
): Promise<void> {
  const { error } = await supabase
    .from("predictive_sensor_readings")
    .insert({
      user_id: userId,
      equipment_id: reading.equipmentId,
      temperature: reading.temperature,
      vibration: reading.vibration,
      usage: reading.usage,
      health: reading.health,
      risk: reading.risk,
    });

  if (error) throw error;
}

// ==========================================
// LOAD SENSOR HISTORY
// ==========================================

export async function loadSensorHistory(
  userId: string,
  equipmentId: string
) {
  const { data, error } = await supabase
    .from("predictive_sensor_readings")
    .select(
      "id, temperature, vibration, usage, health, risk, recorded_at"
    )
    .eq("user_id", userId)
    .eq("equipment_id", equipmentId)
    .order("recorded_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  return data || [];
}

// ==========================================
// CREATE MAINTENANCE TICKET FROM EQUIPMENT
// ==========================================

export async function createEquipmentMaintenanceTicket(
  userId: string,
  equipment: Equipment
) {
  if (equipment.risk !== "High" && equipment.risk !== "Critical") {
    throw new Error("A ticket can only be created for High or Critical risk.");
  }

  if (equipment.maintenanceTicketId) {
    throw new Error("A maintenance ticket already exists for this equipment.");
  }

  const ticket = await createPortalRecord(userId, {
    title: `${equipment.risk} risk · ${equipment.name}`,
    subtitle: `${equipment.location} · ${equipment.equipmentCode}`,
    status: "New",
    category: "Maintenance",
    description: [
      `Equipment ID: ${equipment.equipmentCode}`,
      `Equipment name: ${equipment.name}`,
      `Location: ${equipment.location}`,
      `Risk level: ${equipment.risk}`,
      `Equipment health: ${equipment.health}%`,
      `Temperature: ${equipment.temperature}°C`,
      `Vibration: ${equipment.vibration} mm/s`,
      `Usage: ${equipment.usage}%`,
      `Prediction: ${equipment.prediction}`,
      `Recommended action: ${equipment.recommendation}`,
      "Source: EstateOS Predictive Maintenance",
    ].join("\n"),
  });

  const { error } = await supabase
    .from("predictive_equipment")
    .update({
      maintenance_ticket_id: ticket.id,
      status: "Under Maintenance",
      updated_at: new Date().toISOString(),
    })
    .eq("id", equipment.id)
    .eq("user_id", userId);

  if (error) {
    throw new Error(
      `Ticket ${ticket.id} was created, but equipment linking failed: ${error.message}`
    );
  }

  return ticket;
}

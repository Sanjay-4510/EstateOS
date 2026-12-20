import { supabase } from "./supabase";

export interface PortalRecord {
  id: string;
  title: string;
  subtitle: string;
  status: string;
  category: string;
  date: string;
  amount?: string;
  description: string;
}

type PortalRecordInput = {
  title: string;
  subtitle: string;
  status: string;
  category: string;
  amount?: string;
  description: string;
};

type PortalRecordRow = {
  id: string;
  title: string;
  subtitle: string | null;
  status: string;
  category: string;
  record_date: string | null;
  amount: string | null;
  description: string | null;
};

function formatRecordDate(value: string | null): string {
  if (!value) return "";
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function mapRecord(row: PortalRecordRow): PortalRecord {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle || "",
    status: row.status,
    category: row.category,
    date: formatRecordDate(row.record_date),
    amount: row.amount || undefined,
    description: row.description || "",
  };
}

export async function loadPortalRecords(userId: string): Promise<PortalRecord[]> {
  const { data, error } = await supabase
    .from("portal_records")
    .select("id, title, subtitle, status, category, record_date, amount, description")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map((row) => mapRecord(row as PortalRecordRow));
}

export async function createPortalRecord(userId: string, record: PortalRecordInput): Promise<PortalRecord> {
  const { data, error } = await supabase
    .from("portal_records")
    .insert({
      user_id: userId,
      title: record.title,
      subtitle: record.subtitle,
      status: record.status,
      category: record.category,
      amount: record.amount || null,
      description: record.description,
    })
    .select("id, title, subtitle, status, category, record_date, amount, description")
    .single();
  if (error) throw error;
  return mapRecord(data as PortalRecordRow);
}

export async function updatePortalRecord(userId: string, record: PortalRecord): Promise<PortalRecord> {
  const { data, error } = await supabase
    .from("portal_records")
    .update({
      title: record.title,
      subtitle: record.subtitle,
      status: record.status,
      category: record.category,
      amount: record.amount || null,
      description: record.description,
      updated_at: new Date().toISOString(),
    })
    .eq("id", record.id)
    .eq("user_id", userId)
    .select("id, title, subtitle, status, category, record_date, amount, description")
    .single();
  if (error) throw error;
  return mapRecord(data as PortalRecordRow);
}

export async function deletePortalRecord(userId: string, recordId: string): Promise<void> {
  const { error } = await supabase
    .from("portal_records")
    .delete()
    .eq("id", recordId)
    .eq("user_id", userId);
  if (error) throw error;
}

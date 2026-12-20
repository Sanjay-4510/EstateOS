
import { supabase } from "./supabase";

export type RentalPayment = {
  id: string;
  agreement_id: string;
  owner_id: string;
  tenant_email: string;
  tenant_name: string;
  property_name: string;
  unit_number: string;
  amount: number;
  payment_type: "Monthly rent" | "Security deposit";
  billing_period: string;
  due_date: string;
  status: "Pending" | "Paid" | "Overdue";
  reference: string | null;
  paid_at: string | null;
  created_at: string;
};

export type RentalPaymentInput = {
  agreement_id: string;
  tenant_email: string;
  tenant_name: string;
  property_name: string;
  unit_number: string;
  amount: number;
  payment_type: "Monthly rent" | "Security deposit";
  billing_period: string;
  due_date: string;
};

export async function loadRentalPayments() {
  const { data, error } = await supabase
    .from("rental_payments")
    .select("*")
    .order("due_date", { ascending: false });

  if (error) throw error;
  return data as RentalPayment[];
}

export async function createRentalPayment(
  payment: RentalPaymentInput
) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please log in first.");

  const { data, error } = await supabase
    .from("rental_payments")
    .insert({
      ...payment,
      owner_id: user.id,
      status: "Pending",
    })
    .select()
    .single();

  if (error) throw error;
  return data as RentalPayment;
}

export async function updateRentalPaymentStatus(
  id: string,
  status: "Pending" | "Paid" | "Overdue",
  reference?: string
) {
  const { data, error } = await supabase
    .from("rental_payments")
    .update({
      status,
      reference: reference || null,
      paid_at: status === "Paid" ? new Date().toISOString() : null,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as RentalPayment;
}

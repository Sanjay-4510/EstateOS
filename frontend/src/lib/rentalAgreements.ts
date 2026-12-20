
import { supabase } from "./supabase";

export type RentalAgreement = {
  id: string;
  owner_id: string;
  tenant_email: string;
  tenant_name: string;
  property_name: string;
  unit_number: string;
  monthly_rent: number;
  security_deposit: number;
  lease_start: string;
  lease_end: string;
  rent_due_day: number;
  status: "Active" | "Expiring Soon" | "Expired" | "Terminated";
  created_at: string;
};

export type RentalAgreementInput = Omit<
  RentalAgreement,
  "id" | "owner_id" | "created_at"
>;

export async function loadRentalAgreements() {
  const { data, error } = await supabase
    .from("rental_agreements")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data as RentalAgreement[];
}

export async function createRentalAgreement(
  agreement: RentalAgreementInput
) {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) throw authError;
  if (!user) throw new Error("Please log in first.");

  const { data, error } = await supabase
    .from("rental_agreements")
    .insert({
      ...agreement,
      owner_id: user.id,
    })
    .select()
    .single();

  if (error) throw error;
  return data as RentalAgreement;
}

export async function updateRentalAgreement(
  id: string,
  updates: Partial<RentalAgreementInput>
) {
  const { data, error } = await supabase
    .from("rental_agreements")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as RentalAgreement;
}

export async function deleteRentalAgreement(id: string) {
  const { error } = await supabase
    .from("rental_agreements")
    .delete()
    .eq("id", id);

  if (error) throw error;
}


import { supabase } from "./supabase";

const BUCKET = "property-passport-documents";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

export interface PropertyPassport {
  id: string;
  building_id: string;
  created_by: string;
  passport_number: string;
  year_built: number | null;
  property_type: string | null;
  total_floors: number | null;
  total_units: number | null;
  land_area: string | null;
  built_up_area: string | null;
  registration_number: string | null;
  approval_number: string | null;
  ownership_status: string;
  verification_status: string;
  description: string | null;
  amenities: string[];
  document_completeness: number;
  created_at: string;
  updated_at: string;
}

export interface PassportDocument {
  id: string;
  passport_id: string;
  uploaded_by: string;
  document_name: string;
  document_type: string;
  storage_path: string;
  verification_status: string;
  notes: string | null;
  created_at: string;
}

export interface CreatePassportInput {
  building_id: string;
  year_built?: number | null;
  property_type?: string;
  total_floors?: number | null;
  land_area?: string;
  built_up_area?: string;
  registration_number?: string;
  approval_number?: string;
  ownership_status?: string;
  description?: string;
  amenities?: string[];
}

// Get authenticated user
async function getUser() {
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;

  if (!data.user) {
    throw new Error("Please sign in to continue.");
  }

  return data.user;
}

// Create passport for an existing building
export async function createPropertyPassport(
  input: CreatePassportInput
): Promise<PropertyPassport> {
  const user = await getUser();

  // Verify building ownership
  const { data: building, error: buildingError } = await supabase
    .from("community_buildings")
    .select("id, name, building_type, total_units, created_by")
    .eq("id", input.building_id)
    .eq("created_by", user.id)
    .single();

  if (buildingError) throw buildingError;

  if (!building) {
    throw new Error("Building not found or you do not own it.");
  }

  // Prevent duplicate passports
  const { data: existing, error: existingError } = await supabase
    .from("property_passports")
    .select("id")
    .eq("building_id", input.building_id)
    .maybeSingle();

  if (existingError) throw existingError;

  if (existing) {
    throw new Error("A passport already exists for this building.");
  }

  const { data, error } = await supabase
    .from("property_passports")
    .insert({
      building_id: building.id,
      created_by: user.id,
      property_type: input.property_type || building.building_type,
      total_units: building.total_units,
      year_built: input.year_built ?? null,
      total_floors: input.total_floors ?? null,
      land_area: input.land_area || null,
      built_up_area: input.built_up_area || null,
      registration_number: input.registration_number || null,
      approval_number: input.approval_number || null,
      ownership_status: input.ownership_status || "Not Provided",
      description: input.description || null,
      amenities: input.amenities || [],
    })
    .select("*")
    .single();

  if (error) throw error;

  return data as PropertyPassport;
}

// Load all passports belonging to current user
export async function loadPropertyPassports(): Promise<PropertyPassport[]> {
  const user = await getUser();

  const { data, error } = await supabase
    .from("property_passports")
    .select("*")
    .eq("created_by", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []) as PropertyPassport[];
}

// Load passport by building ID
export async function getPassportByBuilding(
  buildingId: string
): Promise<PropertyPassport | null> {
  const user = await getUser();

  const { data, error } = await supabase
    .from("property_passports")
    .select("*")
    .eq("building_id", buildingId)
    .eq("created_by", user.id)
    .maybeSingle();

  if (error) throw error;

  return data as PropertyPassport | null;
}

// Update passport information
export async function updatePropertyPassport(
  passportId: string,
  updates: Partial<CreatePassportInput>
): Promise<PropertyPassport> {
  const user = await getUser();

  const { data, error } = await supabase
    .from("property_passports")
    .update({
      year_built: updates.year_built,
      property_type: updates.property_type,
      total_floors: updates.total_floors,
      land_area: updates.land_area,
      built_up_area: updates.built_up_area,
      registration_number: updates.registration_number,
      approval_number: updates.approval_number,
      ownership_status: updates.ownership_status,
      description: updates.description,
      amenities: updates.amenities,
    })
    .eq("id", passportId)
    .eq("created_by", user.id)
    .select("*")
    .single();

  if (error) throw error;

  return data as PropertyPassport;
}

// Load documents belonging to a passport
export async function loadPassportDocuments(
  passportId: string
): Promise<PassportDocument[]> {
  const { data, error } = await supabase
    .from("property_passport_documents")
    .select("*")
    .eq("passport_id", passportId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return (data || []) as PassportDocument[];
}

// Upload a document
export async function uploadPassportDocument(
  passportId: string,
  file: File,
  documentType: string
): Promise<PassportDocument> {
  const user = await getUser();

  if (file.size > MAX_FILE_SIZE) {
    throw new Error("File size must not exceed 10 MB.");
  }

  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error("Only PDF, JPEG, PNG and WebP files are allowed.");
  }

  // Confirm passport ownership
  const { error: passportError } = await supabase
    .from("property_passports")
    .select("id")
    .eq("id", passportId)
    .eq("created_by", user.id)
    .single();

  if (passportError) throw passportError;

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath =
    `${user.id}/${passportId}/${crypto.randomUUID()}-${safeName}`;

  // Upload private file
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) throw uploadError;

  // Save document metadata
  const { data, error } = await supabase
    .from("property_passport_documents")
    .insert({
      passport_id: passportId,
      uploaded_by: user.id,
      document_name: file.name,
      document_type: documentType,
      storage_path: storagePath,
      verification_status: "Pending",
    })
    .select("*")
    .single();

  if (error) {
    // Remove uploaded file if metadata insertion fails
    await supabase.storage.from(BUCKET).remove([storagePath]);
    throw error;
  }

  await refreshDocumentCompleteness(passportId);

  return data as PassportDocument;
}

// Generate temporary private document URL
export async function getPassportDocumentUrl(
  documentId: string
): Promise<string> {
  const { data: document, error } = await supabase
    .from("property_passport_documents")
    .select("storage_path")
    .eq("id", documentId)
    .single();

  if (error) throw error;

  const { data, error: urlError } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(document.storage_path, 300);

  if (urlError) throw urlError;

  return data.signedUrl;
}

// Update document verification status
export async function updateDocumentVerification(
  documentId: string,
  status: "Pending" | "Verified" | "Rejected",
  notes?: string
): Promise<void> {
  const { data: document, error: lookupError } = await supabase
    .from("property_passport_documents")
    .select("passport_id")
    .eq("id", documentId)
    .single();

  if (lookupError) throw lookupError;

  const { error } = await supabase
    .from("property_passport_documents")
    .update({
      verification_status: status,
      notes: notes || null,
    })
    .eq("id", documentId);

  if (error) throw error;

  await refreshDocumentCompleteness(document.passport_id);
}

// Delete a passport document
export async function deletePassportDocument(
  documentId: string
): Promise<void> {
  const { data: document, error: lookupError } = await supabase
    .from("property_passport_documents")
    .select("passport_id, storage_path")
    .eq("id", documentId)
    .single();

  if (lookupError) throw lookupError;

  const { error: storageError } = await supabase.storage
    .from(BUCKET)
    .remove([document.storage_path]);

  if (storageError) throw storageError;

  const { error } = await supabase
    .from("property_passport_documents")
    .delete()
    .eq("id", documentId);

  if (error) throw error;

  await refreshDocumentCompleteness(document.passport_id);
}

// Calculate percentage of verified documents
async function refreshDocumentCompleteness(
  passportId: string
): Promise<void> {
  const { data, error } = await supabase
    .from("property_passport_documents")
    .select("verification_status")
    .eq("passport_id", passportId);

  if (error) throw error;

  const documents = data || [];

  const completeness =
    documents.length === 0
      ? 0
      : Math.round(
          (documents.filter(
            item => item.verification_status === "Verified"
          ).length /
            documents.length) *
            100
        );

  const { error: updateError } = await supabase
    .from("property_passports")
    .update({ document_completeness: completeness })
    .eq("id", passportId);

  if (updateError) throw updateError;
}

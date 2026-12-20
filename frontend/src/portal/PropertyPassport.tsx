
import { useEffect, useState } from "react";
import {
  ShieldCheck,
  Building2,
  FileText,
  Upload,
  Plus,
  ArrowUpRight,
  Trash2,
  Download,
  RefreshCw,
  CheckCircle2,
  Clock3,
  AlertCircle,
  Fingerprint,
} from "lucide-react";

import { supabase } from "../lib/supabase";

import {
  createPropertyPassport,
  loadPropertyPassports,
  loadPassportDocuments,
  uploadPassportDocument,
  getPassportDocumentUrl,
  deletePassportDocument,
  type PropertyPassport as Passport,
  type PassportDocument,
} from "../lib/propertyPassport";

import "./property-passport.css";

interface Building {
  id: string;
  name: string;
  city: string;
  building_type: string;
  total_units: number;
}

export default function PropertyPassport() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [passports, setPassports] = useState<Passport[]>([]);
  const [documents, setDocuments] = useState<PassportDocument[]>([]);

  const [selected, setSelected] = useState<Passport | null>(null);
  const [selectedBuilding, setSelectedBuilding] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showCreate, setShowCreate] = useState(false);

  const [yearBuilt, setYearBuilt] = useState("");
  const [totalFloors, setTotalFloors] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [approvalNumber, setApprovalNumber] = useState("");
  const [description, setDescription] = useState("");

  const [documentType, setDocumentType] = useState("Ownership Deed");

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;
      if (!authData.user) throw new Error("Please sign in first.");

      const { data: buildingData, error: buildingError } =
        await supabase
          .from("community_buildings")
          .select("id, name, city, building_type, total_units")
          .order("created_at", { ascending: false });

      if (buildingError) throw buildingError;

      const passportData = await loadPropertyPassports();

      setBuildings((buildingData || []) as Building[]);
      setPassports(passportData);

      if (selected) {
        const updated = passportData.find(p => p.id === selected.id);

        if (updated) {
          setSelected(updated);
        } else {
          setSelected(null);
        }
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load passport data."
      );
    } finally {
      setLoading(false);
    }
  }

  async function selectPassport(passport: Passport) {
    setSelected(passport);
    setError("");
    setMessage("");

    try {
      const result = await loadPassportDocuments(passport.id);
      setDocuments(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load documents."
      );
      setDocuments([]);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleCreatePassport(e: React.FormEvent) {
    e.preventDefault();

    if (!selectedBuilding) {
      setError("Select a building first.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const passport = await createPropertyPassport({
        building_id: selectedBuilding,
        year_built: yearBuilt ? Number(yearBuilt) : null,
        total_floors: totalFloors ? Number(totalFloors) : null,
        registration_number: registrationNumber,
        approval_number: approvalNumber,
        description,
      });

      setShowCreate(false);
      setYearBuilt("");
      setTotalFloors("");
      setRegistrationNumber("");
      setApprovalNumber("");
      setDescription("");

      await loadData();
      await selectPassport(passport);

      setMessage("Digital Property Passport created successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create passport."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file || !selected) return;

    setUploading(true);
    setError("");
    setMessage("");

    try {
      await uploadPassportDocument(selected.id, file, documentType);

      const updatedDocuments = await loadPassportDocuments(selected.id);
      setDocuments(updatedDocuments);

      await loadData();

      setMessage("Document uploaded successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Document upload failed."
      );
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleOpenDocument(document: PassportDocument) {
    try {
      const url = await getPassportDocumentUrl(document.id);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to open document."
      );
    }
  }

  async function handleDeleteDocument(document: PassportDocument) {
    const confirmed = window.confirm(
      `Delete ${document.document_name}? This cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await deletePassportDocument(document.id);

      if (selected) {
        setDocuments(await loadPassportDocuments(selected.id));
      }

      await loadData();
      setMessage("Document deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete document."
      );
    }
  }

  function getBuildingName(buildingId: string) {
    return buildings.find(b => b.id === buildingId)?.name || "Property";
  }

  if (loading) {
    return (
      <div className="passport-loading">
        <RefreshCw className="passport-spin" size={24} />
        <p>Loading your property passports...</p>
      </div>
    );
  }

  return (
    <main className="passport-page">
      <header className="passport-header">
        <div>
          <span className="passport-eyebrow">
            ESTATEOS / PROPERTY INTELLIGENCE
          </span>
          <h1>Digital Property Passport</h1>
          <p>
            A centralized digital identity for property records,
            ownership documents and building history.
          </p>
        </div>

        <button
          className="passport-primary-button"
          onClick={() => setShowCreate(true)}
          disabled={buildings.length === 0}
        >
          <Plus size={17} />
          Create Passport
        </button>
      </header>

      {error && (
        <div className="passport-alert passport-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {message && (
        <div className="passport-alert passport-success">
          <CheckCircle2 size={18} />
          {message}
        </div>
      )}

      <section className="passport-stats">
        <div className="passport-stat">
          <span>Registered buildings</span>
          <strong>{buildings.length}</strong>
          <Building2 size={20} />
        </div>

        <div className="passport-stat">
          <span>Digital passports</span>
          <strong>{passports.length}</strong>
          <Fingerprint size={20} />
        </div>

        <div className="passport-stat">
          <span>Uploaded documents</span>
          <strong>
            {selected ? documents.length : "—"}
          </strong>
          <FileText size={20} />
        </div>

        <div className="passport-stat">
          <span>Verified documents</span>
          <strong>
            {selected
              ? documents.filter(d => d.verification_status === "Verified").length
              : "—"}
          </strong>
          <ShieldCheck size={20} />
        </div>
      </section>

      <section className="passport-main-grid">
        <aside className="passport-sidebar">
          <div className="passport-section-heading">
            <div>
              <span className="passport-eyebrow">YOUR PORTFOLIO</span>
              <h2>Properties</h2>
            </div>

            <button
              className="passport-icon-button"
              onClick={() => void loadData()}
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          {buildings.length === 0 ? (
            <div className="passport-empty">
              <Building2 size={30} />
              <h3>No buildings yet</h3>
              <p>Register a building before creating its passport.</p>
            </div>
          ) : passports.length === 0 ? (
            <div className="passport-empty">
              <Fingerprint size={30} />
              <h3>No passports yet</h3>
              <p>Create a digital passport for one of your buildings.</p>
            </div>
          ) : (
            <div className="passport-property-list">
              {passports.map(passport => (
                <button
                  key={passport.id}
                  className={`passport-property-item ${
                    selected?.id === passport.id ? "active" : ""
                  }`}
                  onClick={() => void selectPassport(passport)}
                >
                  <span className="passport-property-icon">
                    <Building2 size={21} />
                  </span>

                  <span className="passport-property-info">
                    <strong>
                      {getBuildingName(passport.building_id)}
                    </strong>
                    <small>{passport.passport_number}</small>
                    <small>{passport.verification_status}</small>
                  </span>

                  <ArrowUpRight size={17} />
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="passport-content">
          {!selected ? (
            <div className="passport-welcome">
              <div className="passport-welcome-icon">
                <Fingerprint size={42} />
              </div>

              <span className="passport-eyebrow">
                PROPERTY DIGITAL IDENTITY
              </span>

              <h2>Your property's digital record starts here.</h2>

              <p>
                Select an existing passport or create one for a
                registered building. Manage documents, property
                details and verification records in one place.
              </p>

              <button
                className="passport-primary-button"
                onClick={() => setShowCreate(true)}
                disabled={buildings.length === 0}
              >
                <Plus size={17} />
                Create your first passport
              </button>
            </div>
          ) : (
            <>
              <div className="passport-detail-header">
                <div>
                  <span className="passport-eyebrow">
                    DIGITAL PROPERTY IDENTITY
                  </span>

                  <h2>{getBuildingName(selected.building_id)}</h2>

                  <p>
                    {selected.property_type || "Property"} ·{" "}
                    {selected.total_units || 0} units
                  </p>
                </div>

                <span className="passport-status">
                  <ShieldCheck size={16} />
                  {selected.verification_status}
                </span>
              </div>

              <div className="passport-id-card">
                <div>
                  <span>PASSPORT NUMBER</span>
                  <strong>{selected.passport_number}</strong>
                </div>

                <Fingerprint size={38} />
              </div>

              <div className="passport-detail-grid">
                <div>
                  <span>Year built</span>
                  <strong>{selected.year_built || "Not provided"}</strong>
                </div>

                <div>
                  <span>Total floors</span>
                  <strong>{selected.total_floors ?? "Not provided"}</strong>
                </div>

                <div>
                  <span>Total units</span>
                  <strong>{selected.total_units ?? "Not provided"}</strong>
                </div>

                <div>
                  <span>Ownership status</span>
                  <strong>{selected.ownership_status}</strong>
                </div>

                <div>
                  <span>Registration number</span>
                  <strong>{selected.registration_number || "Not provided"}</strong>
                </div>

                <div>
                  <span>Approval number</span>
                  <strong>{selected.approval_number || "Not provided"}</strong>
                </div>
              </div>

              <div className="passport-document-section">
                <div className="passport-section-heading">
                  <div>
                    <span className="passport-eyebrow">DOCUMENT VAULT</span>
                    <h2>Property documents</h2>
                  </div>

                  <span className="passport-document-count">
                    {documents.length} files
                  </span>
                </div>

                <div className="passport-upload-panel">
                  <div className="passport-upload-description">
                    <Upload size={23} />
                    <div>
                      <strong>Upload property document</strong>
                      <p>PDF, JPG, PNG or WebP · Maximum 10 MB</p>
                    </div>
                  </div>

                  <div className="passport-upload-controls">
                    <select
                      value={documentType}
                      onChange={e => setDocumentType(e.target.value)}
                    >
                      <option>Ownership Deed</option>
                      <option>Building Approval</option>
                      <option>Floor Plan</option>
                      <option>Property Tax Receipt</option>
                      <option>Occupancy Certificate</option>
                      <option>Other</option>
                    </select>

                    <label className="passport-upload-button">
                      <Upload size={16} />
                      {uploading ? "Uploading..." : "Choose file"}
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        onChange={handleUpload}
                        disabled={uploading}
                      />
                    </label>
                  </div>
                </div>

                <div className="passport-document-list">
                  {documents.length === 0 ? (
                    <div className="passport-empty passport-empty-small">
                      <FileText size={27} />
                      <h3>No documents uploaded</h3>
                      <p>Upload your first property document above.</p>
                    </div>
                  ) : (
                    documents.map(document => (
                      <div
                        className="passport-document-row"
                        key={document.id}
                      >
                        <div className="passport-document-icon">
                          <FileText size={20} />
                        </div>

                        <div className="passport-document-info">
                          <strong>{document.document_name}</strong>
                          <span>
                            {document.document_type} ·{" "}
                            {new Date(document.created_at).toLocaleDateString()}
                          </span>
                        </div>

                        <span
                          className={`passport-document-status ${
                            document.verification_status.toLowerCase()
                          }`}
                        >
                          {document.verification_status === "Verified" ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <Clock3 size={13} />
                          )}
                          {document.verification_status}
                        </span>

                        <button
                          className="passport-icon-button"
                          onClick={() => void handleOpenDocument(document)}
                          title="Open document"
                        >
                          <Download size={17} />
                        </button>

                        <button
                          className="passport-icon-button passport-delete"
                          onClick={() => void handleDeleteDocument(document)}
                          title="Delete document"
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </section>

      {showCreate && (
        <div className="passport-modal-backdrop">
          <form
            className="passport-modal"
            onSubmit={handleCreatePassport}
          >
            <div className="passport-modal-heading">
              <div>
                <span className="passport-eyebrow">NEW PROPERTY RECORD</span>
                <h2>Create Digital Passport</h2>
              </div>

              <button
                type="button"
                className="passport-icon-button"
                onClick={() => setShowCreate(false)}
              >
                ✕
              </button>
            </div>

            <label>
              Select registered building *
              <select
                required
                value={selectedBuilding}
                onChange={e => setSelectedBuilding(e.target.value)}
              >
                <option value="">Choose a building</option>

                {buildings
                  .filter(
                    building =>
                      !passports.some(
                        passport => passport.building_id === building.id
                      )
                  )
                  .map(building => (
                    <option key={building.id} value={building.id}>
                      {building.name} — {building.city}
                    </option>
                  ))}
              </select>
            </label>

            <div className="passport-form-grid">
              <label>
                Year built
                <input
                  type="number"
                  min="1800"
                  max={new Date().getFullYear()}
                  value={yearBuilt}
                  onChange={e => setYearBuilt(e.target.value)}
                  placeholder="e.g. 2022"
                />
              </label>

              <label>
                Total floors
                <input
                  type="number"
                  min="1"
                  value={totalFloors}
                  onChange={e => setTotalFloors(e.target.value)}
                  placeholder="e.g. 8"
                />
              </label>
            </div>

            <label>
              Registration number
              <input
                value={registrationNumber}
                onChange={e => setRegistrationNumber(e.target.value)}
                placeholder="Enter registration number"
              />
            </label>

            <label>
              Building approval number
              <input
                value={approvalNumber}
                onChange={e => setApprovalNumber(e.target.value)}
                placeholder="Enter approval number"
              />
            </label>

            <label>
              Property description
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Describe the property..."
                rows={3}
              />
            </label>

            <div className="passport-modal-actions">
              <button
                type="button"
                className="passport-secondary-button"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="passport-primary-button"
                disabled={saving || !selectedBuilding}
              >
                {saving ? "Creating..." : "Create Passport"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}

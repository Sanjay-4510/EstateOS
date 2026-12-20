
import { useEffect, useState, type FormEvent } from "react";
import { Building2, MapPin, Plus, RefreshCw, Home } from "lucide-react";
import { supabase } from "../lib/supabase";
import "./BuildingRegistration.css";

type Building = {
  id: string;
  name: string;
  building_type: string;
  address: string;
  city: string;
  state: string;
  pincode: string | null;
  total_units: number;
  description: string | null;
  created_at: string;
};

type Props = {
  role: string;
};

const emptyForm = {
  name: "",
  building_type: "Apartment",
  address: "",
  city: "",
  state: "",
  pincode: "",
  total_units: "0",
  description: "",
};

export default function BuildingRegistration({ role }: Props) {
  const canManage = role === "owner" || role === "manager";

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadBuildings = async () => {
    setLoading(true);
    setError("");

    const { data, error: fetchError } = await supabase
      .from("community_buildings")
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
      setBuildings([]);
    } else {
      setBuildings((data || []) as Building[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    void loadBuildings();
  }, []);

  const updateField = (field: keyof typeof emptyForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const registerBuilding = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!canManage || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const { error: insertError } = await supabase
        .from("community_buildings")
        .insert({
          name: form.name.trim(),
          building_type: form.building_type,
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          pincode: form.pincode.trim() || null,
          total_units: Number(form.total_units),
          description: form.description.trim() || null,
          created_by: authData.user.id,
        });

      if (insertError) throw insertError;

      setForm(emptyForm);
      setShowForm(false);
      setMessage("Building registered successfully.");
      await loadBuildings();
    } catch (err: unknown) {
      console.error("Building registration failed:", err);

      const details =
        typeof err === "object" && err !== null
          ? err as { message?: unknown; details?: unknown; hint?: unknown }
          : {};
      const errorMessage = [details.message, details.details, details.hint]
        .find((value): value is string => typeof value === "string" && value.length > 0);

      setError(
        errorMessage || "Unknown Supabase error. Check the browser console."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="br-page">
      <header className="br-header">
        <div>
          <span className="br-eyebrow">COMMUNITY MANAGEMENT</span>
          <h1>Buildings</h1>
          <p>Manage residential properties and community information.</p>
        </div>

        {canManage && (
          <button
            className="br-primary-button"
            onClick={() => {
              setShowForm((value) => !value);
              setMessage("");
              setError("");
            }}
          >
            <Plus size={18} />
            {showForm ? "Close form" : "Register building"}
          </button>
        )}
      </header>

      <section className="br-summary">
        <div className="br-summary-icon">
          <Building2 size={23} />
        </div>
        <div>
          <span>Registered buildings</span>
          <strong>{buildings.length}</strong>
        </div>
        <div className="br-summary-note">
          <Home size={16} />
          <span>Community portfolio</span>
        </div>
      </section>

      {message && <div className="br-message">{message}</div>}
      {error && <div className="br-error">{error}</div>}

      {showForm && canManage && (
        <section className="br-form-panel">
          <div className="br-section-heading">
            <div>
              <span className="br-eyebrow">NEW PROPERTY</span>
              <h2>Register a building</h2>
            </div>
            <Building2 size={25} />
          </div>

          <form onSubmit={registerBuilding} className="br-form">
            <label>
              Building name *
              <input
                required
                maxLength={120}
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                placeholder="e.g. Greenview Residency"
              />
            </label>

            <label>
              Building type *
              <select
                value={form.building_type}
                onChange={(e) => updateField("building_type", e.target.value)}
              >
                <option>Apartment</option>
                <option>Villa Community</option>
                <option>Gated Community</option>
                <option>Independent Houses</option>
                <option>Commercial</option>
              </select>
            </label>

            <label className="br-full">
              Full address *
              <input
                required
                value={form.address}
                onChange={(e) => updateField("address", e.target.value)}
                placeholder="Street, area and landmark"
              />
            </label>

            <label>
              City *
              <input
                required
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="City"
              />
            </label>

            <label>
              State *
              <input
                required
                value={form.state}
                onChange={(e) => updateField("state", e.target.value)}
                placeholder="State"
              />
            </label>

            <label>
              PIN code
              <input
                maxLength={10}
                value={form.pincode}
                onChange={(e) => updateField("pincode", e.target.value)}
                placeholder="PIN code"
              />
            </label>

            <label>
              Total residential units *
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.total_units}
                onChange={(e) => updateField("total_units", e.target.value)}
              />
            </label>

            <label className="br-full">
              Description
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => updateField("description", e.target.value)}
                placeholder="Brief information about this community"
              />
            </label>

            <div className="br-form-actions br-full">
              <button
                type="button"
                className="br-secondary-button"
                onClick={() => setShowForm(false)}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="br-primary-button"
                disabled={saving}
              >
                {saving ? "Registering..." : "Register building"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="br-list-section">
        <div className="br-list-heading">
          <div>
            <h2>Your buildings</h2>
            <p>Registered residential properties</p>
          </div>
          <button
            className="br-refresh-button"
            onClick={() => void loadBuildings()}
            disabled={loading}
            aria-label="Refresh buildings"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        {loading ? (
          <div className="br-empty">Loading buildings...</div>
        ) : buildings.length === 0 ? (
          <div className="br-empty">
            <Building2 size={32} />
            <h3>No buildings registered yet</h3>
            <p>
              {canManage
                ? "Register your first residential building to get started."
                : "Registered community buildings will appear here."}
            </p>
          </div>
        ) : (
          <div className="br-grid">
            {buildings.map((building) => (
              <article className="br-building-card" key={building.id}>
                <div className="br-card-top">
                  <div className="br-card-icon">
                    <Building2 size={22} />
                  </div>
                  <span className="br-type">{building.building_type}</span>
                </div>

                <h3>{building.name}</h3>

                <div className="br-location">
                  <MapPin size={15} />
                  <span>
                    {building.address}, {building.city}, {building.state}
                    {building.pincode ? ` - ${building.pincode}` : ""}
                  </span>
                </div>

                <div className="br-card-footer">
                  <div>
                    <strong>{building.total_units}</strong>
                    <span>Residential units</span>
                  </div>
                  <span className="br-registered">Registered</span>
                </div>

                {building.description && (
                  <p className="br-description">{building.description}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

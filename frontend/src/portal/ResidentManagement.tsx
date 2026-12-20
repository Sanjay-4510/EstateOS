
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Users,
  UserPlus,
  Search,
  Building2,
  MapPin,
  RefreshCw,
  X,
  Mail,
  Phone,
  Home,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./ResidentManagement.css";

type Building = {
  id: string;
  name: string;
  city: string;
  total_units: number;
};

type Resident = {
  id: string;
  building_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  unit_number: string;
  resident_type: "Owner" | "Tenant";
  occupancy_status: "Active" | "Inactive";
  move_in_date: string | null;
  created_at: string;
};

type Props = {
  role: string;
};

const initialForm = {
  building_id: "",
  full_name: "",
  email: "",
  phone: "",
  unit_number: "",
  resident_type: "Tenant",
  move_in_date: "",
};

export default function ResidentManagement({ role }: Props) {
  const canManage = role === "owner" || role === "manager";

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [form, setForm] = useState(initialForm);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    const [buildingResult, residentResult] = await Promise.all([
      supabase
        .from("community_buildings")
        .select("id,name,city,total_units")
        .order("name"),
      supabase
        .from("community_residents")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (buildingResult.error) {
      setError(buildingResult.error.message);
      setBuildings([]);
    } else {
      setBuildings((buildingResult.data || []) as Building[]);
    }

    if (residentResult.error) {
      setError(residentResult.error.message);
      setResidents([]);
    } else {
      setResidents((residentResult.data || []) as Resident[]);
    }

    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const buildingName = (id: string) =>
    buildings.find((building) => building.id === id)?.name || "Unknown building";

  const activeResidents = residents.filter(
    (resident) => resident.occupancy_status === "Active"
  );

  const occupiedUnits = new Set(
    activeResidents.map(
      (resident) => `${resident.building_id}:${resident.unit_number.trim().toLowerCase()}`
    )
  ).size;

  const totalUnits = buildings.reduce(
    (sum, building) => sum + Number(building.total_units || 0),
    0
  );

  const filteredResidents = useMemo(() => {
    const term = search.trim().toLowerCase();

    return residents.filter((resident) => {
      const matchesSearch =
        !term ||
        resident.full_name.toLowerCase().includes(term) ||
        resident.email.toLowerCase().includes(term) ||
        resident.unit_number.toLowerCase().includes(term) ||
        buildingName(resident.building_id).toLowerCase().includes(term);

      const matchesFilter =
        filter === "All" ||
        resident.resident_type === filter ||
        resident.occupancy_status === filter;

      return matchesSearch && matchesFilter;
    });
  }, [residents, search, filter, buildings]);

  const updateField = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const registerResident = async (event: FormEvent<HTMLFormElement>) => {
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

      const duplicate = residents.some(
        (resident) =>
          resident.building_id === form.building_id &&
          resident.unit_number.trim().toLowerCase() ===
            form.unit_number.trim().toLowerCase() &&
          resident.occupancy_status === "Active"
      );

      if (duplicate) {
        throw new Error(
          "This unit already has an active resident. Check the unit number."
        );
      }

      const { error: insertError } = await supabase
        .from("community_residents")
        .insert({
          building_id: form.building_id,
          full_name: form.full_name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim() || null,
          unit_number: form.unit_number.trim(),
          resident_type: form.resident_type,
          move_in_date: form.move_in_date || null,
          occupancy_status: "Active",
          created_by: authData.user.id,
        });

      if (insertError) throw insertError;

      setForm(initialForm);
      setShowForm(false);
      setMessage("Resident registered successfully.");
      await loadData();
    } catch (err) {
      console.error("Resident registration failed:", err);
      setError(
        err instanceof Error ? err.message : "Unable to register resident."
      );
    } finally {
      setSaving(false);
    }
  };

  const changeOccupancy = async (resident: Resident) => {
    if (!canManage) return;

    const nextStatus =
      resident.occupancy_status === "Active" ? "Inactive" : "Active";

    const { error: updateError } = await supabase
      .from("community_residents")
      .update({
        occupancy_status: nextStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("id", resident.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage(`${resident.full_name} marked ${nextStatus.toLowerCase()}.`);
    await loadData();
  };

  return (
    <main className="rm-page">
      <header className="rm-header">
        <div>
          <span className="rm-eyebrow">COMMUNITY MANAGEMENT</span>
          <h1>Residents</h1>
          <p>Know your community. Manage every home and resident.</p>
        </div>

        {canManage && (
          <button
            className="rm-primary"
            onClick={() => {
              setShowForm((value) => !value);
              setError("");
              setMessage("");
            }}
          >
            <UserPlus size={17} />
            {showForm ? "Close form" : "Add resident"}
          </button>
        )}
      </header>

      <section className="rm-stats">
        <article className="rm-stat-card">
          <span className="rm-stat-icon"><Users size={21} /></span>
          <div>
            <p>Total residents</p>
            <strong>{residents.length}</strong>
            <small>Registered community members</small>
          </div>
        </article>

        <article className="rm-stat-card">
          <span className="rm-stat-icon"><Home size={21} /></span>
          <div>
            <p>Active residents</p>
            <strong>{activeResidents.length}</strong>
            <small>Currently active records</small>
          </div>
        </article>

        <article className="rm-stat-card">
          <span className="rm-stat-icon"><Building2 size={21} /></span>
          <div>
            <p>Occupied units</p>
            <strong>{occupiedUnits}</strong>
            <small>Units with active residents</small>
          </div>
        </article>

        <article className="rm-stat-card">
          <span className="rm-stat-icon"><MapPin size={21} /></span>
          <div>
            <p>Occupancy rate</p>
            <strong>
              {totalUnits > 0
                ? `${Math.min(100, Math.round((occupiedUnits / totalUnits) * 100))}%`
                : "—"}
            </strong>
            <small>{totalUnits} total registered units</small>
          </div>
        </article>
      </section>

      {message && <div className="rm-message">{message}</div>}
      {error && <div className="rm-error">{error}</div>}

      {showForm && canManage && (
        <section className="rm-form-panel">
          <div className="rm-form-heading">
            <div>
              <span className="rm-eyebrow">NEW COMMUNITY MEMBER</span>
              <h2>Register a resident</h2>
            </div>
            <button
              className="rm-close"
              onClick={() => setShowForm(false)}
              type="button"
              aria-label="Close form"
            >
              <X size={19} />
            </button>
          </div>

          {buildings.length === 0 ? (
            <p className="rm-error">
              Register a building before adding residents.
            </p>
          ) : (
            <form className="rm-form" onSubmit={registerResident}>
              <label>
                Full name *
                <input
                  required
                  maxLength={120}
                  value={form.full_name}
                  onChange={(e) => updateField("full_name", e.target.value)}
                  placeholder="Resident's full name"
                />
              </label>

              <label>
                Email address *
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="name@example.com"
                />
              </label>

              <label>
                Phone number
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  placeholder="Contact number"
                />
              </label>

              <label>
                Resident type *
                <select
                  value={form.resident_type}
                  onChange={(e) => updateField("resident_type", e.target.value)}
                >
                  <option value="Tenant">Tenant</option>
                  <option value="Owner">Owner</option>
                </select>
              </label>

              <label className="rm-wide">
                Residential building *
                <select
                  required
                  value={form.building_id}
                  onChange={(e) => updateField("building_id", e.target.value)}
                >
                  <option value="">Select a building</option>
                  {buildings.map((building) => (
                    <option key={building.id} value={building.id}>
                      {building.name} — {building.city}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Unit / Apartment number *
                <input
                  required
                  value={form.unit_number}
                  onChange={(e) => updateField("unit_number", e.target.value)}
                  placeholder="e.g. A-204"
                />
              </label>

              <label>
                Move-in date
                <input
                  type="date"
                  value={form.move_in_date}
                  onChange={(e) => updateField("move_in_date", e.target.value)}
                />
              </label>

              <div className="rm-form-actions rm-wide">
                <button
                  type="button"
                  className="rm-secondary"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="rm-primary" disabled={saving}>
                  {saving ? "Saving..." : "Register resident"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="rm-directory">
        <div className="rm-directory-heading">
          <div>
            <span className="rm-eyebrow">COMMUNITY DIRECTORY</span>
            <h2>All residents</h2>
            <p>Resident records across registered buildings.</p>
          </div>

          <button
            className="rm-refresh"
            onClick={() => void loadData()}
            disabled={loading}
            title="Refresh residents"
          >
            <RefreshCw size={17} />
          </button>
        </div>

        <div className="rm-toolbar">
          <div className="rm-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, building or unit..."
            />
          </div>

          <select
            className="rm-filter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All residents</option>
            <option value="Owner">Owners</option>
            <option value="Tenant">Tenants</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>

        {loading ? (
          <div className="rm-empty">Loading residents...</div>
        ) : filteredResidents.length === 0 ? (
          <div className="rm-empty">
            <Users size={32} />
            <h3>No residents found</h3>
            <p>Try another search or register your first resident.</p>
          </div>
        ) : (
          <div className="rm-table-wrap">
            <table className="rm-table">
              <thead>
                <tr>
                  <th>Resident</th>
                  <th>Building / Unit</th>
                  <th>Resident type</th>
                  <th>Status</th>
                  {canManage && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {filteredResidents.map((resident) => (
                  <tr key={resident.id}>
                    <td>
                      <div className="rm-person">
                        <span className="rm-avatar">
                          {resident.full_name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <strong>{resident.full_name}</strong>
                          <small><Mail size={12} /> {resident.email}</small>
                          {resident.phone && (
                            <small><Phone size={12} /> {resident.phone}</small>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{buildingName(resident.building_id)}</strong>
                      <small className="rm-unit">{resident.unit_number}</small>
                    </td>
                    <td>
                      <span className={`rm-type ${resident.resident_type.toLowerCase()}`}>
                        {resident.resident_type}
                      </span>
                    </td>
                    <td>
                      <span className={`rm-status ${resident.occupancy_status.toLowerCase()}`}>
                        {resident.occupancy_status}
                      </span>
                    </td>
                    {canManage && (
                      <td>
                        <button
                          className="rm-action"
                          onClick={() => void changeOccupancy(resident)}
                        >
                          Mark {resident.occupancy_status === "Active" ? "inactive" : "active"}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

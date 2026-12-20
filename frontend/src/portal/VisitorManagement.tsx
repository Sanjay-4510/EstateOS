
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  Users, UserPlus, Search,
  RefreshCw, LogIn, LogOut, Car, X
} from "lucide-react";
import { supabase } from "../lib/supabase";
import "./VisitorManagement.css";

type Building = {
  id: string;
  name: string;
  city: string;
};

type Resident = {
  id: string;
  building_id: string;
  full_name: string;
  unit_number: string;
};

type Visitor = {
  id: string;
  building_id: string;
  resident_id: string | null;
  visitor_name: string;
  visitor_phone: string | null;
  purpose: string;
  vehicle_number: string | null;
  visit_date: string;
  check_in: string | null;
  check_out: string | null;
  status: "Expected" | "Checked In" | "Checked Out" | "Cancelled";
};

type Props = { role: string };

const initialForm = {
  building_id: "",
  resident_id: "",
  visitor_name: "",
  visitor_phone: "",
  purpose: "Personal Visit",
  vehicle_number: "",
  visit_date: new Date().toISOString().slice(0, 10),
};

export default function VisitorManagement({ role }: Props) {
  const canManage = role === "owner" || role === "manager";

  const [buildings, setBuildings] = useState<Building[]>([]);
  const [residents, setResidents] = useState<Resident[]>([]);
  const [visitors, setVisitors] = useState<Visitor[]>([]);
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

    const [b, r, v] = await Promise.all([
      supabase.from("community_buildings").select("id,name,city").order("name"),
      supabase.from("community_residents")
        .select("id,building_id,full_name,unit_number").order("full_name"),
      supabase.from("community_visitors").select("*")
        .order("created_at", { ascending: false }),
    ]);

    if (b.error) setError(b.error.message);
    else setBuildings((b.data || []) as Building[]);

    if (r.error) setError(r.error.message);
    else setResidents((r.data || []) as Resident[]);

    if (v.error) setError(v.error.message);
    else setVisitors((v.data || []) as Visitor[]);

    setLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredResidents = residents.filter(
    (r) => r.building_id === form.building_id
  );

  const getBuildingName = (id: string) =>
    buildings.find((b) => b.id === id)?.name || "Unknown building";

  const getResident = (id: string | null) =>
    residents.find((r) => r.id === id);

  const today = new Date().toISOString().slice(0, 10);

  const expectedCount = visitors.filter(
    (v) => v.status === "Expected" && v.visit_date === today
  ).length;

  const insideCount = visitors.filter(
    (v) => v.status === "Checked In"
  ).length;

  const completedCount = visitors.filter(
    (v) => v.status === "Checked Out" && v.visit_date === today
  ).length;

  const filteredVisitors = useMemo(() => {
    const term = search.toLowerCase().trim();

    return visitors.filter((v) => {
      const resident = residents.find((r) => r.id === v.resident_id);
      const matchesSearch =
        !term ||
        v.visitor_name.toLowerCase().includes(term) ||
        v.purpose.toLowerCase().includes(term) ||
        (v.vehicle_number || "").toLowerCase().includes(term) ||
        (resident?.full_name || "").toLowerCase().includes(term) ||
        getBuildingName(v.building_id).toLowerCase().includes(term);

      return matchesSearch && (filter === "All" || v.status === filter);
    });
  }, [visitors, residents, buildings, search, filter]);

  const updateField = (field: keyof typeof initialForm, value: string) => {
    setForm((current) => ({
      ...current,
      [field]: field === "building_id"
        ? { ...current, building_id: value, resident_id: "" }[field]
        : value,
    }));
  };

  const registerVisitor = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canManage || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please sign in again.");
      }

      const { error: insertError } = await supabase
        .from("community_visitors")
        .insert({
          building_id: form.building_id,
          resident_id: form.resident_id || null,
          visitor_name: form.visitor_name.trim(),
          visitor_phone: form.visitor_phone.trim() || null,
          purpose: form.purpose,
          vehicle_number: form.vehicle_number.trim() || null,
          visit_date: form.visit_date,
          status: "Expected",
          created_by: authData.user.id,
        });

      if (insertError) throw insertError;

      setForm(initialForm);
      setShowForm(false);
      setMessage("Visitor registered successfully.");
      await loadData();
    } catch (err) {
      console.error("Visitor registration failed:", err);
      setError(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setSaving(false);
    }
  };

  const updateVisitorStatus = async (
    visitor: Visitor,
    nextStatus: "Checked In" | "Checked Out" | "Cancelled"
  ) => {
    if (!canManage) return;

    const now = new Date().toISOString();
    const updates: Record<string, string | null> = { status: nextStatus };

    if (nextStatus === "Checked In") updates.check_in = now;
    if (nextStatus === "Checked Out") updates.check_out = now;

    const { error: updateError } = await supabase
      .from("community_visitors")
      .update(updates)
      .eq("id", visitor.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage(`${visitor.visitor_name}: ${nextStatus}.`);
    await loadData();
  };

  return (
    <main className="vm-page">
      <header className="vm-header">
        <div>
          <span className="vm-eyebrow">COMMUNITY MANAGEMENT</span>
          <h1>Visitor Management</h1>
          <p>Keep track of every guest entering your community.</p>
        </div>
        {canManage && (
          <button className="vm-primary" onClick={() => setShowForm(!showForm)}>
            <UserPlus size={17} />
            Register visitor
          </button>
        )}
      </header>

      <section className="vm-stats">
        <article><span>Expected today</span><strong>{expectedCount}</strong><small>Scheduled visitors</small></article>
        <article><span>Currently inside</span><strong>{insideCount}</strong><small>Active check-ins</small></article>
        <article><span>Checked out today</span><strong>{completedCount}</strong><small>Completed visits</small></article>
        <article><span>Total visitor records</span><strong>{visitors.length}</strong><small>All recorded visits</small></article>
      </section>

      {message && <div className="vm-message">{message}</div>}
      {error && <div className="vm-error">{error}</div>}

      {showForm && canManage && (
        <section className="vm-form-panel">
          <div className="vm-form-heading">
            <div>
              <span className="vm-eyebrow">GUEST REGISTRATION</span>
              <h2>Register a visitor</h2>
            </div>
            <button className="vm-close" onClick={() => setShowForm(false)} type="button">
              <X size={18} />
            </button>
          </div>

          {buildings.length === 0 ? (
            <p className="vm-error">Register a building before adding visitors.</p>
          ) : (
            <form className="vm-form" onSubmit={registerVisitor}>
              <label>
                Visitor name *
                <input required value={form.visitor_name}
                  onChange={(e) => updateField("visitor_name", e.target.value)}
                  placeholder="Full name" />
              </label>

              <label>
                Contact number
                <input type="tel" value={form.visitor_phone}
                  onChange={(e) => updateField("visitor_phone", e.target.value)}
                  placeholder="Phone number" />
              </label>

              <label>
                Building *
                <select required value={form.building_id}
                  onChange={(e) => updateField("building_id", e.target.value)}>
                  <option value="">Select building</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>{b.name} — {b.city}</option>
                  ))}
                </select>
              </label>

              <label>
                Host resident
                <select value={form.resident_id}
                  onChange={(e) => updateField("resident_id", e.target.value)}>
                  <option value="">Select host (optional)</option>
                  {filteredResidents.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.full_name} — {r.unit_number}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Visit purpose *
                <select value={form.purpose}
                  onChange={(e) => updateField("purpose", e.target.value)}>
                  <option>Personal Visit</option>
                  <option>Delivery</option>
                  <option>Maintenance</option>
                  <option>Business Meeting</option>
                  <option>Other</option>
                </select>
              </label>

              <label>
                Visit date *
                <input type="date" required value={form.visit_date}
                  onChange={(e) => updateField("visit_date", e.target.value)} />
              </label>

              <label className="vm-wide">
                Vehicle number
                <input value={form.vehicle_number}
                  onChange={(e) => updateField("vehicle_number", e.target.value)}
                  placeholder="Optional vehicle registration" />
              </label>

              <div className="vm-form-actions vm-wide">
                <button type="button" className="vm-secondary"
                  onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="vm-primary" disabled={saving}>
                  {saving ? "Registering..." : "Register visitor"}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="vm-directory">
        <div className="vm-directory-heading">
          <div>
            <span className="vm-eyebrow">GATE ACTIVITY</span>
            <h2>Visitor records</h2>
            <p>Registration and entry/exit history.</p>
          </div>
          <button className="vm-refresh" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={17} />
          </button>
        </div>

        <div className="vm-toolbar">
          <div className="vm-search">
            <Search size={17} />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search visitor, host, building or vehicle..." />
          </div>
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="All">All statuses</option>
            <option value="Expected">Expected</option>
            <option value="Checked In">Checked In</option>
            <option value="Checked Out">Checked Out</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading ? (
          <div className="vm-empty">Loading visitor records...</div>
        ) : filteredVisitors.length === 0 ? (
          <div className="vm-empty">
            <Users size={32} />
            <h3>No visitor records</h3>
            <p>Registered visitors will appear here.</p>
          </div>
        ) : (
          <div className="vm-table-wrap">
            <table className="vm-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Building / Host</th>
                  <th>Purpose</th>
                  <th>Visit date</th>
                  <th>Status</th>
                  {canManage && <th>Gate action</th>}
                </tr>
              </thead>
              <tbody>
                {filteredVisitors.map((v) => {
                  const host = getResident(v.resident_id);
                  return (
                    <tr key={v.id}>
                      <td>
                        <strong>{v.visitor_name}</strong>
                        <small>{v.visitor_phone || "No phone provided"}</small>
                        {v.vehicle_number && <small><Car size={12} /> {v.vehicle_number}</small>}
                      </td>
                      <td>
                        <strong>{getBuildingName(v.building_id)}</strong>
                        <small>{host ? `${host.full_name} · ${host.unit_number}` : "No host selected"}</small>
                      </td>
                      <td>{v.purpose}</td>
                      <td>{v.visit_date}</td>
                      <td><span className={`vm-status ${v.status.toLowerCase().replace(" ", "-")}`}>{v.status}</span></td>
                      {canManage && (
                        <td>
                          <div className="vm-actions">
                            {v.status === "Expected" && (
                              <>
                                <button onClick={() => void updateVisitorStatus(v, "Checked In")} title="Check in">
                                  <LogIn size={14} /> In
                                </button>
                                <button onClick={() => void updateVisitorStatus(v, "Cancelled")} title="Cancel visit">Cancel</button>
                              </>
                            )}
                            {v.status === "Checked In" && (
                              <button onClick={() => void updateVisitorStatus(v, "Checked Out")}>
                                <LogOut size={14} /> Out
                              </button>
                            )}
                            {v.status === "Checked Out" && <span>Completed</span>}
                            {v.status === "Cancelled" && <span>Cancelled</span>}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

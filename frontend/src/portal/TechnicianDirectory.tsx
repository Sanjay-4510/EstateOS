
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import {
  UserRound,
  Plus,
  Phone,
  Mail,
  Wrench,
  Search,
  X,
} from "lucide-react";
import "./TechnicianDirectory.css";

type Technician = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  specialization: string;
  availability: string;
};

type TechnicianDirectoryProps = {
  canManage?: boolean;
};

export default function TechnicianDirectory({
  canManage = false,
}: TechnicianDirectoryProps) {
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    specialization: "Electrical",
  });

  async function loadTechnicians() {
    setLoading(true);
    setError("");

    const { data, error } = await supabase
      .from("estateos_technicians")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      setError(error.message);
    } else {
      setTechnicians((data || []) as Technician[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    void loadTechnicians();
  }, []);

  async function addTechnician(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!canManage) return;

    setSaving(true);
    setError("");

    const { data: authData } = await supabase.auth.getUser();

    const { error } = await supabase
      .from("estateos_technicians")
      .insert({
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        specialization: form.specialization,
        created_by: authData.user?.id ?? null,
      });

    if (error) {
      setError(error.message);
    } else {
      setForm({
        name: "",
        email: "",
        phone: "",
        specialization: "Electrical",
      });
      setShowForm(false);
      await loadTechnicians();
    }

    setSaving(false);
  }

  const filtered = technicians.filter((technician) =>
    `${technician.name} ${technician.specialization} ${technician.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <main className="td-page">
      <header className="td-header">
        <div>
          <span className="td-eyebrow">ESTATEOS / OPERATIONS</span>
          <h1>Technician Directory</h1>
          <p>
            {canManage
              ? "Manage your community's maintenance professionals."
              : "View available maintenance professionals in your community."}
          </p>
        </div>

        {canManage && (
          <button
            className="td-add-button"
            onClick={() => setShowForm(true)}
          >
            <Plus size={17} />
            Add technician
          </button>
        )}
      </header>

      {error && <div className="td-error">{error}</div>}

      <section className="td-stats">
        <div className="td-stat">
          <span>Total technicians</span>
          <strong>{technicians.length}</strong>
        </div>
        <div className="td-stat">
          <span>Available</span>
          <strong>
            {technicians.filter((t) => t.availability === "Available").length}
          </strong>
        </div>
        <div className="td-stat">
          <span>Specializations</span>
          <strong>
            {new Set(technicians.map((t) => t.specialization)).size}
          </strong>
        </div>
      </section>

      <div className="td-toolbar">
        <div className="td-search">
          <Search size={17} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search technicians or skills..."
          />
        </div>
      </div>

      {loading ? (
        <p className="td-empty">Loading technicians...</p>
      ) : filtered.length === 0 ? (
        <div className="td-empty">
          <UserRound size={32} />
          <h3>No technicians found</h3>
          <p>
            {canManage
              ? "Add your first maintenance professional to get started."
              : "No maintenance professionals are listed yet."}
          </p>
        </div>
      ) : (
        <section className="td-grid">
          {filtered.map((technician) => (
            <article className="td-card" key={technician.id}>
              <div className="td-card-top">
                <div className="td-avatar">
                  <UserRound size={23} />
                </div>
                <span className="td-available">
                  {technician.availability}
                </span>
              </div>

              <h3>{technician.name}</h3>
              <span className="td-specialization">
                <Wrench size={13} />
                {technician.specialization}
              </span>

              {technician.email && (
                <p><Mail size={14} /> {technician.email}</p>
              )}

              {technician.phone && (
                <p><Phone size={14} /> {technician.phone}</p>
              )}
            </article>
          ))}
        </section>
      )}

      {canManage && showForm && (
        <div className="td-overlay">
          <form className="td-form" onSubmit={addTechnician}>
            <div className="td-form-heading">
              <div>
                <span className="td-eyebrow">TEAM MANAGEMENT</span>
                <h2>Add technician</h2>
              </div>
              <button
                type="button"
                className="td-close"
                onClick={() => setShowForm(false)}
              >
                <X size={19} />
              </button>
            </div>

            <label>Full name</label>
            <input
              required
              value={form.name}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
              placeholder="Technician name"
            />

            <label>Email address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm({ ...form, email: e.target.value })
              }
              placeholder="technician@example.com"
            />

            <label>Phone number</label>
            <input
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: e.target.value })
              }
              placeholder="+91..."
            />

            <label>Specialization</label>
            <select
              value={form.specialization}
              onChange={(e) =>
                setForm({ ...form, specialization: e.target.value })
              }
            >
              <option>Electrical</option>
              <option>Plumbing</option>
              <option>HVAC</option>
              <option>Lift Maintenance</option>
              <option>Carpentry</option>
              <option>General Maintenance</option>
              <option>Security Systems</option>
            </select>

            <button
              className="td-submit"
              type="submit"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save technician"}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}

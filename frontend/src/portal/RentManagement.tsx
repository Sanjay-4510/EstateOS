
import { useEffect, useState, type FormEvent } from "react";
import {
  loadRentalAgreements,
  createRentalAgreement,
  deleteRentalAgreement,
  type RentalAgreement,
} from "../lib/rentalAgreements";

type Role = "tenant" | "owner" | "manager";

export default function RentManagement({ role }: { role: Role }) {
  const [agreements, setAgreements] = useState<RentalAgreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    tenant_name: "",
    tenant_email: "",
    property_name: "",
    unit_number: "",
    monthly_rent: "",
    security_deposit: "",
    lease_start: "",
    lease_end: "",
    rent_due_day: "5",
  });

  async function refresh() {
    try {
      setLoading(true);
      setError("");
      const data = await loadRentalAgreements();
      setAgreements(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load agreements.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await createRentalAgreement({
        ...form,
        monthly_rent: Number(form.monthly_rent),
        security_deposit: Number(form.security_deposit),
        rent_due_day: Number(form.rent_due_day),
        status: "Active",
      });

      setForm({
        tenant_name: "",
        tenant_email: "",
        property_name: "",
        unit_number: "",
        monthly_rent: "",
        security_deposit: "",
        lease_start: "",
        lease_end: "",
        rent_due_day: "5",
      });

      setShowForm(false);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create agreement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this rental agreement?")) return;

    try {
      await deleteRentalAgreement(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete agreement.");
    }
  }

  if (role === "manager") {
    return <div className="estate-page-content">Access not available.</div>;
  }

  const money = (amount: number) =>
    `₹${Number(amount).toLocaleString("en-IN")}`;

  return (
    <div className="estate-page-content">
      <div className="estate-panel">
        <div className="estate-panel-heading">
          <div>
            <span className="estate-eyebrow">LEASE & OCCUPANCY</span>
            <h2>Rent Management</h2>
            <p>
              {role === "owner"
                ? "Create and manage rental agreements with your tenants."
                : "View your rental agreement and payment terms."}
            </p>
          </div>

          {role === "owner" && (
            <button
              className="estate-primary-button"
              type="button"
              onClick={() => setShowForm(!showForm)}
            >
              {showForm ? "Close form" : "+ New agreement"}
            </button>
          )}
        </div>

        {error && <p className="estate-error">{error}</p>}

        {showForm && role === "owner" && (
          <form onSubmit={handleCreate} className="estate-form">
            <h3>Create rental agreement</h3>

            <div className="estate-form-grid">
              {[
                ["tenant_name", "Tenant name", "text"],
                ["tenant_email", "Tenant login email", "email"],
                ["property_name", "Property name", "text"],
                ["unit_number", "Unit / apartment number", "text"],
                ["monthly_rent", "Monthly rent (₹)", "number"],
                ["security_deposit", "Security deposit (₹)", "number"],
                ["lease_start", "Lease start date", "date"],
                ["lease_end", "Lease end date", "date"],
                ["rent_due_day", "Rent due day (1–28)", "number"],
              ].map(([name, label, type]) => (
                <label key={name}>
                  <span>{label}</span>
                  <input
                    required
                    type={type}
                    min={type === "number" ? (name === "rent_due_day" ? 1 : 0) : undefined}
                    max={name === "rent_due_day" ? 28 : undefined}
                    value={form[name as keyof typeof form]}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        [name]: event.target.value,
                      }))
                    }
                  />
                </label>
              ))}
            </div>

            <button className="estate-primary-button" disabled={saving}>
              {saving ? "Saving..." : "Create agreement"}
            </button>
          </form>
        )}

        {loading ? (
          <p>Loading rental agreements...</p>
        ) : agreements.length === 0 ? (
          <div className="estate-empty-state">
            <h3>No rental agreements yet</h3>
            <p>
              {role === "owner"
                ? "Create an agreement and enter the tenant's registered login email."
                : "Your rental agreement will appear here when your owner creates it."}
            </p>
          </div>
        ) : (
          <div className="estate-analytics-grid">
            {agreements.map((agreement) => (
              <article className="estate-panel" key={agreement.id}>
                <div className="estate-panel-heading">
                  <div>
                    <span className="estate-eyebrow">RENTAL AGREEMENT</span>
                    <h3>{agreement.property_name}</h3>
                    <p>Unit {agreement.unit_number}</p>
                  </div>
                  <span className="estate-status estate-status-success">
                    {agreement.status}
                  </span>
                </div>

                <div className="estate-setting-row">
                  <span>Tenant</span>
                  <strong>{agreement.tenant_name}</strong>
                </div>
                <div className="estate-setting-row">
                  <span>Monthly rent</span>
                  <strong>{money(agreement.monthly_rent)}</strong>
                </div>
                <div className="estate-setting-row">
                  <span>Security deposit</span>
                  <strong>{money(agreement.security_deposit)}</strong>
                </div>
                <div className="estate-setting-row">
                  <span>Rent due day</span>
                  <strong>{agreement.rent_due_day} of each month</strong>
                </div>
                <div className="estate-setting-row">
                  <span>Lease period</span>
                  <strong>
                    {agreement.lease_start} to {agreement.lease_end}
                  </strong>
                </div>

                {role === "owner" && (
                  <button
                    className="estate-edit-button"
                    type="button"
                    onClick={() => void handleDelete(agreement.id)}
                  >
                    Delete agreement
                  </button>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


import { useEffect, useState } from "react";
import {
  loadRentalAgreements,
  type RentalAgreement,
} from "../lib/rentalAgreements";
import {
  loadRentalPayments,
  createRentalPayment,
  updateRentalPaymentStatus,
  type RentalPayment,
} from "../lib/rentalPayments";

type Role = "owner" | "tenant" | "manager";

export default function RentPayments({ role }: { role: Role }) {
  const [agreements, setAgreements] = useState<RentalAgreement[]>([]);
  const [payments, setPayments] = useState<RentalPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function refresh() {
    try {
      setLoading(true);
      setError("");

      const [agreementData, paymentData] = await Promise.all([
        loadRentalAgreements(),
        loadRentalPayments(),
      ]);

      setAgreements(agreementData);
      setPayments(paymentData);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load rent payments."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  const money = (amount: number) =>
    `INR ${Number(amount).toLocaleString("en-IN")}`;

  const currentDate = new Date();
  const today = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, "0")}-${String(currentDate.getDate()).padStart(2, "0")}`;

  function effectiveStatus(payment: RentalPayment) {
    if (payment.status === "Pending" && payment.due_date < today) {
      return "Overdue";
    }
    return payment.status;
  }

  async function generatePayment(agreement: RentalAgreement) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const billingPeriod = now.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });

    const existing = payments.some(
      (payment) =>
        payment.agreement_id === agreement.id &&
        payment.billing_period === billingPeriod &&
        payment.payment_type === "Monthly rent"
    );

    if (existing) {
      setError(`Rent for ${billingPeriod} already exists for this agreement.`);
      return;
    }

    const due = new Date(year, month, agreement.rent_due_day);
    const dueDate = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await createRentalPayment({
        agreement_id: agreement.id,
        tenant_email: agreement.tenant_email,
        tenant_name: agreement.tenant_name,
        property_name: agreement.property_name,
        unit_number: agreement.unit_number,
        amount: Number(agreement.monthly_rent),
        payment_type: "Monthly rent",
        billing_period: billingPeriod,
        due_date: dueDate,
      });

      setSuccess(`Rent due created for ${agreement.tenant_name}.`);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate rent due."
      );
    } finally {
      setSaving(false);
    }
  }

  async function generateAllMonthlyDues() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();

    const billingPeriod = now.toLocaleString("en-IN", {
      month: "long",
      year: "numeric",
    });

    const monthStart = `${year}-${String(month + 1).padStart(2, "0")}-01`;
    const lastDay = new Date(year, month + 1, 0).getDate();
    const monthEnd = `${year}-${String(month + 1).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

    const eligible = agreements.filter((agreement) =>
      agreement.status === "Active" &&
      agreement.lease_start <= monthEnd &&
      agreement.lease_end >= monthStart
    );

    const pending = eligible.filter((agreement) =>
      !payments.some((payment) =>
        payment.agreement_id === agreement.id &&
        payment.billing_period === billingPeriod &&
        payment.payment_type === "Monthly rent"
      )
    );

    if (pending.length === 0) {
      setError("No new monthly rent dues to generate.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      let created = 0;

      for (const agreement of pending) {
        const dueDay = Math.min(agreement.rent_due_day, lastDay);
        const dueDate = `${year}-${String(month + 1).padStart(2, "0")}-${String(dueDay).padStart(2, "0")}`;

        await createRentalPayment({
          agreement_id: agreement.id,
          tenant_email: agreement.tenant_email,
          tenant_name: agreement.tenant_name,
          property_name: agreement.property_name,
          unit_number: agreement.unit_number,
          amount: Number(agreement.monthly_rent),
          payment_type: "Monthly rent",
          billing_period: billingPeriod,
          due_date: dueDate,
        });

        created++;
      }

      setSuccess(`${created} monthly rent due(s) generated successfully.`);
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not generate all rent dues."
      );
      await refresh();
    } finally {
      setSaving(false);
    }
  }
  async function markPaid(payment: RentalPayment) {
    const reference = window.prompt(
      "Enter transaction reference (optional):"
    );

    if (reference === null) return;

    try {
      setError("");
      await updateRentalPaymentStatus(payment.id, "Paid", reference);
      setSuccess("Payment marked as paid.");
      await refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update payment."
      );
    }
  }

  if (role === "manager") {
    return <div className="estate-page-content estate-rent-payments">Access not available.</div>;
  }

  const totalPaid = payments
    .filter((payment) => payment.status === "Paid")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const totalPending = payments
    .filter((payment) => effectiveStatus(payment) === "Pending")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const totalOverdue = payments
    .filter((payment) => effectiveStatus(payment) === "Overdue")
    .reduce((sum, payment) => sum + Number(payment.amount), 0);

  const reportDate = new Date();
  const reportYear = reportDate.getFullYear();
  const reportMonth = reportDate.getMonth();
  const currentBillingPeriod = reportDate.toLocaleString("en-IN", { month: "long", year: "numeric" });
  const monthStart = `${reportYear}-${String(reportMonth + 1).padStart(2, "0")}-01`;
  const monthEndDate = new Date(reportYear, reportMonth + 1, 0).getDate();
  const monthEnd = `${reportYear}-${String(reportMonth + 1).padStart(2, "0")}-${String(monthEndDate).padStart(2, "0")}`;
  const monthlyAgreements = agreements.filter((agreement) => agreement.status === "Active" && agreement.lease_start <= monthEnd && agreement.lease_end >= monthStart);
  const monthlyExpected = monthlyAgreements.reduce((sum, agreement) => sum + Number(agreement.monthly_rent), 0);
  const monthlyPaid = payments.filter((payment) => payment.billing_period === currentBillingPeriod && payment.payment_type === "Monthly rent" && payment.status === "Paid").reduce((sum, payment) => sum + Number(payment.amount), 0);
  const monthlyOutstanding = Math.max(0, monthlyExpected - monthlyPaid);
  const collectionPercentage = monthlyExpected > 0 ? Math.min(100, (monthlyPaid / monthlyExpected) * 100) : 0;

  return (
    <div className="estate-page-content estate-rent-payments">
      <div className="estate-panel">
        <div className="estate-panel-heading">
          <div>
            <span className="estate-eyebrow">RENT & FINANCIALS</span>
            <h2>Rent Payments</h2>
            <p>
              {role === "owner"
                ? "Generate rent dues and track tenant payments."
                : "View your rent dues and payment history."}
            </p>
          </div>
        </div>

        {role === "owner" && (
          <div style={{ marginTop: 20 }}>
            <h3>Monthly Collection Summary</h3>
            <p>{currentBillingPeriod}</p>

            <div className="estate-analytics-grid">
              <div className="estate-analytics-card">
                <span>Expected rent</span>
                <strong>{money(monthlyExpected)}</strong>
              </div>
              <div className="estate-analytics-card">
                <span>Collected</span>
                <strong>{money(monthlyPaid)}</strong>
              </div>
              <div className="estate-analytics-card">
                <span>Outstanding</span>
                <strong>{money(monthlyOutstanding)}</strong>
              </div>
              <div className="estate-analytics-card">
                <span>Collection rate</span>
                <strong>{collectionPercentage.toFixed(1)}%</strong>
              </div>
            </div>

            <div className="rent-collection-progress">
              <div className="rent-progress-heading">
                <span>Monthly collection progress</span>
                <strong>{collectionPercentage.toFixed(1)}%</strong>
              </div>
              <div
                className="rent-progress-track"
                role="progressbar"
                aria-label="Monthly rent collection"
                aria-valuenow={Math.round(collectionPercentage)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="rent-progress-fill"
                  style={{ width: `${collectionPercentage}%` }}
                />
              </div>
              <p>{money(monthlyPaid)} collected out of {money(monthlyExpected)} expected</p>
            </div>
          </div>
        )}

        {error && <p className="estate-error">{error}</p>}
        {success && <p>{success}</p>}

        {loading ? (
          <p>Loading payment records...</p>
        ) : (
          <>
            <div className="estate-analytics-grid">
              <div className="estate-analytics-card">
                <span>Total paid</span>
                <strong>{money(totalPaid)}</strong>
              </div>
              <div className="estate-analytics-card">
                <span>Pending</span>
                <strong>{money(totalPending)}</strong>
              </div>
              <div className="estate-analytics-card">
                <span>Overdue</span>
                <strong>{money(totalOverdue)}</strong>
              </div>
            </div>

            {role === "owner" && (
              <div style={{ marginTop: 24 }}>
                <h3>Active rental agreements</h3>
                <button
                  className="estate-primary-button"
                  type="button"
                  disabled={saving}
                  onClick={() => void generateAllMonthlyDues()}
                  style={{ marginBottom: 16 }}
                >
                  {saving ? "Generating..." : "Generate All Monthly Dues"}
                </button>

                {agreements.filter((item) => item.status === "Active").length === 0 ? (
                  <p>No active rental agreements available.</p>
                ) : (
                  agreements
                    .filter((item) => item.status === "Active")
                    .map((agreement) => (
                      <div
                        className="estate-setting-row"
                        key={agreement.id}
                      >
                        <div>
                          <strong>{agreement.property_name}</strong>
                          <p>
                            {agreement.tenant_name} | Unit {agreement.unit_number}
                          </p>
                          <span>{money(agreement.monthly_rent)} / month</span>
                        </div>

                        <button
                          className="estate-primary-button"
                          type="button"
                          disabled={saving}
                          onClick={() => void generatePayment(agreement)}
                        >
                          Generate rent due
                        </button>
                      </div>
                    ))
                )}
              </div>
            )}

            <div style={{ marginTop: 28 }}>
              <h3>Payment history</h3>

              {payments.length === 0 ? (
                <div className="estate-empty-state">
                  <h3>No payment records yet</h3>
                  <p>
                    {role === "owner"
                      ? "Generate a rent due from an active rental agreement."
                      : "Your owner has not generated any rent dues yet."}
                  </p>
                </div>
              ) : (
                payments.map((payment) => {
                  const status = effectiveStatus(payment);

                  return (
                    <article
                      className="estate-panel"
                      key={payment.id}
                      style={{ marginTop: 12 }}
                    >
                      <div className="estate-panel-heading">
                        <div>
                          <span className="estate-eyebrow">
                            {payment.payment_type}
                          </span>
                          <h3>{payment.property_name}</h3>
                          <p>
                            Unit {payment.unit_number} | {payment.billing_period}
                          </p>
                        </div>

                        <span className={`estate-status ${
                          status === "Paid"
                            ? "estate-status-success"
                            : status === "Overdue"
                              ? "estate-status-danger"
                              : ""
                        }`}>
                          {status}
                        </span>
                      </div>

                      <div className="estate-setting-row">
                        <span>{role === "owner" ? "Tenant" : "Amount due"}</span>
                        <strong>
                          {role === "owner"
                            ? payment.tenant_name
                            : money(payment.amount)}
                        </strong>
                      </div>

                      <div className="estate-setting-row">
                        <span>Amount</span>
                        <strong>{money(payment.amount)}</strong>
                      </div>

                      <div className="estate-setting-row">
                        <span>Due date</span>
                        <strong>{payment.due_date}</strong>
                      </div>

                      {payment.paid_at && (
                        <div className="estate-setting-row">
                          <span>Paid on</span>
                          <strong>
                            {new Date(payment.paid_at).toLocaleDateString("en-IN")}
                          </strong>
                        </div>
                      )}

                      {payment.reference && (
                        <div className="estate-setting-row">
                          <span>Reference</span>
                          <strong>{payment.reference}</strong>
                        </div>
                      )}

                      {role === "owner" && status !== "Paid" && (
                        <button
                          className="estate-primary-button"
                          type="button"
                          onClick={() => void markPaid(payment)}
                        >
                          Mark as paid
                        </button>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}






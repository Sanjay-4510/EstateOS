
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";
import { UserRound, ClipboardList, RefreshCw } from "lucide-react";
import "./MaintenanceAssignments.css";

type Ticket = {
  id: string;
  title: string;
  status: string;
};

type Technician = {
  id: string;
  name: string;
  specialization: string;
  availability: string;
};

type Assignment = {
  id: string;
  ticket_id: string;
  technician_id: string;
  status: string;
  notes: string | null;
  assigned_at: string;
};

const validStatuses = ["Assigned", "In Progress", "Completed"] as const;

type AssignmentStatus = (typeof validStatuses)[number];

function getTicketStatus(status: AssignmentStatus) {
  if (status === "In Progress") return "In Progress";
  if (status === "Completed") return "Resolved";
  return "New";
}

export default function MaintenanceAssignments() {
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [ticketId, setTicketId] = useState("");
  const [technicianId, setTechnicianId] = useState("");

  const availableTechnicians = technicians.filter(
    (technician) => technician.availability === "Available"
  );

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [ticketResult, technicianResult, assignmentResult] =
        await Promise.all([
          supabase
            .from("portal_records")
            .select("id, title, status")
            .ilike("category", "%maintenance%")
            .order("created_at", { ascending: false }),

          supabase
            .from("estateos_technicians")
            .select("id, name, specialization")
            .order("name"),

          supabase
            .from("maintenance_assignments")
            .select("*")
            .order("assigned_at", { ascending: false }),
        ]);

      const failed =
        ticketResult.error ||
        technicianResult.error ||
        assignmentResult.error;

      if (failed) {
        setError(failed.message);
        return;
      }

      setTickets((ticketResult.data || []) as Ticket[]);
      setTechnicians((technicianResult.data || []) as Technician[]);
      setAssignments((assignmentResult.data || []) as Assignment[]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load maintenance data."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function assignTechnician(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!ticketId || !technicianId) {
      setError("Select a maintenance ticket and technician.");
      return;
    }

    if (assignments.some((a) => a.ticket_id === ticketId)) {
      setError("This ticket already has an assigned technician.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        throw new Error("Please sign in again before assigning a technician.");
      }

      // Check the database too, so existing assignments are not duplicated.
      const { data: existing, error: checkError } = await supabase
        .from("maintenance_assignments")
        .select("id")
        .eq("ticket_id", ticketId)
        .maybeSingle();

      if (checkError) throw checkError;

      if (existing) {
        throw new Error("This ticket already has an assignment.");
      }

      const { error: insertError } = await supabase
        .from("maintenance_assignments")
        .insert({
          ticket_id: ticketId,
          technician_id: technicianId,
          assigned_by: authData.user.id,
          status: "Assigned",
        });

      if (insertError) throw insertError;

      setTicketId("");
      setTechnicianId("");
      setMessage("Technician assigned successfully.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not assign technician."
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(id: string, newStatus: string) {
    if (!validStatuses.includes(newStatus as AssignmentStatus)) {
      setError("Invalid assignment status.");
      return;
    }

    const assignment = assignments.find((a) => a.id === id);
    if (!assignment || updatingId) return;

    const status = newStatus as AssignmentStatus;
    const previousStatus = assignment.status;
    const ticketStatus = getTicketStatus(status);

    setUpdatingId(id);
    setError("");
    setMessage("");

    try {
      // First update the assignment.
      const { error: assignmentError } = await supabase
        .from("maintenance_assignments")
        .update({
          status,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (assignmentError) throw assignmentError;

      // Update the original ticket only when its status needs to change.
      if (ticketStatus) {
        const { data: updatedTicket, error: ticketError } = await supabase
          .from("portal_records")
          .update({ status: ticketStatus })
          .eq("id", assignment.ticket_id)
          .select("id")
          .maybeSingle();

        if (ticketError || !updatedTicket) {
          const { error: rollbackError } = await supabase
            .from("maintenance_assignments")
            .update({
              status: previousStatus,
              updated_at: new Date().toISOString(),
            })
            .eq("id", id);

          if (rollbackError) {
            throw new Error(
              "Ticket update failed, and assignment rollback also failed. Please check both records."
            );
          }

          throw new Error(
            ticketError?.message ||
              "The maintenance ticket could not be updated. Check its access permissions."
          );
        }
      }

      setMessage(
        ticketStatus
          ? `Assignment and ticket updated to ${ticketStatus}.`
          : "Assignment status updated."
      );
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update work status."
      );
    } finally {
      setUpdatingId("");
    }
  }

  const getTicket = (id: string) =>
    tickets.find((ticket) => ticket.id === id);

  const getTechnician = (id: string) =>
    technicians.find((technician) => technician.id === id);

  const assignedTicketIds = new Set(
    assignments.map((assignment) => assignment.ticket_id)
  );

  const availableTickets = tickets.filter(
    (ticket) => !assignedTicketIds.has(ticket.id)
  );

  return (
    <main className="mx-page">
      <header className="mx-header">
        <div>
          <span className="mx-eyebrow">ESTATEOS / OPERATIONS</span>
          <h1>Maintenance Assignments</h1>
          <p>Coordinate technicians and track maintenance work.</p>
        </div>

        <button
          className="mx-refresh"
          onClick={() => void loadData()}
          disabled={loading || saving || Boolean(updatingId)}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {error && <div className="mx-error">{error}</div>}
      {message && <div className="mx-hint">{message}</div>}

      <section className="mx-stats">
        <div>
          <span>Total assignments</span>
          <strong>{assignments.length}</strong>
        </div>
        <div>
          <span>In progress</span>
          <strong>
            {assignments.filter((a) => a.status === "In Progress").length}
          </strong>
        </div>
        <div>
          <span>Completed</span>
          <strong>
            {assignments.filter((a) => a.status === "Completed").length}
          </strong>
        </div>
      </section>

      <section className="mx-panel">
        <h2>
          <UserRound size={19} /> Assign a technician
        </h2>

        <form className="mx-form" onSubmit={assignTechnician}>
          <label>
            Maintenance ticket
            <select
              required
              value={ticketId}
              onChange={(e) => setTicketId(e.target.value)}
            >
              <option value="">Choose a ticket</option>
              {availableTickets.map((ticket) => (
                <option key={ticket.id} value={ticket.id}>
                  {ticket.title} â€” {ticket.status}
                </option>
              ))}
            </select>
          </label>

          <label>
            Technician
            <select
              required
              value={technicianId}
              onChange={(e) => setTechnicianId(e.target.value)}
            >
              <option value="">Choose a technician</option>
              {availableTechnicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name} â€” {technician.specialization}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            disabled={
              saving ||
              loading ||
              availableTickets.length === 0 ||
              availableTechnicians.length === 0
            }
          >
            {saving ? "Assigning..." : "Assign technician"}
          </button>
        </form>

        {availableTickets.length === 0 && !loading && (
          <p className="mx-hint">
            No unassigned maintenance tickets are available.
          </p>
        )}

        {availableTechnicians.length === 0 && (
          <p className="mx-hint">
            Add technicians in Technician Directory first.
          </p>
        )}
      </section>

      <section className="mx-panel">
        <h2>
          <ClipboardList size={19} /> Assignment history
        </h2>

        {loading ? (
          <p className="mx-hint">Loading assignments...</p>
        ) : assignments.length === 0 ? (
          <p className="mx-hint">
            No technicians have been assigned yet.
          </p>
        ) : (
          <div className="mx-table-wrap">
            <table className="mx-table">
              <thead>
                <tr>
                  <th>Maintenance ticket</th>
                  <th>Technician</th>
                  <th>Specialization</th>
                  <th>Work status</th>
                  <th>Ticket status</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map((assignment) => {
                  const ticket = getTicket(assignment.ticket_id);
                  const technician = getTechnician(assignment.technician_id);

                  return (
                    <tr key={assignment.id}>
                      <td>{ticket?.title || "Ticket record"}</td>
                      <td>{technician?.name || "Technician record"}</td>
                      <td>{technician?.specialization || "â€”"}</td>
                      <td>
                        <select
                          value={assignment.status}
                          disabled={Boolean(updatingId)}
                          onChange={(e) =>
                            void updateStatus(assignment.id, e.target.value)
                          }
                        >
                          <option>Assigned</option>
                          <option>In Progress</option>
                          <option>Completed</option>
                        </select>
                      </td>
                      <td>{ticket?.status || "Unavailable"}</td>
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


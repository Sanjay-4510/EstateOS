
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  Gauge,
  RefreshCw,
  Search,
  ShieldCheck,
  Thermometer,
  Wrench,
  Zap,
} from "lucide-react";
import {
  createPortalRecord,
  loadPortalRecords,
  updatePortalRecord,
  type PortalRecord,
} from "../lib/portalRecords";
import { supabase } from "../lib/supabase";

import {
  loadEquipment,
  createEquipment,
  updateEquipment,
  saveSensorReading,
  type Equipment,
  type EquipmentInput,
  type EquipmentRisk,
} from "../lib/predictiveMaintenance";
import {
  predictEquipmentAnomaly,
  saveMaintenancePrediction,
  loadMaintenancePredictionHistory,
  type MaintenancePrediction,
  type MaintenancePredictionRecord,
} from "../lib/maintenanceAI";
import WaterAIIntelligence from "./WaterAIIntelligence";
import WaterAnalytics from "./WaterAnalytics";

type Props = {
  userId: string;
};

const demoEquipment: EquipmentInput[] = [
  {
    equipmentCode: "EQ-001",
    name: "Water Pump A",
    location: "Basement · Block A",
    category: "Water Systems",
    health: 48,
    risk: "Critical",
    temperature: 79,
    vibration: 8.7,
    usage: 94,
    lastService: null,
    prediction: "Potential pump failure",
    recommendation: "Inspect bearings and check water pressure.",
    status: "Active",
    maintenanceTicketId: null,
  },
  {
    equipmentCode: "EQ-002",
    name: "Main Distribution Panel",
    location: "Electrical Room · Block A",
    category: "Electrical",
    health: 68,
    risk: "High",
    temperature: 71,
    vibration: 2.1,
    usage: 87,
    lastService: null,
    prediction: "Electrical overheating risk",
    recommendation: "Inspect panel connections and thermal load.",
    status: "Active",
    maintenanceTicketId: null,
  },
  {
    equipmentCode: "EQ-003",
    name: "Lift Motor 02",
    location: "Tower B · Lift Room",
    category: "Mechanical",
    health: 82,
    risk: "Medium",
    temperature: 55,
    vibration: 5.4,
    usage: 72,
    lastService: null,
    prediction: "Unusual vibration trend",
    recommendation: "Schedule a vibration inspection.",
    status: "Active",
    maintenanceTicketId: null,
  },
  {
    equipmentCode: "EQ-004",
    name: "Overhead Water Tank",
    location: "Terrace · Block C",
    category: "Water Systems",
    health: 96,
    risk: "Low",
    temperature: 29,
    vibration: 0.8,
    usage: 42,
    lastService: null,
    prediction: "Operating normally",
    recommendation: "Continue routine monitoring.",
    status: "Active",
    maintenanceTicketId: null,
  },
  {
    equipmentCode: "EQ-005",
    name: "Generator Unit",
    location: "Utility Zone · Block C",
    category: "Power Backup",
    health: 59,
    risk: "High",
    temperature: 76,
    vibration: 6.8,
    usage: 91,
    lastService: null,
    prediction: "Elevated operating stress",
    recommendation: "Check cooling system and engine condition.",
    status: "Active",
    maintenanceTicketId: null,
  },
];

const riskStyles: Record<EquipmentRisk, string> = {
  Low: "pm-risk-low",
  Medium: "pm-risk-medium",
  High: "pm-risk-high",
  Critical: "pm-risk-critical",
};

function riskFromModel(
  risk: "LOW" | "MEDIUM" | "HIGH"
): EquipmentRisk {
  switch (risk) {
    case "HIGH":
      return "High";
    case "MEDIUM":
      return "Medium";
    default:
      return "Low";
  }
}

function healthFromRisk(risk: EquipmentRisk): number {
  switch (risk) {
    case "Critical":
      return 40;
    case "High":
      return 55;
    case "Medium":
      return 75;
    default:
      return 95;
  }
}

function recommendationFromRisk(risk: EquipmentRisk): string {
  switch (risk) {
    case "Critical":
      return "Arrange an immediate professional inspection.";
    case "High":
      return "Inspect the equipment and review its operating conditions.";
    case "Medium":
      return "Monitor equipment readings and schedule a preventive inspection.";
    default:
      return "No unusual operating pattern detected. Continue routine monitoring.";
  }
}

function EquipmentIcon({ category }: { category: string }) {
  if (category.toLowerCase().includes("water")) {
    return <Droplets size={19} />;
  }

  if (
    category.toLowerCase().includes("power") ||
    category.toLowerCase().includes("electric")
  ) {
    return <Zap size={19} />;
  }

  return <Gauge size={19} />;
}

export default function PredictiveMaintenance({ userId }: Props) {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [maintenanceTickets, setMaintenanceTickets] = useState<PortalRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [ticketSaving, setTicketSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [predictionDetails, setPredictionDetails] = useState<
    Record<string, MaintenancePrediction>
  >({});
  const [predictionHistory, setPredictionHistory] = useState<
    MaintenancePredictionRecord[]
  >([]);

  const refreshPredictionHistory = useCallback(async () => {
    const history = await loadMaintenancePredictionHistory(userId);

    setPredictionHistory(history);

    const latestByEquipment: Record<string, MaintenancePrediction> = {};

    for (const record of history) {
      if (!latestByEquipment[record.equipment_id]) {
        latestByEquipment[record.equipment_id] = {
          equipment_code: record.equipment_code,
          model: "equipment_isolation_forest",
          model_version: record.model_version,
          prediction: record.prediction as "NORMAL" | "ANOMALY",
          is_anomaly: record.is_anomaly,
          risk_level: record.risk_level as "LOW" | "MEDIUM" | "HIGH",
          anomaly_score: record.anomaly_score,
          threshold: record.threshold,
          explanation: record.explanation,
          data_source: record.data_source,
          prediction_scope:
            "Unusual operating-pattern detection; not verified equipment failure prediction.",
        };
      }
    }

    setPredictionDetails(latestByEquipment);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    void refreshPredictionHistory().catch((historyError: unknown) => {
      console.error(
        "Failed to load maintenance prediction history:",
        historyError
      );
      setError(
        historyError instanceof Error
          ? historyError.message
          : "Failed to load maintenance prediction history."
      );
    });
  }, [refreshPredictionHistory, userId]);

  const refreshEquipment = useCallback(async () => {
    if (!userId) return;

    setLoading(true);
    setError("");

    try {
      let rows = await loadEquipment(userId);

      // Seed the demo equipment only when this user has no equipment.
      if (rows.length === 0) {
        for (const item of demoEquipment) {
          await createEquipment(userId, item);
        }

        rows = await loadEquipment(userId);
      }

      setEquipment(rows);
      setSelectedId((current) =>
        current && rows.some((item) => item.id === current)
          ? current
          : rows[0]?.id ?? null
      );
    } catch (error) {
      console.error("PREDICTIVE MAINTENANCE ERROR:", error);

      setError(
        error instanceof Error
          ? error.message
          : JSON.stringify(error)
      );
    } finally {
      setLoading(false);
    }
  }, [userId]);

  const refreshMaintenanceTickets = useCallback(async () => {
    if (!userId) return;

    setTicketsLoading(true);

    try {
      const records = await loadPortalRecords(userId);
      setMaintenanceTickets(
        records.filter((record) =>
          record.category?.trim().toLowerCase().includes("maintenance")
        )
      );
    } catch (error) {
      console.error("Could not load maintenance issues:", error);
      setError(
        error instanceof Error
          ? error.message
          : "Could not load maintenance issues."
      );
    } finally {
      setTicketsLoading(false);
    }
  }, [userId]);

  const refreshDashboard = useCallback(async () => {
    await Promise.all([refreshEquipment(), refreshMaintenanceTickets()]);
  }, [refreshEquipment, refreshMaintenanceTickets]);

  useEffect(() => {
    if (!userId) return;

    // Initial load
    void refreshDashboard();

    // Supabase Realtime subscription
    const channel = supabase
      .channel(`maintenance-live-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "portal_records",
          filter: `user_id=eq.${userId}`,
        },
        () => {
          console.log("Maintenance record changed. Refreshing...");
          void refreshMaintenanceTickets();
        }
      )
      .subscribe((status) => {
        console.log("Maintenance Realtime status:", status);
      });

    // Fallback: refresh every 5 seconds
    // This also works when Realtime events are unavailable.
    const pollingInterval = window.setInterval(() => {
      void refreshMaintenanceTickets();
    }, 5000);

    return () => {
      window.clearInterval(pollingInterval);
      void supabase.removeChannel(channel);
    };
  }, [
    userId,
    refreshDashboard,
    refreshMaintenanceTickets,
  ]);

  const selected = equipment.find((item) => item.id === selectedId) ?? null;
  const selectedPrediction = selected
    ? predictionDetails[selected.id] ?? null
    : null;

  const activeEquipment = equipment.filter(
    (item) => item.status === "Active"
  );

  const criticalCount = activeEquipment.filter(
    (item) => item.risk === "Critical"
  ).length;

  const highCount = activeEquipment.filter(
    (item) => item.risk === "High"
  ).length;

  const averageHealth = equipment.length
    ? Math.round(
        equipment.reduce((sum, item) => sum + item.health, 0) /
          equipment.length
      )
    : 0;

  const filteredEquipment = useMemo(() => {
    return equipment.filter((item) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Resolved"
          ? item.status === "Resolved"
          : item.risk === filter && item.status === "Active");

      const matchesSearch =
        item.name.toLowerCase().includes(search.toLowerCase()) ||
        item.location.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [equipment, filter, search]);

  async function runScan() {
    if (scanning || loading) return;

    setScanning(true);
    setError("");
    setMessage("");

    try {
      const assetsToScan = equipment.filter(
        (item) => item.status === "Active"
      );

      if (assetsToScan.length === 0) {
        setMessage("No active equipment is available to scan.");
        return;
      }

      let successfulScans = 0;

      for (const item of assetsToScan) {
        const result = await predictEquipmentAnomaly({
          equipment_code: item.equipmentCode,
          temperature: item.temperature,
          vibration: item.vibration,
          usage: item.usage,
        });

        await saveMaintenancePrediction(
          userId,
          item.id,
          {
            equipment_code: item.equipmentCode,
            temperature: item.temperature,
            vibration: item.vibration,
            usage: item.usage,
          },
          result
        );

        const risk = riskFromModel(result.risk_level);
        setPredictionDetails((previous) => ({
          ...previous,
          [item.id]: result,
        }));

        const health = healthFromRisk(risk);

        const updated: Equipment = {
          ...item,
          risk,
          health,
          prediction: result.is_anomaly
            ? `Unusual operating pattern detected · Score: ${result.anomaly_score.toFixed(4)}`
            : `Normal operating pattern · Score: ${result.anomaly_score.toFixed(4)}`,
          recommendation: [
            recommendationFromRisk(risk),
            ...result.explanation,
          ].join(" "),
        };

        await updateEquipment(userId, updated);

        await saveSensorReading(userId, {
          equipmentId: item.id,
          temperature: item.temperature,
          vibration: item.vibration,
          usage: item.usage,
          health,
          risk,
        });

        successfulScans += 1;
      }

      await refreshEquipment();
      await refreshPredictionHistory();
      setMessage(
        `ML scan completed successfully. ${successfulScans} equipment records analyzed and saved.`
      );
    } catch (err) {
      console.error("Maintenance ML scan failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "The maintenance AI scan could not be completed."
      );
    } finally {
      setScanning(false);
    }
  }

  async function markResolved(item: Equipment) {
    setError("");
    setMessage("");

    try {
      const updated = await updateEquipment(userId, {
        ...item,
        status: "Resolved",
      });

      setEquipment((previous) =>
        previous.map((row) => (row.id === updated.id ? updated : row))
      );

      setMessage(`${item.name} marked as resolved.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not update equipment status."
      );
    }
  }

  const createMaintenanceTicket = async (item: Equipment) => {
    if (ticketSaving) return;
    setTicketSaving(true);
    setError("");
    setMessage("");

    try {
      if (item.maintenanceTicketId) {
        alert("A maintenance ticket already exists for this equipment.");
        return;
      }

      const ticket = await createPortalRecord(userId, {
        title: `Predictive alert: ${item.name}`,
        subtitle: `${item.equipmentCode} • ${item.location}`,
        status: "New",
        category: "Maintenance",
        description: [
          `Equipment: ${item.name}`,
          `Equipment code: ${item.equipmentCode}`,
          `Location: ${item.location}`,
          `Risk level: ${item.risk}`,
          `Health score: ${item.health}%`,
          `Temperature: ${item.temperature}`,
          `Vibration: ${item.vibration}`,
          `Usage: ${item.usage}`,
          `Prediction: ${item.prediction}`,
          `Recommendation: ${item.recommendation}`,
          "Generated by EstateOS Predictive Maintenance.",
        ].join("\n"),
      });

      await updateEquipment(userId, {
        ...item,
        maintenanceTicketId: ticket.id,
        status: "Under Maintenance",
      });

      await Promise.all([refreshEquipment(), refreshMaintenanceTickets()]);

      setSelectedId(item.id);
      alert(`Maintenance ticket created successfully: ${ticket.id}`);
    } catch (error) {
      console.error("Ticket creation failed:", error);
      alert("Could not create the maintenance ticket. Check the console.");
    } finally {
      setTicketSaving(false);
    }
  };

  const resolveMaintenanceTicket = async (item: Equipment) => {
    if (ticketSaving) return;
    setTicketSaving(true);
    setError("");
    setMessage("");

    try {
      if (!item.maintenanceTicketId) {
        alert("No linked maintenance ticket was found.");
        return;
      }

      const records = await loadPortalRecords(userId);
      const ticket = records.find(
        (record) => record.id === item.maintenanceTicketId
      );

      if (!ticket) {
        alert("The linked ticket could not be found.");
        return;
      }

      await updatePortalRecord(userId, {
        ...ticket,
        status: "Resolved",
      });

      await updateEquipment(userId, {
        ...item,
        status: "Resolved",
      });

      await Promise.all([refreshEquipment(), refreshMaintenanceTickets()]);

      alert("Equipment issue and maintenance ticket resolved.");
    } catch (error) {
      console.error("Resolution failed:", error);
      alert("Could not resolve the issue. Check the console.");
    } finally {
      setTicketSaving(false);
    }
  };

  return (
    <main className="pm-page">
      <style>{`
        .pm-page {
          display:flex; flex-direction:column; gap:23px;
          color:#263b30; font-family:Inter,system-ui,sans-serif;
          padding:8px 2px 30px;
        }
        .pm-heading {
          display:flex; justify-content:space-between;
          align-items:flex-start; gap:16px; flex-wrap:wrap;
        }
        .pm-eyebrow {
          color:#829084; font-size:10px; font-weight:800;
          text-transform:uppercase; letter-spacing:1.7px;
        }
        .pm-heading h1 {
          font:500 clamp(27px,4vw,36px) Georgia,serif;
          margin:8px 0;
        }
        .pm-heading p,.pm-muted {
          color:#849087; font-size:12px; line-height:1.7;
        }
        .pm-button {
          display:flex; align-items:center; justify-content:center;
          gap:8px; background:#294c3a; color:white; border:0;
          padding:12px 17px; border-radius:8px; font-weight:700;
          cursor:pointer;
        }
        .pm-button:disabled { opacity:.55; cursor:wait; }
        .pm-metrics {
          display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
          gap:12px;
        }
        .pm-metric,.pm-panel {
          background:#fffefa; border:1px solid #e9e9df;
          border-radius:12px;
        }
        .pm-metric { padding:18px; }
        .pm-metric-top {
          display:flex; justify-content:space-between;
          align-items:center; gap:8px; color:#879187; font-size:11px;
        }
        .pm-icon {
          display:grid; place-items:center; width:34px; height:34px;
          border-radius:9px; background:#edf2e9; color:#45674e;
        }
        .pm-metric strong {
          display:block; margin-top:12px; font-size:27px;
        }
        .pm-metric small {
          display:block; margin-top:5px; color:#899188; font-size:10px;
        }
        .pm-section-title {
          display:flex; justify-content:space-between;
          align-items:center; gap:12px; flex-wrap:wrap;
        }
        .pm-section-title h2 {
          font:500 23px Georgia,serif; margin:0;
        }
        .pm-section-title p {
          color:#849087; font-size:12px; line-height:1.7;
        }
        .pm-ticket-list { padding:0 16px; }
        .pm-ticket-row {
          display:flex; justify-content:space-between; align-items:flex-start;
          gap:16px; padding:14px 0; border-top:1px solid #efefe8;
        }
        .pm-ticket-row:first-child { border-top:0; }
        .pm-ticket-row strong { display:block; font-size:12px; }
        .pm-ticket-row small {
          display:block; margin-top:5px; color:#899188; font-size:10px;
          line-height:1.6;
        }
        .pm-ticket-status {
          flex:none; color:#355840; font-size:10px; font-weight:700;
        }
        .pm-content {
          display:grid; grid-template-columns:minmax(0,1.5fr) minmax(260px,.8fr);
          gap:15px; align-items:start;
        }
        .pm-toolbar {
          padding:14px; display:flex; flex-wrap:wrap;
          gap:10px; justify-content:space-between;
          border-bottom:1px solid #efefe8;
        }
        .pm-search {
          display:flex; align-items:center; gap:8px;
          border:1px solid #e8e9df; padding:9px;
          border-radius:8px; min-width:160px; color:#849087;
        }
        .pm-search input {
          border:0; outline:0; width:100%; min-width:0;
          background:transparent; color:#263b30; font-size:12px;
        }
        .pm-filters { display:flex; flex-wrap:wrap; gap:5px; }
        .pm-filters button {
          border:1px solid #e8e9df; background:white; color:#78857a;
          border-radius:7px; padding:8px 10px; font-size:10px;
          cursor:pointer;
        }
        .pm-filters button.active {
          background:#294c3a; border-color:#294c3a; color:white;
        }
        .pm-equipment-row {
          display:grid; grid-template-columns:minmax(0,1.5fr) 70px 85px;
          gap:10px; align-items:center; padding:15px;
          width:100%; border:0; border-bottom:1px solid #efefe8;
          background:transparent; color:inherit; text-align:left;
          cursor:pointer;
        }
        .pm-equipment-row:hover,.pm-equipment-row.selected {
          background:#f4f5ed;
        }
        .pm-equipment-name { display:flex; gap:10px; align-items:center; min-width:0; }
        .pm-equipment-name strong { display:block; font-size:12px; }
        .pm-equipment-name small {
          display:block; margin-top:4px; color:#899188; font-size:10px;
        }
        .pm-health { font-weight:750; font-size:13px; }
        .pm-health small {
          display:block; font-size:9px; color:#899188; font-weight:400;
        }
        .pm-risk {
          display:inline-flex; width:fit-content; padding:6px 9px;
          border-radius:20px; font-size:10px; font-weight:750;
        }
        .pm-risk-low { background:#eaf3e8; color:#49734c; }
        .pm-risk-medium { background:#f6f0df; color:#94722d; }
        .pm-risk-high { background:#f8e9dc; color:#a65c2d; }
        .pm-risk-critical { background:#f8e2df; color:#a63f37; }
        .pm-detail { padding:19px; }
        .pm-detail h3 { font:500 21px Georgia,serif; margin:15px 0 5px; }
        .pm-prediction {
          margin:17px 0; padding:13px; border-radius:9px;
          background:#f6f3e9;
        }
        .pm-prediction strong { display:block; margin:7px 0; font-size:12px; }
        .pm-prediction p,.pm-recommendation {
          color:#788378; font-size:11px; line-height:1.7;
        }
        .pm-detail-stats {
          display:grid; grid-template-columns:1fr 1fr; gap:9px;
        }
        .pm-stat { padding:11px; border:1px solid #ecece4; border-radius:8px; }
        .pm-stat span { display:block; color:#899188; font-size:10px; }
        .pm-stat strong { display:block; margin-top:6px; font-size:15px; }
        .pm-action {
          width:100%; margin-top:16px; padding:11px;
          border:1px solid #dfe6dc; border-radius:8px;
          background:#edf3e9; color:#355840; font-weight:700;
          cursor:pointer;
        }
        .pm-message {
          padding:12px 14px; border-radius:8px;
          font-size:12px; background:#edf3e9; color:#355840;
        }
        .pm-error { background:#f9e9e5; color:#9d4238; }
        .pm-empty { padding:30px 15px; text-align:center; color:#899188; font-size:12px; }
        @media(max-width:850px) {
          .pm-metrics { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .pm-content { grid-template-columns:1fr; }
        }
        @media(max-width:500px) {
          .pm-equipment-row { grid-template-columns:minmax(0,1fr) 55px; }
          .pm-equipment-row .pm-risk { display:none; }
        }
      `}</style>

      <header className="pm-heading">
        <div>
          <div className="pm-eyebrow">EstateOS / Infrastructure Intelligence</div>
          <h1>Predictive Maintenance</h1>
          <p>Monitor equipment condition and identify maintenance risks.</p>
        </div>

        <button
          className="pm-button"
          onClick={runScan}
          disabled={scanning || loading || equipment.length === 0}
        >
          <RefreshCw size={15} />
          {scanning ? "Scanning..." : "Run system scan"}
        </button>
      </header>

      {error && <div className="pm-message pm-error">{error}</div>}
      {message && <div className="pm-message">{message}</div>}

      <section className="pm-metrics">
        <div className="pm-metric">
          <div className="pm-metric-top">
            Equipment monitored
            <span className="pm-icon"><Activity size={17} /></span>
          </div>
          <strong>{equipment.length}</strong>
          <small>Registered assets</small>
        </div>

        <div className="pm-metric">
          <div className="pm-metric-top">
            Average equipment health
            <span className="pm-icon"><ShieldCheck size={17} /></span>
          </div>
          <strong>{averageHealth}%</strong>
          <small>Across registered assets</small>
        </div>

        <div className="pm-metric">
          <div className="pm-metric-top">
            Critical alerts
            <span className="pm-icon"><AlertTriangle size={17} /></span>
          </div>
          <strong>{criticalCount}</strong>
          <small>Require immediate inspection</small>
        </div>

        <div className="pm-metric">
          <div className="pm-metric-top">
            High-risk equipment
            <span className="pm-icon"><Wrench size={17} /></span>
          </div>
          <strong>{highCount}</strong>
          <small>Require planned maintenance</small>
        </div>
      </section>

      <WaterAIIntelligence />
      <WaterAnalytics />

      <div className="pm-section-title">
        <div>
          <h2>Equipment intelligence</h2>
          <p>Equipment records loaded from Supabase.</p>
        </div>
        <button
          className="pm-button"
          onClick={refreshDashboard}
          disabled={loading || ticketsLoading}
        >
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <section className="pm-content">
        <div className="pm-panel">
          <div className="pm-toolbar">
            <div className="pm-search">
              <Search size={14} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search equipment..."
              />
            </div>

            <div className="pm-filters">
              {["All", "Critical", "High", "Medium", "Low", "Resolved"].map(
                (item) => (
                  <button
                    key={item}
                    className={filter === item ? "active" : ""}
                    onClick={() => setFilter(item)}
                  >
                    {item}
                  </button>
                )
              )}
            </div>
          </div>

          {loading ? (
            <div className="pm-empty">Loading equipment from Supabase...</div>
          ) : filteredEquipment.length === 0 ? (
            <div className="pm-empty">No equipment matches this filter.</div>
          ) : (
            filteredEquipment.map((item) => (
              <button
                key={item.id}
                className={`pm-equipment-row ${
                  selectedId === item.id ? "selected" : ""
                }`}
                onClick={() => setSelectedId(item.id)}
              >
                <span className="pm-equipment-name">
                  <span className="pm-icon">
                    <EquipmentIcon category={item.category} />
                  </span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.location} · {item.equipmentCode}</small>
                  </span>
                </span>

                <span className="pm-health">
                  {item.health}%
                  <small>Health</small>
                </span>

                <span className={`pm-risk ${riskStyles[item.risk]}`}>
                  {item.status === "Resolved" ? "Resolved" : item.risk}
                </span>
              </button>
            ))
          )}
        </div>

        <aside className="pm-panel">
          {selected ? (
            <div className="pm-detail">
              <div className="pm-eyebrow">Equipment record</div>
              <h3>{selected.name}</h3>
              <p className="pm-muted">
                {selected.equipmentCode} · {selected.location}
              </p>

              <span className={`pm-risk ${riskStyles[selected.risk]}`}>
                {selected.status === "Resolved" ? "Resolved" : `${selected.risk} risk`}
              </span>

              <div className="pm-prediction">
                <div className="pm-eyebrow">Condition assessment</div>
                <strong>{selected.prediction}</strong>
                <p>
                  An Isolation Forest model analyzes temperature, vibration
                  and usage readings to identify unusual operating patterns.
                  This model was trained using synthetic equipment telemetry
                  and does not establish actual equipment failure probability.
                </p>
              </div>

              <div className="pm-detail-stats">
                <div className="pm-stat">
                  <span>Temperature</span>
                  <strong>{selected.temperature}°C</strong>
                </div>
                <div className="pm-stat">
                  <span>Vibration</span>
                  <strong>{selected.vibration} mm/s</strong>
                </div>
                <div className="pm-stat">
                  <span>Usage</span>
                  <strong>{selected.usage}%</strong>
                </div>
                <div className="pm-stat">
                  <span>Health</span>
                  <strong>{selected.health}%</strong>
                </div>
              </div>

              {selectedPrediction && (
                <div className="pm-prediction" style={{ marginTop: 14 }}>
                  <div className="pm-eyebrow">Machine learning assessment</div>
                  <p className="pm-muted">
                    {predictionHistory.length} saved assessments
                  </p>

                  <strong>
                    {selectedPrediction.prediction}
                  </strong>

                  <div className="pm-detail-stats">
                    <div className="pm-stat">
                      <span>Anomaly score</span>
                      <strong>
                        {selectedPrediction.anomaly_score.toFixed(4)}
                      </strong>
                    </div>

                    <div className="pm-stat">
                      <span>Decision threshold</span>
                      <strong>
                        {selectedPrediction.threshold.toFixed(4)}
                      </strong>
                    </div>

                    <div className="pm-stat">
                      <span>Model version</span>
                      <strong>{selectedPrediction.model_version}</strong>
                    </div>

                    <div className="pm-stat">
                      <span>Model</span>
                      <strong>Isolation Forest</strong>
                    </div>
                  </div>

                  <div style={{ marginTop: 14 }}>
                    <strong>Model explanation</strong>

                    {selectedPrediction.explanation.map((point, index) => (
                      <p key={index} className="pm-recommendation">
                        • {point}
                      </p>
                    ))}
                  </div>

                  <p className="pm-muted">
                    {selectedPrediction.prediction_scope}
                  </p>
                </div>
              )}

              <section className="pm-detail">
                <div className="pm-section-heading">
                  <div>
                    <h3>AI Prediction History</h3>
                    <p>Previously recorded equipment assessments</p>
                  </div>
                  <span>{predictionHistory.length} scans</span>
                </div>

                {predictionHistory.length === 0 ? (
                  <p>No prediction history available. Run your first AI scan.</p>
                ) : (
                  <div>
                    {predictionHistory.slice(0, 10).map((record) => (
                      <div key={record.id} className="pm-detail-stats">
                        <div>
                          <strong>{record.equipment_code}</strong>
                          <p>
                            {new Date(record.created_at).toLocaleString()}
                          </p>
                        </div>

                        <div>
                          <strong>{record.risk_level} Risk</strong>
                          <p>
                            Anomaly score: {record.anomaly_score.toFixed(3)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="pm-recommendation">
                <strong>Recommended action</strong>
                <p>{selected.recommendation}</p>
                <span>
                  Last service: {selected.lastService || "Not recorded"}
                </span>
              </div>

              {selected.status === "Active" &&
                (selected.risk === "High" || selected.risk === "Critical") &&
                !selected.maintenanceTicketId && (
                  <button
                    className="pm-action"
                    onClick={() => createMaintenanceTicket(selected)}
                    disabled={ticketSaving}
                  >
                    <Wrench
                      size={15}
                      style={{ verticalAlign: "middle", marginRight: 6 }}
                    />
                    {ticketSaving ? "Creating ticket..." : "Create maintenance ticket"}
                  </button>
                )}

              {selected.maintenanceTicketId && (
                <div className="pm-message">
                  Maintenance ticket linked: {selected.maintenanceTicketId}
                </div>
              )}

              {selected.maintenanceTicketId &&
                selected.status !== "Resolved" && (
                  <button
                    className="pm-action"
                    onClick={() => resolveMaintenanceTicket(selected)}
                    disabled={ticketSaving}
                  >
                    <CheckCircle2
                      size={15}
                      style={{ verticalAlign: "middle", marginRight: 6 }}
                    />
                    {ticketSaving ? "Resolving..." : "Resolve Issue & Ticket"}
                  </button>
                )}

              {!selected.maintenanceTicketId &&
                selected.status !== "Resolved" && (
                <button
                  className="pm-action"
                  onClick={() => markResolved(selected)}
                >
                  <CheckCircle2
                    size={15}
                    style={{ verticalAlign: "middle", marginRight: 6 }}
                  />
                  Mark equipment resolved
                </button>
                )}
            </div>
          ) : (
            <div className="pm-empty">
              <Thermometer size={25} />
              <p>Select an equipment record to inspect it.</p>
            </div>
          )}
        </aside>
      </section>

      <section>
        <div className="pm-section-title">
          <div>
            <h2>Maintenance issues</h2>
            <p>Issues created in the Maintenance module.</p>
          </div>
        </div>
        <div className="pm-panel pm-ticket-list">
          {ticketsLoading ? (
            <div className="pm-empty">Loading maintenance issues...</div>
          ) : maintenanceTickets.length === 0 ? (
            <div className="pm-empty">
              No maintenance issues have been added yet.
            </div>
          ) : (
            maintenanceTickets.map((ticket) => (
              <article className="pm-ticket-row" key={ticket.id}>
                <div>
                  <strong>{ticket.title}</strong>
                  <small>{ticket.subtitle}</small>
                  {ticket.description && <small>{ticket.description}</small>}
                  <small>{ticket.date}</small>
                </div>
                <span className="pm-ticket-status">{ticket.status}</span>
              </article>
            ))
          )}
        </div>
      </section>

      <p className="pm-muted">
        AI model: Equipment Isolation Forest v1.0.0. Predictions use
        stored demonstration telemetry and are persisted in Supabase.
        Live sensor hardware is not connected. The model detects unusual
        operating patterns, not verified equipment failures.
      </p>
    </main>
  );
}

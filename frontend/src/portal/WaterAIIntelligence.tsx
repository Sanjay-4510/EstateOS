
import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Droplets,
  LoaderCircle,
  ShieldCheck,
  Wifi,
  WifiOff,
  RefreshCw,
  Trash2,
  Clock3,
  Database,
} from "lucide-react";

import {
  checkWaterAIHealth,
  predictWaterAnomaly,
  saveWaterPrediction,
  loadWaterPredictionHistory,
  deleteWaterPrediction,
  type WaterPrediction,
  type WaterPredictionHistory,
  type WaterPredictionInput,
} from "../lib/waterAI";

export default function WaterAIIntelligence() {
  const [apartmentId, setApartmentId] = useState("A-101");
  const [flowRate, setFlowRate] = useState("0.5");
  const [hour, setHour] = useState("14");
  const [dailyConsumption, setDailyConsumption] = useState("180");
  const [flowChange, setFlowChange] = useState("0.1");

  const [prediction, setPrediction] = useState<WaterPrediction | null>(null);
  const [history, setHistory] = useState<WaterPredictionHistory[]>([]);

  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [apiStatus, setApiStatus] = useState<
    "checking" | "connected" | "offline"
  >("checking");

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    setHistoryError("");

    try {
      const records = await loadWaterPredictionHistory(100);
      setHistory(records);
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "Could not load prediction history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const checkAPI = useCallback(async () => {
    try {
      const isReady = await checkWaterAIHealth();
      setApiStatus(isReady ? "connected" : "offline");
    } catch {
      setApiStatus("offline");
    }
  }, []);

  useEffect(() => {
    void checkAPI();
    void loadHistory();
  }, [checkAPI, loadHistory]);

  async function runPrediction() {
    setLoading(true);
    setError("");
    setPrediction(null);

    const input: WaterPredictionInput = {
      apartment_id: apartmentId.trim(),
      flow_rate: Number(flowRate),
      hour: Number(hour),
      daily_consumption: Number(dailyConsumption),
      flow_change: Number(flowChange),
    };

    try {
      const result = await predictWaterAnomaly(input);

      setPrediction(result);
      setApiStatus("connected");

      try {
        await saveWaterPrediction(input, result);
        await loadHistory();
      } catch (saveError) {
        setError(
          "Prediction completed, but could not save it: " +
            (saveError instanceof Error
              ? saveError.message
              : "Unknown database error")
        );
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not connect to EstateOS AI."
      );
      setApiStatus("offline");
    } finally {
      setLoading(false);
    }
  }

  async function removePrediction(id: string) {
    const confirmed = window.confirm(
      "Delete this prediction from your history?"
    );

    if (!confirmed) return;

    try {
      await deleteWaterPrediction(id);
      setHistory((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setHistoryError(
        err instanceof Error
          ? err.message
          : "Could not delete prediction."
      );
    }
  }

  const highRisk = history.filter(
    (item) => item.risk_level.toUpperCase() === "HIGH"
  ).length;

  const mediumRisk = history.filter(
    (item) => item.risk_level.toUpperCase() === "MEDIUM"
  ).length;

  const normalCount = history.filter(
    (item) => !item.is_anomaly
  ).length;

  const anomalyCount = history.filter(
    (item) => item.is_anomaly
  ).length;

  const riskClass = prediction
    ? prediction.risk_level.toLowerCase()
    : "";

  function formatDate(date: string) {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  return (
    <section className="wai-panel">
      <style>{`
        .wai-panel {
          background:#fffefa;
          border:1px solid #e8e9df;
          border-radius:14px;
          padding:22px;
          color:#263b30;
          display:flex;
          flex-direction:column;
          gap:20px;
          font-family:Inter,system-ui,sans-serif;
          min-width:0;
        }

        .wai-header {
          display:flex;
          justify-content:space-between;
          align-items:flex-start;
          gap:12px;
          flex-wrap:wrap;
        }

        .wai-eyebrow {
          font-size:10px;
          text-transform:uppercase;
          letter-spacing:1.5px;
          font-weight:800;
          color:#849087;
        }

        .wai-header h2 {
          font:500 25px Georgia,serif;
          margin:7px 0;
        }

        .wai-header p {
          font-size:12px;
          line-height:1.7;
          color:#849087;
          margin:0;
        }

        .wai-status {
          display:flex;
          align-items:center;
          gap:7px;
          font-size:10px;
          font-weight:750;
          padding:8px 11px;
          border-radius:20px;
          background:#f0f1eb;
        }

        .wai-status.online {
          color:#356747;
          background:#eaf3e8;
        }

        .wai-status.offline {
          color:#a34539;
          background:#f8e9e5;
        }

        .wai-form {
          display:grid;
          grid-template-columns:repeat(2,minmax(0,1fr));
          gap:14px;
        }

        .wai-field {
          display:flex;
          flex-direction:column;
          gap:7px;
        }

        .wai-field label {
          font-size:11px;
          font-weight:700;
          color:#526557;
        }

        .wai-field input {
          width:100%;
          box-sizing:border-box;
          border:1px solid #e4e6dc;
          border-radius:8px;
          padding:12px;
          outline:none;
          background:#fff;
          color:#263b30;
          font-size:13px;
        }

        .wai-field input:focus {
          border-color:#66856c;
          box-shadow:0 0 0 3px #66856c18;
        }

        .wai-button {
          display:flex;
          align-items:center;
          justify-content:center;
          gap:9px;
          border:0;
          border-radius:8px;
          background:#294c3a;
          color:white;
          padding:13px 17px;
          font-size:12px;
          font-weight:750;
          cursor:pointer;
          width:fit-content;
        }

        .wai-button:disabled {
          opacity:.55;
          cursor:wait;
        }

        .wai-button.secondary {
          background:#edf1e9;
          color:#365640;
        }

        .wai-result {
          border:1px solid #e8e9df;
          border-radius:11px;
          padding:17px;
          background:#fafaf5;
        }

        .wai-result-top {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:12px;
          flex-wrap:wrap;
        }

        .wai-result h3 {
          font:500 20px Georgia,serif;
          margin:8px 0;
        }

        .wai-risk {
          border-radius:20px;
          padding:7px 11px;
          font-size:10px;
          font-weight:800;
        }

        .wai-risk.low {
          background:#eaf3e8;
          color:#49734c;
        }

        .wai-risk.medium {
          background:#f6f0df;
          color:#94722d;
        }

        .wai-risk.high {
          background:#f8e2df;
          color:#a63f37;
        }

        .wai-stats {
          display:grid;
          grid-template-columns:repeat(3,minmax(0,1fr));
          gap:9px;
          margin:15px 0;
        }

        .wai-stat {
          border:1px solid #e8e9df;
          background:white;
          padding:12px;
          border-radius:8px;
          min-width:0;
        }

        .wai-stat span {
          color:#849087;
          font-size:10px;
          display:block;
        }

        .wai-stat strong {
          display:block;
          margin-top:7px;
          font-size:15px;
          overflow-wrap:anywhere;
        }

        .wai-explanations {
          border-top:1px solid #e8e9df;
          padding-top:13px;
        }

        .wai-explanations strong {
          font-size:11px;
        }

        .wai-explanations ul {
          padding-left:18px;
          color:#657367;
          font-size:11px;
          line-height:1.9;
        }

        .wai-error {
          padding:12px;
          border-radius:8px;
          background:#f9e9e5;
          color:#9d4238;
          font-size:12px;
          overflow-wrap:anywhere;
        }

        .wai-note {
          color:#899188;
          font-size:10px;
          line-height:1.7;
        }

        .wai-section-heading {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:12px;
          flex-wrap:wrap;
        }

        .wai-section-heading h3 {
          font:500 20px Georgia,serif;
          margin:6px 0;
        }

        .wai-summary-grid {
          display:grid;
          grid-template-columns:repeat(4,minmax(0,1fr));
          gap:10px;
        }

        .wai-summary {
          padding:14px;
          border:1px solid #e8e9df;
          background:#fff;
          border-radius:9px;
          min-width:0;
        }

        .wai-summary span {
          display:block;
          font-size:10px;
          color:#849087;
        }

        .wai-summary strong {
          display:block;
          font-size:23px;
          margin-top:8px;
          font-weight:600;
        }

        .wai-summary small {
          display:block;
          color:#899188;
          font-size:10px;
          margin-top:5px;
        }

        .wai-history-wrap {
          width:100%;
          overflow-x:auto;
          border:1px solid #e8e9df;
          border-radius:9px;
        }

        .wai-history {
          width:100%;
          border-collapse:collapse;
          min-width:650px;
          background:white;
          text-align:left;
        }

        .wai-history th {
          padding:12px;
          background:#f6f7f0;
          color:#748174;
          font-size:10px;
          text-transform:uppercase;
          letter-spacing:.6px;
          font-weight:800;
        }

        .wai-history td {
          padding:13px 12px;
          border-top:1px solid #eeefe8;
          font-size:11px;
          color:#526557;
        }

        .wai-history td strong {
          color:#263b30;
        }

        .wai-delete {
          border:0;
          background:#f8e9e5;
          color:#a34539;
          border-radius:6px;
          padding:7px;
          cursor:pointer;
          display:flex;
          align-items:center;
          justify-content:center;
        }

        .wai-empty {
          padding:28px 16px;
          text-align:center;
          color:#899188;
          font-size:12px;
          background:#fafaf5;
          border:1px dashed #e2e5d9;
          border-radius:9px;
        }

        @media(max-width:700px) {
          .wai-summary-grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
          }
        }

        @media(max-width:550px) {
          .wai-form { grid-template-columns:1fr; }
          .wai-stats { grid-template-columns:1fr; }
          .wai-button { width:100%; }
          .wai-summary-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
          .wai-panel { padding:15px; }
        }
      `}</style>

      {/* HEADER */}
      <div className="wai-header">
        <div>
          <div className="wai-eyebrow">
            EstateOS / Machine Learning Intelligence
          </div>
          <h2>Water AI Intelligence</h2>
          <p>
            Detect unusual water consumption patterns using the trained
            Isolation Forest model.
          </p>
        </div>

        <div
          className={`wai-status ${
            apiStatus === "connected"
              ? "online"
              : apiStatus === "offline"
                ? "offline"
                : ""
          }`}
        >
          {apiStatus === "connected" ? (
            <Wifi size={14} />
          ) : (
            <WifiOff size={14} />
          )}

          {apiStatus === "connected"
            ? "AI CONNECTED"
            : apiStatus === "offline"
              ? "AI OFFLINE"
              : "CHECKING API"}
        </div>
      </div>

      <button
        type="button"
        className="wai-button secondary"
        onClick={() => void checkAPI()}
        disabled={loading}
      >
        <Activity size={15} />
        Check AI connection
      </button>

      {/* INPUT FORM */}
      <div>
        <div className="wai-eyebrow">Sensor input</div>
        <p className="wai-note">
          Enter a water sensor reading to request a model prediction.
          These are manually entered test values.
        </p>
      </div>

      <div className="wai-form">
        <div className="wai-field">
          <label>Apartment ID</label>
          <input
            value={apartmentId}
            onChange={(e) => setApartmentId(e.target.value)}
            placeholder="A-101"
            maxLength={30}
          />
        </div>

        <div className="wai-field">
          <label>Flow rate</label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            value={flowRate}
            onChange={(e) => setFlowRate(e.target.value)}
          />
        </div>

        <div className="wai-field">
          <label>Hour of measurement (0–23)</label>
          <input
            type="number"
            min="0"
            max="23"
            step="1"
            value={hour}
            onChange={(e) => setHour(e.target.value)}
          />
        </div>

        <div className="wai-field">
          <label>Daily consumption</label>
          <input
            type="number"
            min="0"
            max="100000"
            step="0.1"
            value={dailyConsumption}
            onChange={(e) => setDailyConsumption(e.target.value)}
          />
        </div>

        <div className="wai-field">
          <label>Flow change</label>
          <input
            type="number"
            min="-100"
            max="100"
            step="0.01"
            value={flowChange}
            onChange={(e) => setFlowChange(e.target.value)}
          />
        </div>
      </div>

      <button
        type="button"
        className="wai-button"
        onClick={runPrediction}
        disabled={
          loading ||
          !apartmentId.trim() ||
          ![flowRate, hour, dailyConsumption, flowChange].every(
            (value) => value.trim() !== "" && Number.isFinite(Number(value))
          ) ||
          Number(flowRate) < 0 ||
          Number(hour) < 0 ||
          Number(hour) > 23 ||
          !Number.isInteger(Number(hour)) ||
          Number(dailyConsumption) < 0
        }
      >
        {loading ? (
          <LoaderCircle size={15} className="animate-spin" />
        ) : (
          <Droplets size={15} />
        )}

        {loading ? "Analysing sensor readings..." : "Run AI prediction"}
      </button>

      {error && <div className="wai-error">{error}</div>}

      {/* LATEST PREDICTION */}
      {prediction && (
        <div className="wai-result">
          <div className="wai-result-top">
            <div>
              <div className="wai-eyebrow">Model prediction</div>
              <h3>{prediction.apartment_id}</h3>
            </div>

            <span className={`wai-risk ${riskClass}`}>
              {prediction.risk_level} RISK
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {prediction.is_anomaly ? (
              <AlertTriangle size={19} color="#a63f37" />
            ) : (
              <CheckCircle2 size={19} color="#49734c" />
            )}

            <strong style={{ fontSize: 13 }}>
              {prediction.prediction}
            </strong>
          </div>

          <div className="wai-stats">
            <div className="wai-stat">
              <span>Anomaly score</span>
              <strong>{prediction.anomaly_score.toFixed(6)}</strong>
            </div>

            <div className="wai-stat">
              <span>Model threshold</span>
              <strong>{prediction.threshold.toFixed(6)}</strong>
            </div>

            <div className="wai-stat">
              <span>Model version</span>
              <strong>{prediction.model_version}</strong>
            </div>
          </div>

          <div className="wai-explanations">
            <strong>Prediction explanation</strong>
            <ul>
              {prediction.explanation.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>

          <p className="wai-note">
            Model: {prediction.model} · Source: {prediction.data_source}
          </p>
        </div>
      )}

      {/* HISTORY SUMMARY */}
      <div className="wai-section-heading">
        <div>
          <div className="wai-eyebrow">Stored intelligence</div>
          <h3>Prediction overview</h3>
          <p className="wai-note">
            Summary of your saved model predictions.
          </p>
        </div>

        <button
          type="button"
          className="wai-button secondary"
          onClick={() => void loadHistory()}
          disabled={historyLoading}
        >
          {historyLoading ? (
            <LoaderCircle size={14} className="animate-spin" />
          ) : (
            <RefreshCw size={14} />
          )}
          Refresh
        </button>
      </div>

      <div className="wai-summary-grid">
        <div className="wai-summary">
          <span>Total predictions</span>
          <strong>{history.length}</strong>
          <small>Saved records</small>
        </div>

        <div className="wai-summary">
          <span>Normal readings</span>
          <strong>{normalCount}</strong>
          <small>Non-anomalous results</small>
        </div>

        <div className="wai-summary">
          <span>Anomalies</span>
          <strong>{anomalyCount}</strong>
          <small>Flagged results</small>
        </div>

        <div className="wai-summary">
          <span>High risk</span>
          <strong>{highRisk}</strong>
          <small>{mediumRisk} medium risk records</small>
        </div>
      </div>

      {/* ANOMALY ALERTS */}
      <div>
        <div className="wai-section-heading">
          <div>
            <div className="wai-eyebrow">Monitoring</div>
            <h3>Water anomaly alerts</h3>
          </div>
        </div>

        {highRisk > 0 ? (
          <div className="wai-error">
            <AlertTriangle size={15} style={{ verticalAlign: "middle" }} />{" "}
            {highRisk} high-risk prediction(s) found in saved history.
            Review the affected apartment readings.
          </div>
        ) : mediumRisk > 0 ? (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: "#f6f0df",
              color: "#94722d",
              fontSize: 12,
            }}
          >
            <AlertTriangle size={15} style={{ verticalAlign: "middle" }} />{" "}
            {mediumRisk} medium-risk prediction(s) found. Monitor these
            readings for unusual consumption.
          </div>
        ) : history.length > 0 ? (
          <div
            style={{
              padding: 12,
              borderRadius: 8,
              background: "#eaf3e8",
              color: "#49734c",
              fontSize: 12,
            }}
          >
            <CheckCircle2 size={15} style={{ verticalAlign: "middle" }} />{" "}
            No medium or high-risk records in the saved history.
          </div>
        ) : (
          <div className="wai-empty">
            <ShieldCheck size={20} />
            <p>No prediction alerts available yet.</p>
            Run a prediction to begin monitoring.
          </div>
        )}
      </div>

      {/* SAVED HISTORY */}
      <div>
        <div className="wai-section-heading">
          <div>
            <div className="wai-eyebrow">Supabase database</div>
            <h3>Prediction history</h3>
            <p className="wai-note">
              Your most recent saved predictions.
            </p>
          </div>

          <Database size={19} color="#849087" />
        </div>

        {historyError && (
          <div className="wai-error">{historyError}</div>
        )}

        {historyLoading ? (
          <div className="wai-empty">
            <LoaderCircle size={20} className="animate-spin" />
            <p>Loading saved predictions...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="wai-empty">
            <Clock3 size={22} />
            <p>No saved predictions yet.</p>
            Run your first AI prediction to create history.
          </div>
        ) : (
          <div className="wai-history-wrap">
            <table className="wai-history">
              <thead>
                <tr>
                  <th>Apartment</th>
                  <th>Prediction</th>
                  <th>Risk</th>
                  <th>Anomaly score</th>
                  <th>Date</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {history.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.apartment_id}</strong>
                    </td>

                    <td>{item.prediction}</td>

                    <td>
                      <span
                        className={`wai-risk ${item.risk_level.toLowerCase()}`}
                      >
                        {item.risk_level}
                      </span>
                    </td>

                    <td>{Number(item.anomaly_score).toFixed(5)}</td>

                    <td>{formatDate(item.created_at)}</td>

                    <td>
                      <button
                        type="button"
                        className="wai-delete"
                        title="Delete prediction"
                        onClick={() => void removePrediction(item.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="wai-note">
        <ShieldCheck size={13} style={{ verticalAlign: "middle" }} />{" "}
        Predictions are generated by the existing Isolation Forest model
        and saved in Supabase under the signed-in user's account.
        Entered values are test inputs, not live sensor measurements.
        No real-time hardware connection is currently established.
      </div>
    </section>
  );
}

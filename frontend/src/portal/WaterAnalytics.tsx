
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Droplets,
  LoaderCircle,
  RefreshCw,
} from "lucide-react";
import {
  loadWaterPredictionHistory,
  type WaterPredictionHistory,
} from "../lib/waterAI";

export default function WaterAnalytics() {
  const [records, setRecords] = useState<WaterPredictionHistory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await loadWaterPredictionHistory(500);
      setRecords(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load water analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(() => {
    const total = records.length;
    const anomalies = records.filter((r) => r.is_anomaly).length;
    const normal = total - anomalies;

    return {
      total,
      anomalies,
      normal,
      high: records.filter(
        (r) => r.risk_level.toUpperCase() === "HIGH"
      ).length,
      medium: records.filter(
        (r) => r.risk_level.toUpperCase() === "MEDIUM"
      ).length,
      low: records.filter(
        (r) => r.risk_level.toUpperCase() === "LOW"
      ).length,
      anomalyRate: total ? (anomalies / total) * 100 : 0,
    };
  }, [records]);

  const dailyData = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - index));

      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      return {
        key,
        label: date.toLocaleDateString("en-IN", {
          weekday: "short",
        }),
        total: 0,
        anomalies: 0,
      };
    });

    records.forEach((record) => {
      const date = new Date(record.created_at);
      const key = [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-");

      const day = days.find((item) => item.key === key);

      if (day) {
        day.total += 1;
        if (record.is_anomaly) day.anomalies += 1;
      }
    });

    return days;
  }, [records]);

  const maxDaily = Math.max(
    1,
    ...dailyData.map((day) => day.total)
  );

  const apartmentData = useMemo(() => {
    const map = new Map<
      string,
      { total: number; anomalies: number }
    >();

    records.forEach((record) => {
      const existing = map.get(record.apartment_id) ?? {
        total: 0,
        anomalies: 0,
      };

      existing.total += 1;
      if (record.is_anomaly) existing.anomalies += 1;

      map.set(record.apartment_id, existing);
    });

    return Array.from(map.entries())
      .map(([apartment, value]) => ({
        apartment,
        ...value,
      }))
      .sort((a, b) => b.anomalies - a.anomalies)
      .slice(0, 6);
  }, [records]);

  const recentRecords = records.slice(0, 5);

  return (
    <section className="water-analytics">
      <style>{`
        .water-analytics {
          display:flex;
          flex-direction:column;
          gap:20px;
          color:#263b30;
          font-family:Inter,system-ui,sans-serif;
        }

        .wa-header {
          display:flex;
          justify-content:space-between;
          align-items:flex-start;
          gap:14px;
          flex-wrap:wrap;
        }

        .wa-eyebrow {
          color:#849087;
          font-size:10px;
          font-weight:800;
          letter-spacing:1.5px;
          text-transform:uppercase;
        }

        .wa-header h2 {
          font:500 27px Georgia,serif;
          margin:7px 0;
        }

        .wa-header p {
          color:#849087;
          font-size:12px;
          line-height:1.7;
          margin:0;
        }

        .wa-refresh {
          display:flex;
          align-items:center;
          gap:8px;
          padding:11px 14px;
          border:0;
          border-radius:8px;
          background:#294c3a;
          color:white;
          font-size:11px;
          font-weight:700;
          cursor:pointer;
        }

        .wa-refresh:disabled {
          opacity:.6;
          cursor:wait;
        }

        .wa-grid {
          display:grid;
          grid-template-columns:repeat(4,minmax(0,1fr));
          gap:12px;
        }

        .wa-card {
          min-width:0;
          padding:16px;
          background:#fffefa;
          border:1px solid #e8e9df;
          border-radius:11px;
        }

        .wa-card-label {
          color:#849087;
          font-size:10px;
          font-weight:650;
        }

        .wa-card-value {
          font:500 26px Georgia,serif;
          margin-top:12px;
        }

        .wa-card-foot {
          margin-top:6px;
          color:#899188;
          font-size:10px;
        }

        .wa-section {
          padding:19px;
          background:#fffefa;
          border:1px solid #e8e9df;
          border-radius:12px;
          min-width:0;
        }

        .wa-section h3 {
          font:500 20px Georgia,serif;
          margin:7px 0;
        }

        .wa-subtitle {
          color:#899188;
          font-size:11px;
          line-height:1.7;
        }

        .wa-chart {
          display:grid;
          grid-template-columns:repeat(7,minmax(0,1fr));
          align-items:end;
          gap:12px;
          height:190px;
          padding-top:22px;
        }

        .wa-day {
          display:flex;
          flex-direction:column;
          align-items:center;
          justify-content:flex-end;
          gap:8px;
          height:100%;
          min-width:0;
        }

        .wa-bars {
          display:flex;
          align-items:flex-end;
          justify-content:center;
          gap:4px;
          height:140px;
          width:100%;
          border-bottom:1px solid #e8e9df;
        }

        .wa-bar {
          width:min(19px,38%);
          min-height:2px;
          border-radius:5px 5px 0 0;
          background:#78977c;
          transition:height .3s ease;
        }

        .wa-bar.anomaly {
          background:#c58c54;
        }

        .wa-day-label {
          color:#849087;
          font-size:10px;
        }

        .wa-legend {
          display:flex;
          gap:16px;
          flex-wrap:wrap;
          margin-top:17px;
          color:#748174;
          font-size:10px;
        }

        .wa-dot {
          display:inline-block;
          width:8px;
          height:8px;
          border-radius:50%;
          margin-right:5px;
        }

        .wa-risk-list {
          display:flex;
          flex-direction:column;
          gap:17px;
          margin-top:20px;
        }

        .wa-risk-row {
          display:grid;
          grid-template-columns:65px 1fr 30px;
          gap:10px;
          align-items:center;
          font-size:11px;
        }

        .wa-track {
          height:8px;
          background:#eff0e9;
          border-radius:20px;
          overflow:hidden;
        }

        .wa-fill {
          height:100%;
          border-radius:20px;
        }

        .wa-apartment {
          display:flex;
          flex-direction:column;
          gap:9px;
          margin-top:17px;
        }

        .wa-apartment-row {
          display:flex;
          justify-content:space-between;
          align-items:center;
          gap:12px;
          padding:11px 0;
          border-bottom:1px solid #eeefe8;
          font-size:11px;
        }

        .wa-apartment-row strong {
          color:#263b30;
        }

        .wa-pill {
          padding:5px 8px;
          border-radius:20px;
          background:#f7eee3;
          color:#a46e3c;
          font-size:10px;
          font-weight:750;
          white-space:nowrap;
        }

        .wa-recent {
          width:100%;
          overflow-x:auto;
        }

        .wa-table {
          width:100%;
          min-width:500px;
          border-collapse:collapse;
          text-align:left;
        }

        .wa-table th {
          padding:12px 9px;
          background:#f6f7f0;
          color:#849087;
          font-size:10px;
          text-transform:uppercase;
          letter-spacing:.5px;
        }

        .wa-table td {
          padding:13px 9px;
          border-bottom:1px solid #eeefe8;
          color:#526557;
          font-size:11px;
        }

        .wa-status {
          display:inline-block;
          padding:5px 8px;
          border-radius:20px;
          font-size:9px;
          font-weight:800;
        }

        .wa-status.normal {
          color:#49734c;
          background:#eaf3e8;
        }

        .wa-status.anomaly {
          color:#a34539;
          background:#f8e9e5;
        }

        .wa-empty {
          padding:30px 15px;
          text-align:center;
          color:#899188;
          font-size:12px;
          border:1px dashed #e2e5d9;
          border-radius:9px;
          background:#fafaf5;
        }

        .wa-error {
          padding:13px;
          border-radius:8px;
          background:#f9e9e5;
          color:#9d4238;
          font-size:12px;
          overflow-wrap:anywhere;
        }

        @media(max-width:750px) {
          .wa-grid {
            grid-template-columns:repeat(2,minmax(0,1fr));
          }
        }

        @media(max-width:500px) {
          .wa-section { padding:14px; }
          .wa-chart { gap:5px; }
          .wa-header h2 { font-size:23px; }
        }
      `}</style>

      <div className="wa-header">
        <div>
          <div className="wa-eyebrow">
            EstateOS / Water intelligence
          </div>
          <h2>Water Consumption Analytics</h2>
          <p>
            An overview of saved water anomaly predictions and
            monitoring activity.
          </p>
        </div>

        <button
          className="wa-refresh"
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
        >
          {loading ? (
            <LoaderCircle size={14} />
          ) : (
            <RefreshCw size={14} />
          )}
          Refresh analytics
        </button>
      </div>

      {error && <div className="wa-error">{error}</div>}

      {loading ? (
        <div className="wa-empty">
          <LoaderCircle size={22} />
          <p>Loading water analytics...</p>
        </div>
      ) : (
        <>
          <div className="wa-grid">
            <div className="wa-card">
              <div className="wa-card-label">Total predictions</div>
              <div className="wa-card-value">{stats.total}</div>
              <div className="wa-card-foot">Saved records</div>
            </div>

            <div className="wa-card">
              <div className="wa-card-label">Normal readings</div>
              <div className="wa-card-value">{stats.normal}</div>
              <div className="wa-card-foot">Non-anomalous results</div>
            </div>

            <div className="wa-card">
              <div className="wa-card-label">Anomalies detected</div>
              <div className="wa-card-value">{stats.anomalies}</div>
              <div className="wa-card-foot">Flagged model results</div>
            </div>

            <div className="wa-card">
              <div className="wa-card-label">Anomaly rate</div>
              <div className="wa-card-value">
                {stats.anomalyRate.toFixed(1)}%
              </div>
              <div className="wa-card-foot">Of saved predictions</div>
            </div>
          </div>

          {records.length === 0 ? (
            <div className="wa-empty">
              <Droplets size={25} />
              <p>No saved prediction data is available yet.</p>
              Run a Water AI prediction to populate this dashboard.
            </div>
          ) : (
            <>
              <div className="wa-section">
                <div className="wa-eyebrow">Seven-day activity</div>
                <h3>Prediction activity</h3>
                <p className="wa-subtitle">
                  Daily saved predictions, separated into normal
                  and anomalous results.
                </p>

                <div className="wa-chart">
                  {dailyData.map((day) => {
                    const normal = day.total - day.anomalies;
                    const scale = 140 / maxDaily;

                    return (
                      <div className="wa-day" key={day.key}>
                        <div className="wa-bars">
                          <div
                            className="wa-bar"
                            title={`${normal} normal`}
                            style={{
                              height: `${normal * scale}px`,
                            }}
                          />
                          <div
                            className="wa-bar anomaly"
                            title={`${day.anomalies} anomalies`}
                            style={{
                              height: `${day.anomalies * scale}px`,
                            }}
                          />
                        </div>
                        <span className="wa-day-label">
                          {day.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="wa-legend">
                  <span>
                    <i
                      className="wa-dot"
                      style={{ background: "#78977c" }}
                    />
                    Normal
                  </span>
                  <span>
                    <i
                      className="wa-dot"
                      style={{ background: "#c58c54" }}
                    />
                    Anomaly
                  </span>
                </div>
              </div>

              <div className="wa-grid">
                <div className="wa-section">
                  <div className="wa-eyebrow">Risk classification</div>
                  <h3>Risk distribution</h3>

                  <div className="wa-risk-list">
                    {[
                      {
                        label: "High",
                        value: stats.high,
                        color: "#b85c50",
                      },
                      {
                        label: "Medium",
                        value: stats.medium,
                        color: "#c49b51",
                      },
                      {
                        label: "Low",
                        value: stats.low,
                        color: "#78977c",
                      },
                    ].map((risk) => (
                      <div className="wa-risk-row" key={risk.label}>
                        <strong>{risk.label}</strong>
                        <div className="wa-track">
                          <div
                            className="wa-fill"
                            style={{
                              width: `${
                                stats.total
                                  ? (risk.value / stats.total) * 100
                                  : 0
                              }%`,
                              background: risk.color,
                            }}
                          />
                        </div>
                        <span>{risk.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="wa-section">
                  <div className="wa-eyebrow">Apartment monitoring</div>
                  <h3>Anomaly overview</h3>

                  {apartmentData.length === 0 ? (
                    <p className="wa-subtitle">
                      No apartment records available.
                    </p>
                  ) : (
                    <div className="wa-apartment">
                      {apartmentData.map((item) => (
                        <div
                          className="wa-apartment-row"
                          key={item.apartment}
                        >
                          <div>
                            <strong>{item.apartment}</strong>
                            <div className="wa-subtitle">
                              {item.total} saved predictions
                            </div>
                          </div>

                          <span className="wa-pill">
                            {item.anomalies} anomalies
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="wa-section">
                <div className="wa-eyebrow">Latest records</div>
                <h3>Recent monitoring activity</h3>

                <div className="wa-recent">
                  <table className="wa-table">
                    <thead>
                      <tr>
                        <th>Apartment</th>
                        <th>Prediction</th>
                        <th>Risk</th>
                        <th>Time</th>
                      </tr>
                    </thead>

                    <tbody>
                      {recentRecords.map((item) => (
                        <tr key={item.id}>
                          <td><strong>{item.apartment_id}</strong></td>
                          <td>
                            <span
                              className={`wa-status ${
                                item.is_anomaly ? "anomaly" : "normal"
                              }`}
                            >
                              {item.prediction}
                            </span>
                          </td>
                          <td>{item.risk_level}</td>
                          <td>
                            {new Date(item.created_at).toLocaleString(
                              "en-IN",
                              {
                                dateStyle: "medium",
                                timeStyle: "short",
                              }
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          <p className="wa-subtitle">
            <Activity size={13} style={{ verticalAlign: "middle" }} />{" "}
            Analytics are calculated from saved model predictions.
            They represent manually entered test readings, not
            measured live water consumption.
          </p>
        </>
      )}
    </section>
  );
}


import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BatteryCharging,
  CheckCircle2,
  Lightbulb,
  Zap,
  TrendingDown,
  Waves,
  Plus,
  Trash2,
  RefreshCw,
} from "lucide-react";
import {
  loadEnergyReadings,
  addEnergyReading,
  deleteEnergyReading,
} from "../lib/energyData";
import type { EnergyReading } from "../lib/energyData";
import "./energy.css";

interface EnergyAIResult {
  current_usage: number;
  average_usage: number;
  percentage_change: number;
  anomaly_score: number;
  is_anomaly: boolean;
  risk_level: string;
  explanation: string;
  recommendation: string;
  model: string;
}

export default function Energy() {
  const [monthlyUnits, setMonthlyUnits] = useState(4200);
  const [occupiedUnits, setOccupiedUnits] = useState(40);
  const [tariff, setTariff] = useState(8);
  const [peakUsage, setPeakUsage] = useState(38);
  const [savingTarget, setSavingTarget] = useState(15);
  const [aiResult, setAiResult] = useState<EnergyAIResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [energyReadings, setEnergyReadings] = useState<EnergyReading[]>([]);
  const [readingMonth, setReadingMonth] = useState("");
  const [readingConsumption, setReadingConsumption] = useState("");
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [recordsError, setRecordsError] = useState("");
  const [recordsMessage, setRecordsMessage] = useState("");
  const [savingReading, setSavingReading] = useState(false);

  const metrics = useMemo(() => {
    const benchmark = occupiedUnits * 90;
    const expectedUnits = Math.max(1, benchmark);
    const usageRatio = monthlyUnits / expectedUnits;
    const estimatedCost = monthlyUnits * tariff;
    const savingsUnits = Math.round(monthlyUnits * savingTarget / 100);
    const savingsCost = savingsUnits * tariff;
    const anomaly = usageRatio > 1.2;
    const severity =
      usageRatio > 1.5 ? "High" : usageRatio > 1.2 ? "Moderate" : "Normal";

    return {
      benchmark,
      estimatedCost,
      savingsUnits,
      savingsCost,
      anomaly,
      severity,
      usageRatio,
      perUnit: occupiedUnits > 0 ? Math.round(monthlyUnits / occupiedUnits) : 0,
    };
  }, [monthlyUnits, occupiedUnits, tariff, savingTarget]);

  const monthlyChartData = useMemo(() => {
    return energyReadings.slice(-6).map((record) => ({
      month: new Date(
        record.reading_month + "T00:00:00"
      ).toLocaleDateString("en-IN", {
        month: "short",
      }),
      units: Number(record.consumption_kwh),
    }));
  }, [energyReadings]);

  const maxMonthlyUsage = Math.max(
    ...monthlyChartData.map((item) => item.units),
    1
  );

  const recommendations = [
    {
      icon: Lightbulb,
      title: "Optimise common-area lighting",
      detail: "Use occupancy sensors and LED lighting in corridors and shared spaces.",
      saving: "Potential 5–8% reduction",
    },
    {
      icon: BatteryCharging,
      title: "Shift non-essential loads",
      detail: "Schedule pumps and other flexible loads outside peak-demand periods.",
      saving: "Potential 3–6% reduction",
    },
    {
      icon: Waves,
      title: "Review pump operating hours",
      detail: "Check water-pump schedules for unnecessary operation and standby usage.",
      saving: "Potential 2–4% reduction",
    },
  ];

  async function refreshEnergyReadings() {
    try {
      setRecordsLoading(true);
      setRecordsError("");

      const records = await loadEnergyReadings();
      setEnergyReadings(records);

      if (records.length > 0) {
        setMonthlyUnits(Number(records[records.length - 1].consumption_kwh));
      }
    } catch (error) {
      setRecordsError(
        error instanceof Error ? error.message : "Unable to load energy records."
      );
    } finally {
      setRecordsLoading(false);
    }
  }

  useEffect(() => {
    void refreshEnergyReadings();
  }, []);

  async function handleAddReading() {
    try {
      setSavingReading(true);
      setRecordsError("");
      setRecordsMessage("");

      if (!readingMonth || !readingConsumption) {
        throw new Error("Select a month and enter consumption.");
      }

      const amount = Number(readingConsumption);

      if (!Number.isFinite(amount) || amount < 0) {
        throw new Error("Enter a valid non-negative consumption value.");
      }

      await addEnergyReading(
        `${readingMonth}-01`,
        amount
      );

      setReadingConsumption("");
      setRecordsMessage("Energy reading saved successfully.");
      await refreshEnergyReadings();
    } catch (error) {
      setRecordsError(
        error instanceof Error ? error.message : "Unable to save reading."
      );
    } finally {
      setSavingReading(false);
    }
  }

  async function handleDeleteReading(id: string) {
    try {
      setRecordsError("");
      setRecordsMessage("");

      await deleteEnergyReading(id);
      setRecordsMessage("Energy reading deleted.");
      await refreshEnergyReadings();
    } catch (error) {
      setRecordsError(
        error instanceof Error ? error.message : "Unable to delete reading."
      );
    }
  }

  async function runEnergyAI() {
    try {
      setAiLoading(true);
      setAiError("");
      setAiResult(null);

      // Use saved Supabase records as historical readings.
      const historicalReadings = energyReadings.map(
        (record) => Number(record.consumption_kwh)
      );

      if (historicalReadings.length < 3) {
        throw new Error(
          "Add at least 3 monthly energy records before running AI analysis."
        );
      }

      const currentUsage = monthlyUnits;

      const response = await fetch(
        "https://estateos-kfz4.onrender.com/energy/analyze",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            readings: historicalReadings,
            current_usage: currentUsage,
            threshold: 2.0,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.detail || "Energy analysis failed."
        );
      }

      setAiResult(result);
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "Unable to connect to Energy AI."
      );
    } finally {
      setAiLoading(false);
    }
  }

  return (
    <main className="energy-page">
      <section className="energy-hero">
        <div>
          <span className="energy-eyebrow">ESTATEOS INTELLIGENCE / ENERGY</span>
          <h1>Smart Energy Intelligence</h1>
          <p>
            Understand community energy patterns, identify unusual consumption,
            and explore practical ways to reduce operating costs.
          </p>
          <div className="energy-demo-label">
            <Activity size={15} />
            SIMULATION MODE · NOT LIVE METER DATA
          </div>
        </div>
        <div className="energy-hero-icon">
          <Zap size={48} strokeWidth={1.4} />
          <span>ENERGY</span>
          <strong>INSIGHTS</strong>
        </div>
      </section>

      <section className="energy-chart-panel">
        <div className="energy-section-heading">
          <div>
            <span className="energy-kicker">HISTORICAL ANALYTICS</span>
            <h2>Monthly consumption trend</h2>
          </div>
          <span className="energy-chart-unit">kWh</span>
        </div>

        {monthlyChartData.length === 0 ? (
          <p className="energy-record-description">
            Add monthly readings to view your consumption trend.
          </p>
        ) : (
          <div className="energy-chart">
            {monthlyChartData.map((item, index) => (
              <div className="energy-chart-column" key={`${item.month}-${index}`}>
                <strong>{item.units.toLocaleString("en-IN")}</strong>

                <div className="energy-chart-track">
                  <div
                    className="energy-chart-bar"
                    style={{
                      height: `${Math.max(
                        (item.units / maxMonthlyUsage) * 100,
                        3
                      )}%`,
                    }}
                  />
                </div>

                <span>{item.month}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="energy-records-panel">
        <div className="energy-section-heading">
          <div>
            <span className="energy-kicker">SUPABASE DATABASE</span>
            <h2>Energy consumption records</h2>
          </div>
          <button
            className="energy-refresh-button"
            onClick={refreshEnergyReadings}
            disabled={recordsLoading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>

        <p className="energy-record-description">
          Save monthly energy readings to your private EstateOS account.
        </p>

        <div className="energy-record-form">
          <div>
            <label htmlFor="reading-month">Reading month</label>
            <input
              id="reading-month"
              type="month"
              value={readingMonth}
              onChange={(e) => setReadingMonth(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="reading-consumption">Consumption (kWh)</label>
            <input
              id="reading-consumption"
              type="number"
              min="0"
              step="0.01"
              placeholder="Enter consumption"
              value={readingConsumption}
              onChange={(e) => setReadingConsumption(e.target.value)}
            />
          </div>

          <button
            onClick={handleAddReading}
            disabled={savingReading}
          >
            <Plus size={16} />
            {savingReading ? "Saving..." : "Add reading"}
          </button>
        </div>

        {recordsLoading && (
          <p className="energy-record-message">Loading records...</p>
        )}
        {recordsError && (
          <p className="energy-record-error" role="alert">{recordsError}</p>
        )}
        {recordsMessage && (
          <p className="energy-record-success" role="status">{recordsMessage}</p>
        )}

        {!recordsLoading && !recordsError && energyReadings.length === 0 && (
          <div className="energy-record-empty">
            <Zap size={25} />
            <strong>No energy readings yet</strong>
            <span>Add your first monthly consumption record above.</span>
          </div>
        )}

        {energyReadings.length > 0 && (
          <div className="energy-record-table">
            <div className="energy-record-table-heading">
              <span>MONTH</span>
              <span>CONSUMPTION</span>
              <span>SOURCE</span>
              <span>ACTION</span>
            </div>

            {energyReadings.map((record) => (
              <div className="energy-record-row" key={record.id}>
                <strong>
                  {new Date(`${record.reading_month}T00:00:00`).toLocaleDateString(
                    "en-IN",
                    {
                      month: "short",
                      year: "numeric",
                    }
                  )}
                </strong>
                <span>
                  {Number(record.consumption_kwh).toLocaleString("en-IN")} kWh
                </span>
                <span>{record.source}</span>
                <button
                  className="energy-delete-button"
                  onClick={() => handleDeleteReading(record.id)}
                  aria-label="Delete energy reading"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}

        <p className="energy-record-description">
          Records are stored per authenticated user. Manually entered values
          are not smart-meter readings.
        </p>
      </section>

      <section className="energy-stat-grid">
        <article className="energy-stat-card energy-stat-main">
          <div className="energy-stat-top">
            <span>Monthly consumption</span>
            <Zap size={20} />
          </div>
          <strong>{monthlyUnits.toLocaleString("en-IN")} <small>kWh</small></strong>
          <p>Simulated community usage</p>
        </article>

        <article className="energy-stat-card">
          <div className="energy-stat-top">
            <span>Estimated electricity cost</span>
            <span className="energy-stat-icon"><TrendingDown size={19} /></span>
          </div>
          <strong>₹{metrics.estimatedCost.toLocaleString("en-IN")}</strong>
          <p>Based on your selected tariff</p>
        </article>

        <article className="energy-stat-card">
          <div className="energy-stat-top">
            <span>Average per occupied unit</span>
            <span className="energy-stat-icon"><Activity size={19} /></span>
          </div>
          <strong>{metrics.perUnit} <small>kWh</small></strong>
          <p>Illustrative monthly average</p>
        </article>

        <article className="energy-stat-card">
          <div className="energy-stat-top">
            <span>Peak-period share</span>
            <span className="energy-stat-icon"><ArrowUpRight size={19} /></span>
          </div>
          <strong>{peakUsage}<small>%</small></strong>
          <p>Simulated share of total usage</p>
        </article>
      </section>

      <section className="energy-analysis-grid">
        <article className="energy-panel">
          <div className="energy-panel-heading">
            <div>
              <span className="energy-kicker">CONSUMPTION MONITOR</span>
              <h2>Usage analysis</h2>
            </div>
            <Zap size={22} />
          </div>

          <div className="energy-usage-number">
            <strong>{monthlyUnits.toLocaleString("en-IN")}</strong>
            <span>kWh / month</span>
          </div>

          <div className="energy-meter-track">
            <div
              className={`energy-meter-fill ${metrics.anomaly ? "is-warning" : ""}`}
              style={{ width: `${Math.min(100, (monthlyUnits / Math.max(metrics.benchmark * 1.6, 1)) * 100)}%` }}
            />
          </div>

          <div className="energy-meter-labels">
            <span>0 kWh</span>
            <span>Illustrative benchmark: {metrics.benchmark.toLocaleString("en-IN")} kWh</span>
          </div>

          <div className={`energy-anomaly ${metrics.anomaly ? "warning" : "normal"}`}>
            {metrics.anomaly ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
            <div>
              <strong>{metrics.anomaly ? `${metrics.severity} usage alert` : "Usage within expected range"}</strong>
              <p>
                {metrics.anomaly
                  ? `Consumption is ${Math.round((metrics.usageRatio - 1) * 100)}% above the illustrative benchmark.`
                  : "Consumption is within 20% of the illustrative benchmark."}
              </p>
            </div>
          </div>

          <div className="energy-ai-box">
            <div className="energy-ai-heading">
              <div>
                <span className="energy-kicker">ESTATEOS AI ENGINE</span>
                <h3>Consumption intelligence</h3>
              </div>
              <Activity size={22} />
            </div>

            <button
              className="energy-ai-button"
              onClick={runEnergyAI}
              disabled={aiLoading || recordsLoading || energyReadings.length < 3}
            >
              {aiLoading
                ? "Analysing..."
                : energyReadings.length < 3
                  ? "Add 3 records to enable AI"
                  : "Run AI analysis"}
            </button>

            {aiError && <p className="energy-ai-error">{aiError}</p>}

            {aiResult && (
              <div className="energy-ai-result">
                <div className="energy-ai-result-top">
                  <strong>{aiResult.risk_level} risk</strong>
                  <span>{aiResult.is_anomaly ? "Anomaly detected" : "Normal pattern"}</span>
                </div>

                <p>{aiResult.explanation}</p>
                <p><strong>Recommendation:</strong> {aiResult.recommendation}</p>

                <div className="energy-ai-details">
                  <span>Historical average: {aiResult.average_usage} kWh</span>
                  <span>Change: {aiResult.percentage_change}%</span>
                  <span>Anomaly score: {aiResult.anomaly_score}</span>
                </div>

                <small>Method: {aiResult.model}</small>
              </div>
            )}
          </div>

          <p className="energy-footnote">
            Benchmark assumption: 90 kWh per occupied unit per month. This is a
            demo reference, not a verified industry standard.
          </p>
        </article>

        <article className="energy-panel">
          <div className="energy-panel-heading">
            <div>
              <span className="energy-kicker">SCENARIO CONTROLS</span>
              <h2>Adjust your community</h2>
            </div>
            <Activity size={22} />
          </div>

          <div className="energy-control">
            <div className="energy-control-label">
              <label>Monthly consumption</label>
              <strong>{monthlyUnits.toLocaleString("en-IN")} kWh</strong>
            </div>
            <input type="range" min="500" max="12000" step="100" value={monthlyUnits}
              onChange={(e) => setMonthlyUnits(Number(e.target.value))} />
          </div>

          <div className="energy-control">
            <div className="energy-control-label">
              <label>Occupied units</label>
              <strong>{occupiedUnits}</strong>
            </div>
            <input type="range" min="1" max="100" value={occupiedUnits}
              onChange={(e) => setOccupiedUnits(Number(e.target.value))} />
          </div>

          <div className="energy-control">
            <div className="energy-control-label">
              <label>Electricity tariff</label>
              <strong>₹{tariff.toFixed(2)} / kWh</strong>
            </div>
            <input type="range" min="3" max="15" step="0.25" value={tariff}
              onChange={(e) => setTariff(Number(e.target.value))} />
          </div>

          <div className="energy-control">
            <div className="energy-control-label">
              <label>Peak-period usage</label>
              <strong>{peakUsage}%</strong>
            </div>
            <input type="range" min="10" max="80" value={peakUsage}
              onChange={(e) => setPeakUsage(Number(e.target.value))} />
          </div>
        </article>
      </section>

      <section className="energy-savings-panel">
        <div className="energy-savings-copy">
          <span className="energy-kicker">ENERGY OPTIMISATION LAB</span>
          <h2>What if your community used less?</h2>
          <p>
            Test an energy reduction target and estimate the possible monthly
            savings. This is a scenario calculation, not a guaranteed saving.
          </p>
          <div className="energy-control energy-savings-control">
            <div className="energy-control-label">
              <label>Target consumption reduction</label>
              <strong>{savingTarget}%</strong>
            </div>
            <input type="range" min="0" max="40" step="1" value={savingTarget}
              onChange={(e) => setSavingTarget(Number(e.target.value))} />
          </div>
        </div>

        <div className="energy-savings-result">
          <span>ESTIMATED MONTHLY SAVINGS</span>
          <strong>₹{metrics.savingsCost.toLocaleString("en-IN")}</strong>
          <p>{metrics.savingsUnits.toLocaleString("en-IN")} kWh potential reduction</p>
          <div className="energy-savings-divider" />
          <div className="energy-savings-bottom">
            <span>New estimated bill</span>
            <strong>₹{(metrics.estimatedCost - metrics.savingsCost).toLocaleString("en-IN")}</strong>
          </div>
        </div>
      </section>

      <section className="energy-recommendations">
        <div className="energy-section-heading">
          <div>
            <span className="energy-kicker">SMART RECOMMENDATIONS</span>
            <h2>Where to improve</h2>
          </div>
          <span className="energy-recommendation-count">03 INSIGHTS</span>
        </div>

        <div className="energy-recommendation-grid">
          {recommendations.map((item, index) => {
            const Icon = item.icon;
            return (
              <article className="energy-recommendation-card" key={item.title}>
                <div className="energy-recommendation-number">0{index + 1}</div>
                <div className="energy-recommendation-icon"><Icon size={21} /></div>
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
                <span><ArrowDownRight size={15} /> {item.saving}</span>
              </article>
            );
          })}
        </div>
      </section>

      <footer className="energy-disclaimer">
        <AlertTriangle size={17} />
        <p>
          Demo estimates only. No smart-meter or utility-provider readings are
          connected yet. Anomaly alerts use an illustrative benchmark and do
          not establish equipment faults or actual energy waste.
        </p>
      </footer>
    </main>
  );
}


import { useMemo, useState } from "react";
import {
  Zap, Droplets, TrendingUp, TrendingDown,
  AlertTriangle, Leaf, Activity
} from "lucide-react";
import "./resource-intelligence.css";

const months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const electricity = [1840, 1720, 1960, 1880, 2150, 2380];
const water = [420, 390, 450, 430, 490, 560];

export default function ResourceIntelligence() {
  const [selected, setSelected] = useState("Electricity");

  const currentElectricity = electricity[electricity.length - 1];
  const currentWater = water[water.length - 1];

  const average = useMemo(() => {
    const values = selected === "Electricity" ? electricity : water;
    return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
  }, [selected]);

  const chartValues = selected === "Electricity" ? electricity : water;
  const maxValue = Math.max(...chartValues);

  return (
    <main className="resource-page">
      <header className="resource-heading">
        <div>
          <span className="resource-eyebrow">COMMUNITY INTELLIGENCE / RESOURCES</span>
          <h1>Resource <em>Intelligence.</em></h1>
          <p>Understand consumption. Identify waste. Build a more efficient community.</p>
        </div>
        <div className="resource-live"><span /> DEMO DATA</div>
      </header>

      <section className="resource-summary">
        <article className="resource-card electricity">
          <div className="resource-card-top">
            <span>Electricity consumption</span><Zap size={21} />
          </div>
          <strong>{currentElectricity.toLocaleString("en-IN")} <small>kWh</small></strong>
          <p><TrendingUp size={15} /> 10.7% higher than previous month</p>
          <div className="resource-progress"><span style={{ width: "76%" }} /></div>
          <small>Illustrative monthly consumption</small>
        </article>

        <article className="resource-card water">
          <div className="resource-card-top">
            <span>Water consumption</span><Droplets size={21} />
          </div>
          <strong>{currentWater} <small>kL</small></strong>
          <p><TrendingUp size={15} /> 14.3% higher than previous month</p>
          <div className="resource-progress"><span style={{ width: "68%" }} /></div>
          <small>Illustrative monthly consumption</small>
        </article>

        <article className="resource-card efficiency">
          <div className="resource-card-top">
            <span>Efficiency indicator</span><Leaf size={21} />
          </div>
          <strong>78<small>/100</small></strong>
          <p><TrendingDown size={15} /> Improvement opportunity detected</p>
          <div className="resource-progress"><span style={{ width: "78%" }} /></div>
          <small>Rule-based demo indicator</small>
        </article>
      </section>

      <section className="resource-main-grid">
        <article className="resource-panel resource-chart-panel">
          <div className="resource-panel-heading">
            <div>
              <span className="resource-eyebrow">CONSUMPTION ANALYSIS</span>
              <h2>Usage over time</h2>
            </div>
            <select value={selected} onChange={(e) => setSelected(e.target.value)}>
              <option>Electricity</option>
              <option>Water</option>
            </select>
          </div>

          <div className="resource-chart">
            {chartValues.map((value, index) => (
              <div className="resource-bar-column" key={months[index]}>
                <span className="resource-bar-value">{value.toLocaleString("en-IN")}</span>
                <div className="resource-bar-track">
                  <div
                    className={`resource-bar ${selected === "Water" ? "water-bar" : ""}`}
                    style={{ height: `${(value / maxValue) * 100}%` }}
                  />
                </div>
                <span className="resource-month">{months[index]}</span>
              </div>
            ))}
          </div>
          <div className="resource-chart-footer">
            <span>6-month average</span>
            <strong>{average.toLocaleString("en-IN")} {selected === "Water" ? "kL" : "kWh"}</strong>
          </div>
        </article>

        <article className="resource-panel">
          <span className="resource-eyebrow">SYSTEM INSIGHTS</span>
          <h2>Usage observations</h2>

          <div className="resource-insight">
            <span className="resource-insight-icon warning"><AlertTriangle size={18} /></span>
            <div>
              <strong>Electricity usage is rising</strong>
              <p>December consumption is above the previous month's demo reading.</p>
            </div>
          </div>

          <div className="resource-insight">
            <span className="resource-insight-icon blue"><Droplets size={18} /></span>
            <div>
              <strong>Water consumption needs attention</strong>
              <p>Review common-area usage and possible leakage reports.</p>
            </div>
          </div>

          <div className="resource-insight">
            <span className="resource-insight-icon green"><Leaf size={18} /></span>
            <div>
              <strong>Efficiency opportunity</strong>
              <p>Consider LED lighting and scheduled pump operation.</p>
            </div>
          </div>
        </article>
      </section>

      <section className="resource-panel resource-actions">
        <div>
          <span className="resource-eyebrow">RECOMMENDED ACTIONS</span>
          <h2>Small changes. Measurable impact.</h2>
        </div>
        <div className="resource-action-grid">
          <div><Zap size={19} /><strong>LED transition</strong><p>Replace common-area lighting with energy-efficient alternatives.</p></div>
          <div><Droplets size={19} /><strong>Leak inspection</strong><p>Schedule checks for tanks, pumps and shared pipelines.</p></div>
          <div><Activity size={19} /><strong>Usage monitoring</strong><p>Compare monthly readings to identify unusual consumption.</p></div>
        </div>
      </section>

      <p className="resource-disclaimer">
        Prototype demonstration: readings are simulated sample values, not live IoT sensor measurements.
        Cost and savings are not calculated from actual utility bills.
      </p>
    </main>
  );
}


import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  Droplets,
  Leaf,
  RotateCcw,
  SlidersHorizontal,
  TrendingUp,
  Wrench,
  Zap,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { loadPropertyHealthInputs } from "../lib/propertyHealthData";
import type { PropertyHealthInputs } from "../lib/propertyHealth";
import "./simulator.css";

export default function Simulator() {
  const [occupancy, setOccupancy] = useState(72);
  const [waterUsage, setWaterUsage] = useState(65);
  const [energyUsage, setEnergyUsage] = useState(70);
  const [maintenanceIssues, setMaintenanceIssues] = useState(2);
  const [baseline, setBaseline] = useState<PropertyHealthInputs | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataError, setDataError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadRealData() {
      try {
        setLoading(true);
        setDataError("");

        const { data, error } = await supabase.auth.getUser();

        if (error) throw error;
        if (!data.user) throw new Error("Please sign in to view community data.");

        const inputs = await loadPropertyHealthInputs(data.user.id);

        if (!active) return;

        setBaseline(inputs);

        setOccupancy(
          inputs.totalUnits > 0
            ? Math.round((inputs.occupiedUnits / inputs.totalUnits) * 100)
            : 0
        );

        setMaintenanceIssues(
          Math.max(
            0,
            inputs.totalMaintenanceTickets - inputs.resolvedMaintenanceTickets
          )
        );
      } catch (error) {
        if (active) {
          setDataError(
            error instanceof Error ? error.message : "Unable to load community data."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadRealData();

    return () => {
      active = false;
    };
  }, []);

  const metrics = useMemo(() => {
    const totalUnits = baseline?.totalUnits ?? 0;
    const equipmentCount = baseline?.equipmentCount ?? 0;
    const highRiskEquipment = baseline?.highRiskEquipment ?? 0;
    const waterCount = baseline?.waterPredictionCount ?? 0;
    const waterAnomalies = baseline?.waterAnomalyCount ?? 0;
    const totalTickets = baseline?.totalMaintenanceTickets ?? 0;
    const resolvedTickets = baseline?.resolvedMaintenanceTickets ?? 0;

    const equipmentScore =
      equipmentCount > 0
        ? ((equipmentCount - highRiskEquipment) / equipmentCount) * 100
        : 100;

    const waterScore =
      waterCount > 0
        ? ((waterCount - waterAnomalies) / waterCount) * 100
        : 100;

    const occupancyScore = occupancy;

    const maintenanceScore =
      totalTickets > 0
        ? Math.max(0, ((totalTickets - maintenanceIssues) / totalTickets) * 100)
        : maintenanceIssues === 0
          ? 100
          : 0;

    const propertyHealth = Math.round(
      equipmentScore * 0.35 +
        waterScore * 0.30 +
        occupancyScore * 0.15 +
        maintenanceScore * 0.20
    );

    const baselineOccupancy =
      totalUnits > 0
        ? ((baseline?.occupiedUnits ?? 0) / totalUnits) * 100
        : 100;

    const baselineOpenIssues = Math.max(
      0,
      totalTickets - resolvedTickets
    );

    const baselineMaintenanceScore =
      totalTickets > 0
        ? ((totalTickets - baselineOpenIssues) / totalTickets) * 100
        : 100;

    const baselinePropertyHealth = Math.round(
      equipmentScore * 0.35 +
        waterScore * 0.30 +
        baselineOccupancy * 0.15 +
        baselineMaintenanceScore * 0.20
    );

    return {
      propertyHealth,
      baselinePropertyHealth,
      estimatedResidents: Math.round((occupancy / 100) * totalUnits),
      monthlyWater: Math.round(waterUsage * 120),
      monthlyEnergy: Math.round(energyUsage * 85),
      equipmentCount,
      highRiskEquipment,
      waterCount,
      waterAnomalies,
      totalTickets,
      resolvedTickets,
    };
  }, [baseline, occupancy, waterUsage, energyUsage, maintenanceIssues]);

  const reset = () => {
    setOccupancy(72);
    setWaterUsage(65);
    setEnergyUsage(70);
    setMaintenanceIssues(2);
  };

  const healthLabel =
    metrics.propertyHealth >= 80
      ? "Excellent"
      : metrics.propertyHealth >= 60
      ? "Good"
      : metrics.propertyHealth >= 40
      ? "Needs Attention"
      : "Critical";

  return (
    <div className="sim-page">
      <div className="sim-header">
        <div>
          <div className="sim-eyebrow">ESTATEOS INTELLIGENCE</div>
          <h1>Community Digital Twin</h1>
          <p>
            Explore how changes in occupancy, water, energy and maintenance
            affect your residential community.
          </p>
        </div>

        <button className="sim-reset" onClick={reset}>
          <RotateCcw size={16} />
          Reset simulation
        </button>
      </div>

      <div
        className={dataError ? "sim-data-error" : "sim-data-status"}
        aria-live="polite"
        role={dataError ? "alert" : "status"}
      >
        {loading
          ? "Loading community data..."
          : dataError
            ? `Community data unavailable: ${dataError}`
            : `Connected to Supabase · ${baseline?.totalUnits ?? 0} registered units · ${baseline?.equipmentCount ?? 0} equipment records`}
      </div>

      <section className="sim-hero">
        <div className="sim-hero-copy">
          <span className="sim-live">
            <span /> LIVE SIMULATION
          </span>
          <h2>Your community, <em>reimagined.</em></h2>
          <p>
            Adjust the operating conditions and explore their estimated
            impact on your property's performance.
          </p>
          <div className="sim-hero-stats">
            <div>
              <strong>{metrics.estimatedResidents}</strong>
              <span>Estimated residents</span>
            </div>
            <div>
              <strong>{occupancy}%</strong>
              <span>Occupancy level</span>
            </div>
          </div>
        </div>

        <div className="sim-architecture">
          <div className="sim-building-label">COMMUNITY MODEL · DEMO</div>
          <div className="sim-building">
            <div className="sim-roof" />
            <div className="sim-building-body">
              {[0, 1, 2, 3].map((floor) => (
                <div className="sim-floor" key={floor}>
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              ))}
            </div>
            <div className="sim-entrance" />
          </div>
          <div className="sim-ground">
            <span />
            <span />
            <span />
          </div>
          <div className="sim-building-caption">RESIDENTIAL BLOCK A</div>
        </div>
      </section>

      <section className="sim-score-grid">
        <article className="sim-score-card sim-main-score">
          <div className="sim-card-top">
            <span>SIMULATED PROPERTY HEALTH</span>
            <Activity size={19} />
          </div>
          <div className="sim-score-number">
            {metrics.propertyHealth}<small>/100</small>
          </div>
          <div className="sim-health-track">
            <span style={{ width: `${metrics.propertyHealth}%` }} />
          </div>
          <strong>{healthLabel}</strong>
          <p>Estimated score based on your simulation inputs.</p>
        </article>

        <article className="sim-score-card">
          <Droplets size={21} />
          <span>Water AI anomalies</span>
          <strong>{metrics.waterAnomalies}</strong>
          <small>{metrics.waterCount} predictions analysed</small>
        </article>

        <article className="sim-score-card">
          <Zap size={21} />
          <span>Simulated energy index</span>
          <strong>{metrics.monthlyEnergy.toLocaleString("en-IN")}</strong>
          <small>Illustrative units / month</small>
        </article>

        <article className="sim-score-card">
          <Wrench size={21} />
          <span>High-risk equipment</span>
          <strong>{metrics.highRiskEquipment}</strong>
          <small>{metrics.equipmentCount} equipment records monitored</small>
        </article>
      </section>

      <section className="sim-comparison">
        <div className="sim-section-heading">
          <div>
            <span>BEFORE VS AFTER</span>
            <h2>Scenario impact analysis</h2>
          </div>
          <Activity size={21} />
        </div>

        <div className="sim-comparison-grid">
          <div className="sim-comparison-card">
            <span>ACTUAL BASELINE</span>
            <strong>{metrics.baselinePropertyHealth}/100</strong>
            <small>Based on loaded community records</small>
          </div>

          <div className="sim-comparison-arrow">
            <TrendingUp size={25} />
            <span>SIMULATION</span>
          </div>

          <div className="sim-comparison-card sim-comparison-highlight">
            <span>SIMULATED FUTURE</span>
            <strong>{metrics.propertyHealth}/100</strong>
            <small>
              {metrics.propertyHealth > metrics.baselinePropertyHealth
                ? `+${metrics.propertyHealth - metrics.baselinePropertyHealth} points improvement`
                : metrics.propertyHealth < metrics.baselinePropertyHealth
                  ? `${metrics.propertyHealth - metrics.baselinePropertyHealth} points change`
                  : "No change from baseline"}
            </small>
          </div>
        </div>
      </section>

      <section className="sim-workspace">
        <div className="sim-controls">
          <div className="sim-section-heading">
            <div>
              <span>SCENARIO BUILDER</span>
              <h2>Change your community</h2>
            </div>
            <SlidersHorizontal size={21} />
          </div>

          <div className="sim-control">
            <div className="sim-control-label">
              <label>Occupancy level</label>
              <strong>{occupancy}%</strong>
            </div>
            <input
              type="range"
              min="0"
              max="100"
              value={occupancy}
              onChange={(e) => setOccupancy(Number(e.target.value))}
            />
            <div className="sim-range-labels">
              <span>Vacant</span><span>Fully occupied</span>
            </div>
          </div>

          <div className="sim-control">
            <div className="sim-control-label">
              <label>Water consumption</label>
              <strong>{waterUsage}%</strong>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={waterUsage}
              onChange={(e) => setWaterUsage(Number(e.target.value))}
            />
            <div className="sim-range-labels">
              <span>Efficient</span><span>High consumption</span>
            </div>
          </div>

          <div className="sim-control">
            <div className="sim-control-label">
              <label>Energy consumption</label>
              <strong>{energyUsage}%</strong>
            </div>
            <input
              type="range"
              min="10"
              max="100"
              value={energyUsage}
              onChange={(e) => setEnergyUsage(Number(e.target.value))}
            />
            <div className="sim-range-labels">
              <span>Efficient</span><span>High consumption</span>
            </div>
          </div>

          <div className="sim-control">
            <div className="sim-control-label">
              <label>Open maintenance issues</label>
              <strong>{maintenanceIssues}</strong>
            </div>
            <input
              type="range"
              min="0"
              max="8"
              value={maintenanceIssues}
              onChange={(e) =>
                setMaintenanceIssues(Number(e.target.value))
              }
            />
            <div className="sim-range-labels">
              <span>None</span><span>High risk</span>
            </div>
          </div>
        </div>

        <div className="sim-impact">
          <div className="sim-section-heading">
            <div>
              <span>SIMULATION OUTPUT</span>
              <h2>Community impact</h2>
            </div>
            <TrendingUp size={21} />
          </div>

          <div className="sim-impact-item">
            <div className="sim-impact-icon"><Building2 /></div>
            <div>
              <strong>Occupancy outlook</strong>
              <p>{occupancy >= 75 ? "Strong occupancy scenario" : occupancy >= 40 ? "Moderate occupancy scenario" : "Low occupancy — consider improving resident acquisition"}</p>
            </div>
          </div>

          <div className="sim-impact-item">
            <div className="sim-impact-icon"><Droplets /></div>
            <div>
              <strong>Water efficiency</strong>
              <p>{waterUsage <= 40 ? "Efficient water-use scenario" : waterUsage <= 70 ? "Moderate water-use scenario" : "High water use — investigate possible savings"}</p>
            </div>
          </div>

          <div className="sim-impact-item">
            <div className="sim-impact-icon"><Zap /></div>
            <div>
              <strong>Energy efficiency</strong>
              <p>{energyUsage <= 40 ? "Efficient energy-use scenario" : energyUsage <= 70 ? "Moderate energy-use scenario" : "High energy use — explore efficiency measures"}</p>
            </div>
          </div>

          <div className="sim-impact-item">
            <div className="sim-impact-icon"><Wrench /></div>
            <div>
              <strong>Maintenance outlook</strong>
              <p>{maintenanceIssues === 0 ? "No open issues in this scenario" : maintenanceIssues <= 3 ? "Manageable maintenance workload" : "High maintenance workload — prioritize critical issues"}</p>
            </div>
          </div>

          <div className="sim-recommendation">
            <Leaf size={20} />
            <div>
              <strong>Simulator recommendation</strong>
              <p>
                {metrics.propertyHealth >= 80
                  ? "Your scenario looks healthy. Maintain efficient resource usage and preventive maintenance."
                  : "Improve water and energy efficiency, and resolve open maintenance issues to improve the simulated score."}
              </p>
            </div>
          </div>
        </div>
      </section>

      <p className="sim-disclaimer">
        DEMONSTRATION MODEL · All simulator outputs are illustrative estimates,
        not live sensor measurements or verified financial forecasts.
      </p>
    </div>
  );
}

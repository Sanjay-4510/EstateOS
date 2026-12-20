
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  HeartPulse,
  RefreshCw,
  ShieldCheck,
  Wrench,
  Droplets,
} from "lucide-react";
import { loadPropertyHealthInputs } from "../lib/propertyHealthData";
import type { PropertyHealthInputs } from "../lib/propertyHealth";
import "./property-health.css";

type Props = {
  userId: string;
};

type Factor = {
  name: string;
  score: number | null;
  weight: number;
  detail: string;
};

function getLevel(score: number | null) {
  if (score === null) return "Awaiting data";
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Moderate";
  return "Critical";
}

export default function PropertyHealth({ userId }: Props) {
  const [inputs, setInputs] = useState<PropertyHealthInputs | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const result = await loadPropertyHealthInputs(userId);
      setInputs(result);
    } catch (err) {
      console.error("Property Health loading failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load Property Health data."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const data = useMemo(() => {
    if (!inputs) return null;

    const factors: Factor[] = [
      {
        name: "Predictive maintenance",
        score:
          inputs.equipmentCount > 0
            ? ((inputs.equipmentCount - inputs.highRiskEquipment) /
                inputs.equipmentCount) * 100
            : null,
        weight: 35,
        detail: `${inputs.highRiskEquipment} high-risk equipment out of ${inputs.equipmentCount}`,
      },
      {
        name: "Water intelligence",
        score:
          inputs.waterPredictionCount > 0
            ? ((inputs.waterPredictionCount - inputs.waterAnomalyCount) /
                inputs.waterPredictionCount) * 100
            : null,
        weight: 30,
        detail: `${inputs.waterAnomalyCount} anomalies from ${inputs.waterPredictionCount} predictions`,
      },
      {
        name: "Occupancy",
        score:
          inputs.totalUnits > 0
            ? (inputs.occupiedUnits / inputs.totalUnits) * 100
            : null,
        weight: 15,
        detail: `${inputs.occupiedUnits} occupied units out of ${inputs.totalUnits}`,
      },
      {
        name: "Maintenance services",
        score:
          inputs.totalMaintenanceTickets > 0
            ? (inputs.resolvedMaintenanceTickets /
                inputs.totalMaintenanceTickets) * 100
            : null,
        weight: 20,
        detail: `${inputs.resolvedMaintenanceTickets} resolved out of ${inputs.totalMaintenanceTickets} tickets`,
      },
    ];

    const available = factors.filter(
      (factor) => factor.score !== null
    );

    const availableWeight = available.reduce(
      (sum, factor) => sum + factor.weight,
      0
    );

    const score =
      availableWeight > 0
        ? Math.round(
            available.reduce(
              (sum, factor) =>
                sum + (factor.score ?? 0) * factor.weight,
              0
            ) / availableWeight
          )
        : null;

    const coverage = Math.round(
      (availableWeight / 100) * 100
    );

    return {
      factors,
      score,
      coverage,
      availableCount: available.length,
      totalUnits: inputs.totalUnits,
      occupiedUnits: inputs.occupiedUnits,
      equipmentCount: inputs.equipmentCount,
      highRiskEquipment: inputs.highRiskEquipment,
      waterPredictionCount: inputs.waterPredictionCount,
      waterAnomalyCount: inputs.waterAnomalyCount,
      maintenanceCount: inputs.totalMaintenanceTickets,
      resolvedCount: inputs.resolvedMaintenanceTickets,
      openMaintenance: Math.max(
        0,
        inputs.totalMaintenanceTickets - inputs.resolvedMaintenanceTickets
      ),
    };
  }, [inputs]);

  const recommendations = useMemo(() => {
    if (!data) return [];

    const actions: string[] = [];

    if (data.equipmentCount === 0) {
      actions.push("Add equipment telemetry to activate predictive maintenance monitoring.");
    } else if (data.highRiskEquipment > 0) {
      actions.push(
        `Inspect ${data.highRiskEquipment} high-risk equipment item(s).`
      );
    }

    if (data.waterPredictionCount === 0) {
      actions.push("Run Water AI predictions to establish a water usage baseline.");
    } else if (data.waterAnomalyCount > 0) {
      actions.push(
        `Investigate ${data.waterAnomalyCount} detected water anomaly/anomalies.`
      );
    }

    if (data.openMaintenance > 0) {
      actions.push(
        `Review ${data.openMaintenance} outstanding maintenance ticket(s).`
      );
    }

    if (data.totalUnits === 0) {
      actions.push("Register a building to enable occupancy monitoring.");
    }

    if (actions.length === 0) {
      actions.push("Continue routine inspections and monitor new sensor readings.");
    }

    return actions;
  }, [data]);

  if (loading) {
    return (
      <div className="estate-page-content ph-page">
        <div className="estate-page-heading">
          <span className="estate-eyebrow">ESTATEOS / INTELLIGENCE</span>
          <h1>Property Health</h1>
          <p>Loading live property intelligence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="estate-page-content ph-page">
      <div className="estate-page-heading">
        <span className="estate-eyebrow">ESTATEOS / INTELLIGENCE</span>
        <h1>Property Health</h1>
        <p>
          Monitor equipment, water usage, occupancy and maintenance
          performance across your portfolio.
        </p>
      </div>

      <div style={{
        display: "flex",
        justifyContent: "flex-end",
        marginBottom: 18
      }}>
        <button
          type="button"
          className="br-refresh-button"
          onClick={() => void loadData(true)}
          disabled={refreshing}
          aria-label="Refresh property health"
        >
          <RefreshCw size={17} />
          {refreshing ? "Refreshing..." : "Refresh data"}
        </button>
      </div>

      {error && (
        <div className="br-error" role="alert">
          {error}
        </div>
      )}

      {data && (
        <>
          <section className="ph-hero">
            <div className="ph-hero-copy">
              <span className="ph-overline">
                <HeartPulse size={15} /> PORTFOLIO HEALTH INDEX
              </span>

              <h2>
                {data.score === null ? "—" : data.score}
                <small>/100</small>
              </h2>

              <p>
                {getLevel(data.score)} operational health based on
                available community and AI records.
              </p>

              <div className="ph-meter">
                <div
                  style={{
                    width: `${data.score ?? 0}%`,
                  }}
                />
              </div>

              <span className="ph-method">
                Live Supabase data · {data.availableCount}/4 indicators available
              </span>
            </div>

            <div className="ph-hero-icon">
              <ShieldCheck size={76} strokeWidth={1.2} />
            </div>
          </section>

          <section className="ph-stats">
            <article>
              <Building2 />
              <span>Registered units</span>
              <strong>{data.totalUnits}</strong>
            </article>

            <article>
              <CheckCircle2 />
              <span>Occupied units</span>
              <strong>{data.occupiedUnits}</strong>
            </article>

            <article>
              <AlertTriangle />
              <span>High-risk equipment</span>
              <strong>{data.highRiskEquipment}</strong>
            </article>

            <article>
              <Wrench />
              <span>Open maintenance</span>
              <strong>{data.openMaintenance}</strong>
            </article>
          </section>

          <section className="ph-section">
            <div className="ph-section-heading">
              <div>
                <span className="estate-eyebrow">LIVE DATA SOURCES</span>
                <h2>Health indicators</h2>
              </div>
              <Activity size={21} />
            </div>

            <div className="ph-property-grid">
              {data.factors.map((factor) => (
                <article className="ph-property-card" key={factor.name}>
                  <div className="ph-property-top">
                    <div className="ph-property-icon">
                      {factor.name === "Water intelligence" ? (
                        <Droplets size={20} />
                      ) : factor.name === "Occupancy" ? (
                        <Building2 size={20} />
                      ) : factor.name === "Maintenance services" ? (
                        <Wrench size={20} />
                      ) : (
                        <Activity size={20} />
                      )}
                    </div>

                    <span
                      className={`ph-status ph-${getLevel(
                        factor.score
                      ).toLowerCase().replace(" ", "-")}`}
                    >
                      {getLevel(factor.score)}
                    </span>
                  </div>

                  <h3>{factor.name}</h3>
                  <p>{factor.detail}</p>

                  <div className="ph-score-row">
                    <strong>
                      {factor.score === null
                        ? "—"
                        : Math.round(factor.score)}
                    </strong>
                    <span>/ 100</span>
                  </div>

                  <div className="ph-meter ph-small-meter">
                    <div
                      style={{
                        width: `${factor.score ?? 0}%`,
                      }}
                    />
                  </div>

                  <div className="ph-property-footer">
                    <span>{factor.weight}% scoring weight</span>
                    <ArrowRight size={16} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="ph-bottom-grid">
            <article className="ph-panel">
              <span className="estate-eyebrow">RECOMMENDED ACTIONS</span>
              <h2>Improve property health</h2>

              {recommendations.map((item, index) => (
                <div className="ph-recommendation" key={index}>
                  <CheckCircle2 size={18} />
                  <span>{item}</span>
                </div>
              ))}
            </article>

            <article className="ph-panel ph-method-panel">
              <span className="estate-eyebrow">ASSESSMENT METHOD</span>
              <h2>How the score works</h2>

              <p>
                The portfolio score combines predictive maintenance,
                Water AI, occupancy and maintenance service indicators.
              </p>

              <p>
                Indicators without data are excluded from the calculation.
                The score is therefore based only on available information.
              </p>

              <p>
                Data coverage: {data.coverage}% of the total scoring weight.
              </p>

              <span className="ph-method-tag">
                <ShieldCheck size={15} /> Transparent live assessment
              </span>
            </article>
          </section>
        </>
      )}
    </div>
  );
}

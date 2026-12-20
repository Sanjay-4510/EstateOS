
import { useMemo } from "react";
import {
  Activity,
  Droplets,
  Building2,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  ArrowUpRight,
  Zap,
} from "lucide-react";

import {
  calculatePropertyHealthScore,
  type PropertyHealthInputs,
} from "../lib/propertyHealth";
import PropertyActionCentre from "./PropertyActionCentre";

type Props = {
  inputs: PropertyHealthInputs;
};

const icons = [
  Wrench,
  Droplets,
  Zap,
  Building2,
  Activity,
];

export default function PropertyHealthPanel({ inputs }: Props) {
  const result = useMemo(
    () => calculatePropertyHealthScore(inputs),
    [inputs]
  );

  const scoreColor =
    result.score >= 85
      ? "#39765b"
      : result.score >= 70
      ? "#a17b38"
      : "#b65b48";

  return (
    <section className="ph-panel">
      <div className="ph-heading">
        <div>
          <span className="ph-eyebrow">COMMUNITY INTELLIGENCE</span>
          <h2>Property Health Index</h2>
          <p>Operational intelligence across your residential community.</p>
        </div>

        <span className="ph-live">
          <span /> LIVE ANALYTICS
        </span>
      </div>

      <div className="ph-overview">
        <div className="ph-score-circle">
          <svg viewBox="0 0 160 160">
            <circle
              cx="80"
              cy="80"
              r="66"
              fill="none"
              stroke="#e9e5d8"
              strokeWidth="11"
            />
            <circle
              cx="80"
              cy="80"
              r="66"
              fill="none"
              stroke={scoreColor}
              strokeWidth="11"
              strokeLinecap="round"
              strokeDasharray={`${(result.score / 100) * 414.69} 414.69`}
              transform="rotate(-90 80 80)"
            />
          </svg>

          <div className="ph-score-value">
            <strong>{result.score}</strong>
            <span>/ 100</span>
          </div>
        </div>

        <div className="ph-score-description">
          <span className="ph-eyebrow">OVERALL CONDITION</span>
          <h3>{result.status}</h3>
          <p>
            Your community has received a grade of{" "}
            <strong>{result.grade}</strong> based on five operational
            indicators.
          </p>

          <div className="ph-grade">
            <span>Property grade</span>
            <strong>{result.grade}</strong>
          </div>

          <div className="ph-coverage-section">
            <div className="ph-coverage-heading">
              <span>Data coverage</span>
              <strong>{result.dataCoverage}%</strong>
            </div>

            <div className="ph-coverage-track">
              <div
                className="ph-coverage-fill"
                style={{
                  width: `${result.dataCoverage}%`,
                }}
              />
            </div>

            <p>
              {result.dataCoverage >= 80
                ? "Strong data coverage across property health factors."
                : result.dataCoverage >= 50
                  ? "Moderate coverage. Add more property records for better insights."
                  : "Limited coverage. More records are needed for a reliable assessment."}
            </p>
          </div>
        </div>
      </div>

      <section className="ph-explanation-section">
        <div className="ph-explanation-heading">
          <div>
            <span>HEALTH BREAKDOWN</span>
            <h3>What affects this score?</h3>
          </div>
        </div>

        <div className="ph-explanation-grid">
          {result.factors.map((factor) => (
            <div className="ph-explanation-card" key={factor.name}>
              <div className="ph-explanation-top">
                <strong>{factor.name}</strong>
                <span>
                  {factor.available
                    ? `${factor.score}/100`
                    : "No data"}
                </span>
              </div>

              <div className="ph-explanation-track">
                <div
                  className="ph-explanation-fill"
                  style={{
                    width: factor.available
                      ? `${factor.score}%`
                      : "0%",
                  }}
                />
              </div>

              <p>
                Weight: {factor.weight}%
                {!factor.available && " · Awaiting records"}
              </p>
            </div>
          ))}
        </div>
      </section>

      <PropertyActionCentre
        recommendations={result.recommendations}
      />

      <div className="ph-factor-heading">
        <h3>Intelligence Breakdown</h3>
        <span>Weighted performance</span>
      </div>

      <div className="ph-factors">
        {result.factors.map((factor, index) => {
          const Icon = icons[index];
          const isEnergyFactor = factor.name === "Energy Intelligence";
          const hasEnergyData = inputs.energyReadingCount > 0;
          const isMissingEnergyData = isEnergyFactor && !hasEnergyData;

          return (
            <div className="ph-factor" key={factor.name}>
              <div className="ph-factor-top">
                <div className="ph-factor-icon">
                  <Icon size={19} />
                </div>

                <span className={`ph-status ${factor.status.toLowerCase()}`}>
                  {factor.status}
                </span>
              </div>

              <h4>{factor.name}</h4>

              <div className="ph-factor-score">
                <strong>
                  {isMissingEnergyData ? "No data" : Math.round(factor.score)}
                </strong>
                {!isMissingEnergyData && <span>/100</span>}
              </div>

              {!isMissingEnergyData && (
                <div className="ph-progress">
                  <div
                    style={{
                      width: `${factor.score}%`,
                      background:
                        factor.score >= 80
                          ? "#39765b"
                          : factor.score >= 60
                          ? "#b08b4d"
                          : "#b65b48",
                    }}
                  />
                </div>
              )}

              <p>
                {isEnergyFactor
                  ? hasEnergyData
                    ? `${inputs.energyAnomalyCount} unusual reading(s) detected`
                    : "Add monthly energy readings"
                  : factor.explanation}
              </p>

              <span className="ph-weight">
                Weight: {factor.weight}%
              </span>
            </div>
          );
        })}
      </div>

      <div className="ph-recommendations">
        <div className="ph-recommendation-heading">
          <div>
            <span className="ph-eyebrow">INTELLIGENCE INSIGHTS</span>
            <h3>Recommended Actions</h3>
          </div>
          <ArrowUpRight size={20} />
        </div>

        {result.recommendations.map((recommendation, index) => (
          <div className="ph-recommendation" key={index}>
            {result.score < 70 ? (
              <AlertTriangle size={18} />
            ) : (
              <CheckCircle2 size={18} />
            )}
            <p>{recommendation}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

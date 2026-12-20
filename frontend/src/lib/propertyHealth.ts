
export type PropertyHealthInputs = {
  equipmentCount: number;
  highRiskEquipment: number;

  waterPredictionCount: number;
  waterAnomalyCount: number;

  energyReadingCount: number;
  energyAnomalyCount: number;

  totalUnits: number;
  occupiedUnits: number;

  totalMaintenanceTickets: number;
  resolvedMaintenanceTickets: number;
};

export type HealthFactor = {
  name: string;
  score: number;
  weight: number;
  available: boolean;
  status: "Healthy" | "Warning" | "Critical";
  explanation: string;
};

export type PropertyHealthResult = {
  score: number;
  dataCoverage: number;
  grade: string;
  status: string;
  factors: HealthFactor[];
  recommendations: string[];
};

function percentage(numerator: number, denominator: number): number {
  if (denominator <= 0) return 100;
  return Math.max(0, Math.min(100, (numerator / denominator) * 100));
}

function getStatus(score: number): HealthFactor["status"] {
  if (score >= 80) return "Healthy";
  if (score >= 60) return "Warning";
  return "Critical";
}

export function calculatePropertyHealthScore(
  input: PropertyHealthInputs
): PropertyHealthResult {
  const maintenanceScore =
    input.equipmentCount > 0
      ? percentage(
          input.equipmentCount - input.highRiskEquipment,
          input.equipmentCount
        )
      : 100;

  const waterScore =
    input.waterPredictionCount > 0
      ? percentage(
          input.waterPredictionCount - input.waterAnomalyCount,
          input.waterPredictionCount
        )
      : 100;

  const energyScore =
    input.energyReadingCount > 0
      ? percentage(
          input.energyReadingCount - input.energyAnomalyCount,
          input.energyReadingCount
        )
      : 100;

  const occupancyScore =
    percentage(input.occupiedUnits, input.totalUnits);

  const serviceScore =
    percentage(
      input.resolvedMaintenanceTickets,
      input.totalMaintenanceTickets
    );

  const scoreFactors = [
    {
      name: "Predictive Maintenance",
      score: maintenanceScore,
      weight: 0.30,
      available: input.equipmentCount > 0,
      explanation: `${input.highRiskEquipment} high-risk assets out of ${input.equipmentCount} monitored assets.`,
    },
    {
      name: "Water Intelligence",
      score: waterScore,
      weight: 0.25,
      available: input.waterPredictionCount > 0,
      explanation: `${input.waterAnomalyCount} anomalies across ${input.waterPredictionCount} recorded predictions.`,
    },
    {
      name: "Energy Intelligence",
      score: energyScore,
      weight: 0.20,
      available: input.energyReadingCount > 0,
      explanation: `${input.energyAnomalyCount} anomalies across ${input.energyReadingCount} saved readings.`,
    },
    {
      name: "Occupancy Health",
      score: occupancyScore,
      weight: 0.10,
      available: input.totalUnits > 0,
      explanation: `${input.occupiedUnits} occupied units out of ${input.totalUnits} total units.`,
    },
    {
      name: "Maintenance Services",
      score: serviceScore,
      weight: 0.15,
      available: input.totalMaintenanceTickets > 0,
      explanation: `${input.resolvedMaintenanceTickets} resolved out of ${input.totalMaintenanceTickets} maintenance tickets.`,
    },
  ];

  const availableWeight = scoreFactors
    .filter((factor) => factor.available)
    .reduce((sum, factor) => sum + factor.weight, 0);

  const overallScore =
    availableWeight > 0
      ? scoreFactors
          .filter((factor) => factor.available)
          .reduce(
            (sum, factor) => sum + factor.score * factor.weight,
            0
          ) / availableWeight
      : 0;

  const dataCoverage = availableWeight * 100;
  const score = Math.round(overallScore);
  const factors = scoreFactors.map((factor) => ({
    ...factor,
    status: getStatus(factor.score),
  }));

  const recommendations: string[] = [];

  if (maintenanceScore < 80) {
    recommendations.push(
      "Inspect high-risk equipment and schedule preventive maintenance."
    );
  }

  if (waterScore < 80) {
    recommendations.push(
      "Investigate unusual water consumption and inspect possible leaks."
    );
  }

  if (energyScore < 80) {
    recommendations.push(
      "Review recent energy anomalies and investigate unusually high consumption."
    );
  }

  if (occupancyScore < 70) {
    recommendations.push(
      "Review vacant units and investigate occupancy trends."
    );
  }

  if (serviceScore < 70) {
    recommendations.push(
      "Review pending maintenance tickets and improve resolution times."
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "Community indicators are healthy. Continue routine monitoring."
    );
  }

  return {
    score,
    dataCoverage: Math.round(dataCoverage),
    grade:
      score >= 85 ? "A" :
      score >= 70 ? "B" :
      score >= 55 ? "C" : "D",
    status:
      score >= 85 ? "Excellent" :
      score >= 70 ? "Good" :
      score >= 55 ? "Needs Attention" : "Critical",
    factors: factors.map((factor) => ({
      name: factor.name,
      score: Math.round(factor.score),
      weight: Math.round(factor.weight * 100),
      available: factor.available,
      status: factor.status,
      explanation: factor.explanation,
    })),
    recommendations,
  };
}

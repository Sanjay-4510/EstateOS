from statistics import mean, pstdev
from typing import Any


def analyze_energy_usage(
    readings: list[float],
    current_usage: float,
    threshold: float = 2.0,
) -> dict[str, Any]:
    """
    Detect unusual energy consumption using historical statistics.

    readings: Historical energy readings in kWh.
    current_usage: Current period energy usage in kWh.
    threshold: Number of standard deviations above the mean.
    """

    if not readings:
        raise ValueError("At least one historical reading is required.")

    if len(readings) < 3:
        raise ValueError("At least three historical readings are required.")

    if any(value < 0 for value in readings):
        raise ValueError("Energy readings cannot be negative.")

    if current_usage < 0:
        raise ValueError("Current usage cannot be negative.")

    if threshold <= 0:
        raise ValueError("Threshold must be greater than zero.")

    average_usage = mean(readings)
    deviation = pstdev(readings)

    difference = current_usage - average_usage

    if deviation == 0:
        anomaly_score = 0.0 if difference <= 0 else 3.0
    else:
        anomaly_score = difference / deviation

    percentage_change = (
        (difference / average_usage) * 100
        if average_usage > 0
        else 0.0
    )

    is_anomaly = (
        difference > 0
        and anomaly_score >= threshold
    )

    if is_anomaly and anomaly_score >= 3:
        risk_level = "High"
    elif is_anomaly:
        risk_level = "Moderate"
    else:
        risk_level = "Normal"

    if is_anomaly:
        explanation = (
            f"Current consumption is {percentage_change:.1f}% "
            f"above the historical average."
        )
        recommendation = (
            "Review high-load equipment, pump schedules, "
            "lighting systems and possible unnecessary usage."
        )
    else:
        explanation = (
            "Current consumption is within the configured "
            "statistical threshold."
        )
        recommendation = (
            "Continue monitoring consumption and compare "
            "future readings with the historical baseline."
        )

    return {
        "current_usage": round(current_usage, 2),
        "average_usage": round(average_usage, 2),
        "standard_deviation": round(deviation, 2),
        "percentage_change": round(percentage_change, 2),
        "anomaly_score": round(anomaly_score, 3),
        "is_anomaly": is_anomaly,
        "risk_level": risk_level,
        "explanation": explanation,
        "recommendation": recommendation,
        "model": "Statistical anomaly detection",
        "data_source": "User-provided historical readings",
    }

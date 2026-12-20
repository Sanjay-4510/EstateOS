import { useState } from "react";
import {
  CheckCircle2,
  Clock,
  ClipboardCheck,
  Circle,
} from "lucide-react";

interface PropertyActionCentreProps {
  recommendations: string[];
}

export default function PropertyActionCentre({
  recommendations,
}: PropertyActionCentreProps) {
  const [completed, setCompleted] = useState<string[]>([]);

  const actions = recommendations.map((recommendation, index) => {
    const text = recommendation.toLowerCase();

    const priority =
      text.includes("immediately") ||
      text.includes("high-risk") ||
      text.includes("critical")
        ? "Critical"
        : text.includes("anomal") ||
            text.includes("unresolved") ||
            text.includes("leakage")
          ? "High"
          : "Medium";

    return {
      id: `${index}-${recommendation}`,
      title: recommendation,
      priority,
    };
  });

  const pendingCount = actions.filter(
    (action) => !completed.includes(action.id)
  ).length;

  function toggleAction(id: string) {
    setCompleted((previous) =>
      previous.includes(id)
        ? previous.filter((item) => item !== id)
        : [...previous, id]
    );
  }

  return (
    <section className="property-action-centre">
      <div className="pac-header">
        <div>
          <span className="pac-kicker">PROPERTY OPERATIONS</span>
          <h2>Action Centre</h2>
          <p>Turn property insights into practical actions.</p>
        </div>

        <div className="pac-summary">
          <ClipboardCheck size={20} />
          <strong>{pendingCount}</strong>
          <span>Pending</span>
        </div>
      </div>

      <div className="pac-progress">
        <div className="pac-progress-heading">
          <span>Action completion</span>
          <strong>
            {actions.length === 0
              ? 0
              : Math.round(
                  (completed.length / actions.length) * 100
                )}%
          </strong>
        </div>

        <div className="pac-progress-track">
          <div
            className="pac-progress-fill"
            style={{
              width: `${
                actions.length === 0
                  ? 0
                  : (completed.length / actions.length) * 100
              }%`,
            }}
          />
        </div>
      </div>

      <div className="pac-list">
        {actions.length === 0 ? (
          <div className="pac-empty">
            <CheckCircle2 size={25} />
            <strong>No outstanding recommendations</strong>
            <p>Continue monitoring property performance.</p>
          </div>
        ) : (
          actions.map((action) => {
            const isCompleted = completed.includes(action.id);

            return (
              <div
                className={`pac-item ${isCompleted ? "pac-completed" : ""}`}
                key={action.id}
              >
                <button
                  className="pac-check"
                  onClick={() => toggleAction(action.id)}
                  aria-label={
                    isCompleted
                      ? "Mark action pending"
                      : "Mark action completed"
                  }
                >
                  {isCompleted ? (
                    <CheckCircle2 size={21} />
                  ) : (
                    <Circle size={21} />
                  )}
                </button>

                <div className="pac-item-content">
                  <strong>{action.title}</strong>
                  <span>
                    {isCompleted ? "Completed" : "Awaiting action"}
                  </span>
                </div>

                <span
                  className={`pac-priority pac-${action.priority.toLowerCase()}`}
                >
                  {action.priority}
                </span>
              </div>
            );
          })
        )}
      </div>

      <div className="pac-footer">
        <Clock size={15} />
        <span>
          Completion status is currently stored in this page session only.
        </span>
      </div>
    </section>
  );
}

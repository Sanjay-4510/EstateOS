
import { useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import BuildingModel from "./BuildingModel";
import { supabase } from "../lib/supabase";
import type { PortalRecord } from "../lib/portalRecords";
import {
  Activity,
  AlertTriangle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Droplets,
  Home,
  Layers,
  Lightbulb,
  Maximize2,
  RotateCcw,
  ShieldCheck,
  Thermometer,
  Ticket,
  Zap,
} from "lucide-react";
import { aiService } from "../services/aiService";
import "./DigitalTwin.css";

type UnitStatus = "Healthy" | "Attention" | "Maintenance";
type ViewMode = "Building" | "Floor plan" | "Interior";

type Unit = {
  id: string;
  floor: number;
  number: string;
  status: UnitStatus;
  area: number;
  resident: string;
  energy: number;
  water: number;
  health: number;
};

type WaterAlert = {
  unitId: string;
  baselineFlow: number;
  currentFlow: number;
  duration: number;
  severity: "High" | "Critical" | "Normal";
  prediction: "NORMAL" | "ANOMALY";
  riskLevel: "LOW" | "MEDIUM" | "HIGH";
  anomalyScore: number;
  threshold: number;
  model: string;
  modelVersion: string;
  explanation: string;
  recommendation: string;
  detectedAt: string;
  ticketCreated: boolean;
  resolved: boolean;
};

export type DigitalTwinTicketInput = {
  title: string;
  subtitle: string;
  status: string;
  category: "Maintenance";
  date: string;
  description: string;
};

type DigitalTwinProps = {
  records: PortalRecord[];

  onCreateTicket: (
    ticket: DigitalTwinTicketInput
  ) => Promise<{ id: string | number }>;

  onUpdateTicketStatus: (
    recordId: string | number,
    status: string
  ) => Promise<void>;
};

const statusColors: Record<UnitStatus, string> = {
  Healthy: "#8fae91",
  Attention: "#d9a34f",
  Maintenance: "#c87562",
};

const makeUnits = (totalUnits = 80): Unit[] => {
  const units: Unit[] = [];
  const safeCount = Math.min(Math.max(totalUnits, 1), 80);

  for (let index = 0; index < safeCount; index++) {
    const floor = Math.floor(index / 4) + 1;
    const apartmentIndex = (index % 4) + 1;
    const number = `${floor}${String(apartmentIndex).padStart(2, "0")}`;

    units.push({
      id: number,
      floor,
      number,
      status: "Healthy",
      area: 105,
      resident: "Vacant",
      energy: 0,
      water: 0,
      health: 100,
    });
  }

  return units;
};

const allUnits = makeUnits();

function InteriorBox({
  position,
  size,
  color,
  onClick,
}: {
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  onClick?: () => void;
}) {
  return (
    <mesh
      position={position}
      castShadow
      receiveShadow
      onClick={(event) => {
        if (onClick) {
          event.stopPropagation();
          onClick();
        }
      }}
    >
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.82} />
    </mesh>
  );
}

function RoomFurniture({
  x,
  z,
  variant,
}: {
  x: number;
  z: number;
  variant: number;
}) {
  return (
    <group position={[x, 0, z]}>
      <InteriorBox
        position={[-1.15, 0.28, -0.65]}
        size={[1.55, 0.42, 1.9]}
        color="#b7a38a"
      />

      <InteriorBox
        position={[-1.15, 0.52, -1.25]}
        size={[1.35, 0.13, 0.48]}
        color="#f0e8d9"
      />

      <InteriorBox
        position={[-2.05, 0.28, -1.2]}
        size={[0.42, 0.55, 0.45]}
        color="#896f53"
      />

      <InteriorBox
        position={[1.85, 0.85, -1.25]}
        size={[0.75, 1.7, 1.3]}
        color="#9a795a"
      />

      <InteriorBox
        position={[1.1, 0.25, 1.05]}
        size={[1.7, 0.42, 0.75]}
        color={variant % 2 === 0 ? "#829486" : "#b5a18b"}
      />

      <InteriorBox
        position={[1.1, 0.5, 1.05]}
        size={[1.55, 0.12, 0.65]}
        color="#e6dfd1"
      />

      <InteriorBox
        position={[0.1, 0.28, 1.15]}
        size={[0.75, 0.12, 0.55]}
        color="#896e51"
      />
    </group>
  );
}

function InteriorRoom({
  unit,
  selected,
  onSelect,
}: {
  unit: Unit;
  selected: boolean;
  onSelect: (unit: Unit) => void;
}) {
  const statusColor = statusColors[unit.status];

  return (
    <group>
      <InteriorBox
        position={[0, 0, 0]}
        size={[5.05, 0.18, 3.65]}
        color={selected ? "#d8c9a9" : "#d8d1c3"}
        onClick={() => onSelect(unit)}
      />

      <InteriorBox
        position={[0, 1.3, -1.78]}
        size={[5.05, 2.6, 0.16]}
        color="#eee7d9"
      />

      <InteriorBox
        position={[-2.48, 1.3, 0]}
        size={[0.16, 2.6, 3.55]}
        color="#e8dfd0"
      />

      <InteriorBox
        position={[2.48, 1.3, -0.95]}
        size={[0.16, 2.6, 1.7]}
        color="#e8dfd0"
      />

      <InteriorBox
        position={[0, 1.55, -1.68]}
        size={[1.5, 1.05, 0.07]}
        color="#8caea8"
      />

      <InteriorBox
        position={[0, 1.55, -1.61]}
        size={[0.045, 1.08, 0.04]}
        color="#f8f1e4"
      />

      <InteriorBox
        position={[2.4, 1.05, 0.85]}
        size={[0.12, 2.1, 0.12]}
        color="#947657"
      />

      <RoomFurniture x={0} z={0} variant={unit.floor} />

      <Html
        position={[0, 2.85, 0]}
        center
        distanceFactor={12}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: selected ? "#294b3d" : "#fffdf7",
            color: selected ? "#ffffff" : "#34483a",
            border: `2px solid ${statusColor}`,
            borderRadius: "7px",
            padding: "5px 10px",
            fontSize: "12px",
            fontWeight: 700,
            whiteSpace: "nowrap",
          }}
        >
          UNIT {unit.number}
        </div>
      </Html>

      {selected && (
        <mesh position={[0, 0.12, 0]}>
          <boxGeometry args={[5.12, 0.04, 3.72]} />
          <meshBasicMaterial
            color="#b18b4f"
            wireframe
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  );
}

function InteriorScene({
  units,
  selectedUnit,
  onSelectUnit,
}: {
  units: Unit[];
  selectedUnit: Unit;
  onSelectUnit: (unit: Unit) => void;
}) {
  const floorUnits = units
    .filter((unit) => unit.floor === selectedUnit.floor)
    .sort((a, b) => Number(a.number) - Number(b.number))
    .slice(0, 4);

  const positions: [number, number, number][] = [
    [-2.55, 0, -1.85],
    [2.55, 0, -1.85],
    [-2.55, 0, 1.85],
    [2.55, 0, 1.85],
  ];

  return (
    <>
      <color attach="background" args={["#e9e7dc"]} />
      <ambientLight intensity={1.5} />
      <hemisphereLight args={["#fff8e9", "#71816f", 0.8]} />
      <directionalLight position={[8, 12, 8]} intensity={2} castShadow />

      <InteriorBox
        position={[0, -0.2, 0]}
        size={[10.6, 0.25, 7.8]}
        color="#b9b2a4"
      />

      {floorUnits.map((unit, index) => (
        <group key={unit.id} position={positions[index]}>
          <InteriorRoom
            unit={unit}
            selected={selectedUnit.id === unit.id}
            onSelect={onSelectUnit}
          />
        </group>
      ))}

      <InteriorBox
        position={[0, 0.02, 0]}
        size={[0.95, 0.08, 7.65]}
        color="#b9b5a9"
      />

      <Html
        position={[0, 0.5, 0]}
        center
        distanceFactor={14}
        style={{ pointerEvents: "none" }}
      >
        <div
          style={{
            background: "#294b3d",
            color: "white",
            padding: "7px 12px",
            borderRadius: "5px",
            fontSize: "11px",
            letterSpacing: "1px",
            whiteSpace: "nowrap",
          }}
        >
          FLOOR {selectedUnit.floor} · {floorUnits.length} APARTMENTS
        </div>
      </Html>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={7}
        maxDistance={18}
        maxPolarAngle={Math.PI / 2.05}
        target={[0, 1, 0]}
      />
    </>
  );
}

export default function DigitalTwin({
  records,
  onCreateTicket,
  onUpdateTicketStatus,
}: DigitalTwinProps) {
  const [units, setUnits] = useState<Unit[]>(allUnits);
  const [selectedUnit, setSelectedUnit] = useState<Unit>(allUnits[0]);
  const [selectedFloor, setSelectedFloor] = useState<number | null>(null);
  const [view, setView] = useState<ViewMode>("Building");
  const [showDetails, setShowDetails] = useState(true);
  const [waterAlert, setWaterAlert] = useState<WaterAlert | null>(null);
  const [buildingName, setBuildingName] = useState("Registered Property");
  const [buildingCity, setBuildingCity] = useState("Location unavailable");
  const [totalApartments, setTotalApartments] = useState(0);
  const [occupiedApartments, setOccupiedApartments] = useState(0);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Database ticket state
  const [ticketRecordId, setTicketRecordId] = useState<
    string | number | null
  >(null);

  const [ticketSaving, setTicketSaving] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadBuilding = async () => {
      try {
        const { data: building, error } = await supabase
          .from("community_buildings")
          .select("id, name, city, total_units")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) throw error;
        if (!active || !building) return;

        setBuildingName(building.name || "Registered Property");
        setBuildingCity(building.city || "Location unavailable");

        const registeredCount = Number(building.total_units) || 0;

        setTotalApartments(registeredCount);
        setOccupiedApartments(0);

        // 80 illustrative units for the 20-floor 3D visualization.
        setUnits(makeUnits(80));
      } catch (error) {
        console.error("Digital Twin building loading failed:", error);
      }
    };

    void loadBuilding();

    return () => {
      active = false;
    };
  }, []);

  const maintenanceUnits = useMemo(() => {
    return units.map((unit) => {
      const unitNumber = unit.number.toLowerCase();

      const hasOpenTicket = records.some((record) => {
        const ticketText = [
          record.description ?? "",
          record.subtitle ?? "",
          record.title ?? "",
        ].join(" ").toLowerCase();

        const matchesUnit =
          ticketText.includes(`unit: ${unitNumber}`) ||
          ticketText.includes(`unit ${unitNumber}`) ||
          ticketText.includes(`water-${unitNumber}`);

        const isMaintenance =
          (record.category ?? "").toLowerCase() === "maintenance";

        const isOpen = ![
          "resolved",
          "closed",
          "completed",
        ].includes((record.status ?? "").toLowerCase());

        return matchesUnit && isMaintenance && isOpen;
      });

      return {
        ...unit,
        status: hasOpenTicket
          ? ("Maintenance" as UnitStatus)
          : unit.status,
        health: hasOpenTicket
          ? Math.min(unit.health, 48)
          : unit.health,
      };
    });
  }, [units, records]);

  const floorUnits = useMemo(
    () =>
      maintenanceUnits.filter(
        (unit) => unit.floor === selectedUnit.floor
      ),
    [maintenanceUnits, selectedUnit.floor]
  );

  const displayedSelectedUnit =
    maintenanceUnits.find(
      (unit) => unit.id === selectedUnit.id
    ) ?? selectedUnit;

  const chooseFloor = (floor: number | null) => {
    setSelectedFloor(floor);

    if (floor !== null) {
      const firstUnit = maintenanceUnits.find(
        (unit) => unit.floor === floor
      );

      if (firstUnit) {
        setSelectedUnit(firstUnit);
      }
    }
  };

  const selectModelUnit = (modelUnit: {
    id: string;
    floor: number;
    number: string;
    status: UnitStatus;
  }) => {
    const matchingUnit = maintenanceUnits.find(
      (unit) => unit.id === modelUnit.id
    );

    if (!matchingUnit) return;

    setSelectedUnit(matchingUnit);
    setSelectedFloor(matchingUnit.floor);
  };

  const resetView = () => {
    setSelectedFloor(null);
    setSelectedUnit(units[0]);
    setView("Building");
  };

  const changeView = (nextView: ViewMode) => {
    if (nextView === "Building") {
      setSelectedFloor(null);
      setView("Building");
      return;
    }

    if (nextView === "Floor plan") {
      if (selectedFloor === null) {
        setSelectedFloor(selectedUnit.floor);
      }

      setView("Floor plan");
      return;
    }

    if (nextView === "Interior") {
      if (selectedFloor === null) {
        setSelectedFloor(selectedUnit.floor);
      }

      setView("Interior");
    }
  };

  // Send synthetic sensor readings to the trained ML model.
  const simulateWaterAnomaly = async () => {
    if (aiLoading || ticketSaving) return;

    setAiLoading(true);
    setAiError(null);
    setTicketError(null);
    setTicketRecordId(null);
    setWaterAlert(null);

    try {
    const affectedUnit =
      units.find((unit) => unit.id === "203") ?? units[0];

      if (!affectedUnit) {
      throw new Error("No apartments are available to simulate.");
      }

      const baselineFlow = 0.42;

      const sensorReading = {
        apartment_id: `UNIT-${affectedUnit.number}`,
        flow_rate: 2.4,
        hour: 2,
        daily_consumption: 650,
        flow_change: 1.7,
      };

      // Actual API request to the trained Isolation Forest model.
      const result = await aiService.predictWaterAnomaly(
        sensorReading
      );

      const anomalyDetected = result.is_anomaly;

      const updatedUnit: Unit = {
        ...affectedUnit,
        status: anomalyDetected ? "Attention" : "Healthy",
        health: anomalyDetected ? 58 : 92,
      };

      setUnits((previous) =>
        previous.map((unit) =>
          unit.id === affectedUnit.id ? updatedUnit : unit
        )
      );

      setSelectedUnit(updatedUnit);
      setSelectedFloor(updatedUnit.floor);
      setView("Building");

      setWaterAlert({
        unitId: affectedUnit.id,
        baselineFlow,
        currentFlow: sensorReading.flow_rate,
        duration: 12,

        severity:
          result.risk_level === "HIGH"
            ? "Critical"
            : result.risk_level === "MEDIUM"
              ? "High"
              : "Normal",

        prediction: result.prediction,
        riskLevel: result.risk_level,
        anomalyScore: result.anomaly_score,
        threshold: result.threshold,
        model: result.model,
        modelVersion: result.model_version,

        explanation: result.explanation.join(" "),

        recommendation: anomalyDetected
          ? "The ML model flagged this reading. Inspect the apartment water inlet, bathroom connections and nearby pipe joints. Verify the sensor reading before taking corrective action."
          : "The ML model did not classify this reading as anomalous. Continue monitoring water consumption and investigate if unusual readings persist.",

        detectedAt: new Date().toLocaleTimeString(),
        ticketCreated: false,
        resolved: false,
      });
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "Unable to communicate with the AI service."
      );
    } finally {
      setAiLoading(false);
    }
  };

  // Create and persist the maintenance ticket in Supabase.
  const createMaintenanceTicket = async () => {
    if (
      !waterAlert ||
      waterAlert.ticketCreated ||
      waterAlert.prediction !== "ANOMALY" ||
      ticketSaving
    ) {
      return;
    }

    setTicketSaving(true);
    setTicketError(null);

    const ticketId = `WATER-${waterAlert.unitId}-001`;

    try {
      const saved = await onCreateTicket({
        title: `Unusual water flow · ${ticketId}`,
        subtitle: `${buildingName} · Unit ${waterAlert.unitId} · ${waterAlert.riskLevel} risk`,
        status: "New",
        category: "Maintenance",
        date: new Date().toISOString().slice(0, 10),

        description: [
          `Ticket ID: ${ticketId}`,
          `Unit: ${waterAlert.unitId}`,
          "Issue: Unusual water flow",
          `Detected flow: ${waterAlert.currentFlow} L/min`,
          `Normal baseline: ${waterAlert.baselineFlow} L/min`,
          `Risk level: ${waterAlert.riskLevel}`,
          `ML model: ${waterAlert.model} · ${waterAlert.modelVersion}`,
          `Model explanation: ${waterAlert.explanation}`,
          `Recommended action: ${waterAlert.recommendation}`,
        ].join("\n"),
      });

      setTicketRecordId(saved.id);

      setWaterAlert((current) =>
        current
          ? { ...current, ticketCreated: true }
          : current
      );
    } catch (error) {
      setTicketError(
        error instanceof Error
          ? error.message
          : "Could not save the maintenance ticket."
      );
    } finally {
      setTicketSaving(false);
    }
  };

  // Update the same Supabase record when the issue is resolved.
  const resolveWaterAlert = async () => {
    if (
      !waterAlert ||
      !waterAlert.ticketCreated ||
      ticketRecordId === null ||
      ticketSaving
    ) {
      return;
    }

    setTicketSaving(true);
    setTicketError(null);

    try {
      await onUpdateTicketStatus(ticketRecordId, "Resolved");

      setWaterAlert((current) =>
        current ? { ...current, resolved: true } : current
      );

      setUnits((previous) =>
        previous.map((unit) =>
          unit.id === waterAlert.unitId
            ? {
                ...unit,
                status: "Healthy",
                health: 92,
              }
            : unit
        )
      );

      setSelectedUnit((current) =>
        current.id === waterAlert.unitId
            ? {
                ...current,
                status: "Healthy",
                health: 92,
              }
            : current
      );
    } catch (error) {
      setTicketError(
        error instanceof Error
          ? error.message
          : "Could not resolve the maintenance ticket."
      );
    } finally {
      setTicketSaving(false);
    }
  };

  const resetWaterSimulation = () => {
    const resetUnits = units.map((unit) =>
      unit.id === waterAlert?.unitId
        ? { ...unit, status: "Healthy" as UnitStatus, health: 100 }
        : unit
    );

    setWaterAlert(null);
    setAiError(null);
    setTicketError(null);
    setTicketRecordId(null);
    setTicketSaving(false);
    setAiLoading(false);

    setUnits(resetUnits);
    setSelectedUnit(resetUnits[0] ?? allUnits[0]);
    setSelectedFloor(null);
    setView("Building");
  };

  return (
    <div className="dt-page">
      <div className="dt-heading">
        <div>
          <div className="dt-eyebrow">
            ESTATEOS INTELLIGENCE / SPATIAL SYSTEM
          </div>
          <h1>Digital Twin</h1>
          <p>
            Explore the building, inspect floors and monitor infrastructure
            intelligence.
          </p>
        </div>

        <div className="dt-live">
          <span className="dt-live-dot" />
          MODEL ONLINE
        </div>
      </div>

      <div className="dt-overview">
        <div className="dt-stat">
          <span className="dt-stat-icon">
            <Building2 size={18} />
          </span>
          <div>
            <small>Registered units</small>
            <strong>{totalApartments}</strong>
            <span>20-floor illustrative Digital Twin layout</span>
          </div>
        </div>

        <div className="dt-stat">
          <span className="dt-stat-icon">
            <Home size={18} />
          </span>
          <div>
            <small>Occupied apartments</small>
            <strong>
              {occupiedApartments}
              <em>/{totalApartments}</em>
            </strong>
            <span>Registered resident records</span>
          </div>
        </div>

        <div className="dt-stat">
          <span className="dt-stat-icon">
            <Activity size={18} />
          </span>
          <div>
            <small>Needs attention</small>
            <strong>
              {maintenanceUnits.filter(
                (unit) =>
                  unit.status === "Attention" ||
                  unit.status === "Maintenance"
              ).length}
            </strong>
            <span>Review recommended</span>
          </div>
        </div>

        <div className="dt-stat">
          <span className="dt-stat-icon">
            <Zap size={18} />
          </span>
          <div>
            <small>Energy today</small>
            <strong>
              4.8 <em>MWh</em>
            </strong>
            <span>Illustrative sensor data</span>
          </div>
        </div>
      </div>

      <div className="dt-workspace">
        <section className="dt-model-panel">
          <div className="dt-panel-header">
            <div>
              <span className="dt-section-label">
                SPATIAL VIEWER
              </span>
              <h2>
                {buildingName}
                <span> · {buildingCity}</span>
              </h2>
            </div>

            <div className="dt-view-switch">
              <button
                className={view === "Building" ? "active" : ""}
                onClick={() => changeView("Building")}
              >
                <Building2 size={15} /> Building
              </button>

              <button
                className={view === "Floor plan" ? "active" : ""}
                onClick={() => changeView("Floor plan")}
              >
                <Layers size={15} /> Floor
              </button>

              <button
                className={view === "Interior" ? "active" : ""}
                onClick={() => changeView("Interior")}
              >
                <Home size={15} /> Interior
              </button>
            </div>
          </div>

          <div className="dt-canvas-wrap">
            <div className="dt-canvas-hint">
              <span>
                <RotateCcw size={13} /> DRAG TO ROTATE
              </span>
              <span>
                <Maximize2 size={13} /> SCROLL TO ZOOM
              </span>
            </div>

            <Canvas
              shadows
              camera={{
                position:
                  view === "Interior"
                    ? [11, 10, 13]
                    : [14, 11, 17],
                fov: 38,
              }}
              dpr={[1, 1.5]}
            >
              {view === "Interior" ? (
                <InteriorScene
                  units={maintenanceUnits}
                  selectedUnit={selectedUnit}
                  onSelectUnit={setSelectedUnit}
                />
              ) : (
                <BuildingModel
                  units={maintenanceUnits}
                  selectedUnitId={selectedUnit.id}
                  selectedFloor={selectedFloor}
                  onSelectUnit={selectModelUnit}
                />
              )}
            </Canvas>

            <div className="dt-canvas-footer">
              <span>
                <i className="dt-dot healthy" /> Healthy
              </span>
              <span>
                <i className="dt-dot attention" /> Attention
              </span>
              <span>
                <i className="dt-dot maintenance" /> Maintenance
              </span>

              <button onClick={resetView}>
                <RotateCcw size={13} /> Reset view
              </button>
            </div>
          </div>

          <div className="dt-floor-selector">
            <div className="dt-floor-label">
              <span className="dt-section-label">SELECT FLOOR</span>
              <span>
                {view === "Interior"
                  ? `Interior inspection · Floor ${selectedUnit.floor}`
                  : selectedFloor === null
                    ? "All floors visible"
                    : `Floor ${selectedFloor} selected`}
              </span>
            </div>

            <div className="dt-floor-buttons">
              <button
                className={selectedFloor === null ? "active" : ""}
                onClick={() => chooseFloor(null)}
              >
                All
              </button>

              {Array.from({ length: 20 }, (_, index) => 20 - index).map((floor) => (
                <button
                  key={floor}
                  className={selectedFloor === floor ? "active" : ""}
                  onClick={() => chooseFloor(floor)}
                >
                  F{floor}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="dt-inspector">
          <div className="dt-inspector-heading">
            <div>
              <span className="dt-section-label">ASSET INSPECTOR</span>
              <h2>Unit {displayedSelectedUnit.number}</h2>
            </div>

            <button
              className="dt-collapse"
              onClick={() => setShowDetails(!showDetails)}
              aria-label="Toggle unit details"
            >
              <ChevronDown size={17} />
            </button>
          </div>

          <div
            className={`dt-unit-status ${displayedSelectedUnit.status.toLowerCase()}`}
          >
            <span />
            {displayedSelectedUnit.status} condition
          </div>

          {showDetails && (
            <>
              <div className="dt-unit-visual">
                <div className="dt-unit-visual-top">
                  <span>RESIDENTIAL ASSET</span>
                  <span>#{displayedSelectedUnit.number}</span>
                </div>
                <Building2 size={45} strokeWidth={1.1} />
                <strong>{displayedSelectedUnit.area} m²</strong>
                <span>Floor {displayedSelectedUnit.floor} · Apartment</span>
              </div>

              <div className="dt-detail-grid">
                <div>
                  <small>Property health</small>
                  <strong>
                    {displayedSelectedUnit.health}<em>/100</em>
                  </strong>
                </div>
                <div>
                  <small>Energy usage</small>
                  <strong>
                    {displayedSelectedUnit.energy}<em> kWh</em>
                  </strong>
                </div>
                <div>
                  <small>Water usage</small>
                  <strong>
                    {displayedSelectedUnit.water.toFixed(1)}<em> kL</em>
                  </strong>
                </div>
                <div>
                  <small>Occupancy</small>
                  <strong className="dt-occupancy">
                    {displayedSelectedUnit.resident === "Vacant"
                      ? "Vacant"
                      : "Occupied"}
                  </strong>
                </div>
              </div>

              <div className="dt-inspector-divider" />

              <div className="dt-resident">
                <span className="dt-section-label">OCCUPANCY RECORD</span>
                <strong>{displayedSelectedUnit.resident}</strong>
                <small>
                  Unit {displayedSelectedUnit.number} · {buildingName}
                </small>
              </div>

              <div className="dt-inspector-divider" />

              <div className="dt-unit-actions">
                <span className="dt-section-label">
                  FLOOR {displayedSelectedUnit.floor} · OTHER UNITS
                </span>

                {floorUnits.map((unit) => (
                  <button
                    key={unit.id}
                    className={
                      selectedUnit.id === unit.id ? "selected" : ""
                    }
                    onClick={() => setSelectedUnit(unit)}
                  >
                    <span
                      className="dt-unit-action-dot"
                      style={{ background: statusColors[unit.status] }}
                    />
                    Unit {unit.number}
                    <span className="dt-action-status">
                      {unit.status}
                    </span>
                    <ChevronRight size={14} />
                  </button>
                ))}
              </div>
            </>
          )}
        </aside>
      </div>

      <section className="dt-systems">
        <div className="dt-systems-heading">
          <div>
            <span className="dt-section-label">BUILDING SYSTEMS</span>
            <h2>Infrastructure overview</h2>
          </div>
          <span className="dt-demo-label">DEMO SENSOR DATA</span>
        </div>

        <div className="dt-system-grid">
          <div className="dt-system-card">
            <span><Zap size={18} /></span>
            <div>
              <small>Electrical network</small>
              <strong>Stable</strong>
              <em>Load within expected range</em>
            </div>
            <i className="dt-system-indicator healthy" />
          </div>

          <div className="dt-system-card">
            <span><Droplets size={18} /></span>
            <div>
              <small>Water network</small>
              <strong>
                {waterAlert && !waterAlert.resolved
                  ? waterAlert.prediction === "ANOMALY"
                    ? "Anomaly detected"
                    : "Normal"
                  : waterAlert?.resolved
                    ? "Resolved"
                    : "Monitoring"}
              </strong>
              <em>
                {waterAlert && !waterAlert.resolved
                  ? `Unit ${waterAlert.unitId} · ${waterAlert.riskLevel} risk`
                  : waterAlert?.resolved
                    ? "Simulated issue resolved"
                    : "Consumption tracking active"}
              </em>
            </div>
            <i
              className={`dt-system-indicator ${
                waterAlert &&
                !waterAlert.resolved &&
                waterAlert.prediction === "ANOMALY"
                  ? "attention"
                  : "healthy"
              }`}
            />
          </div>

          <div className="dt-system-card">
            <span><Thermometer size={18} /></span>
            <div>
              <small>Climate system</small>
              <strong>24.5°C</strong>
              <em>Common area temperature</em>
            </div>
            <i className="dt-system-indicator healthy" />
          </div>

          <div className="dt-system-card">
            <span><Lightbulb size={18} /></span>
            <div>
              <small>Common lighting</small>
              <strong>Operational</strong>
              <em>Scheduled lighting active</em>
            </div>
            <i className="dt-system-indicator healthy" />
          </div>
        </div>
      </section>

      {/* WATER INTELLIGENCE */}
      <section className="dt-ai-panel">
        <div className="dt-ai-header">
          <div>
            <span className="dt-section-label">
              ESTATEOS INTELLIGENCE
            </span>
            <h2>Water anomaly detection</h2>
            <p>
              Analyse water-flow behaviour using a trained
              machine learning model.
            </p>
          </div>

          <div className="dt-ai-badge">
            <Activity size={15} />
            ISOLATION FOREST ML
          </div>
        </div>

        <div className="dt-ai-action">
          <div>
            <Droplets size={23} />
            <div>
              <strong>AI water intelligence</strong>
              <span>
                Send a synthetic sensor reading to the trained model for analysis.
              </span>
            </div>
          </div>

          <button
            onClick={simulateWaterAnomaly}
            disabled={aiLoading || ticketSaving}
          >
            <Activity size={16} />
            {aiLoading ? "Analysing with AI..." : "Run AI detection"}
          </button>
        </div>

        {aiError && (
          <div className="dt-ai-ticket-created">
            <AlertTriangle size={17} />
            <span>AI service error: {aiError}</span>
          </div>
        )}

        {ticketError && (
          <div className="dt-ai-ticket-created">
            <AlertTriangle size={17} />
            <span>Maintenance ticket error: {ticketError}</span>
          </div>
        )}

        {waterAlert ? (
          <div className="dt-ai-result">
            <div className="dt-ai-result-heading">
              <div>
                <span className="dt-ai-alert-label">
                  <span />
                  {waterAlert.resolved
                    ? "Issue resolved"
                    : waterAlert.prediction === "ANOMALY"
                      ? `${waterAlert.riskLevel} AI anomaly detected`
                      : "AI analysis: Normal"}
                </span>

                <h3>
                  {waterAlert.resolved
                    ? "Water alert closed"
                    : waterAlert.prediction === "ANOMALY"
                      ? `Unusual water flow · Unit ${waterAlert.unitId}`
                      : `No anomaly detected · Unit ${waterAlert.unitId}`}
                </h3>

                <small>Event time: {waterAlert.detectedAt}</small>
                <small>
                  Model: {waterAlert.model} · Version {waterAlert.modelVersion}
                </small>
              </div>

              <span className="dt-ai-unit-tag">
                FLOOR 2
              </span>
            </div>

            <div className="dt-ai-metrics">
              <div>
                <small>Normal baseline</small>
                <strong>
                  {waterAlert.baselineFlow} <em>L/min</em>
                </strong>
              </div>

              <div>
                <small>Detected flow</small>
                <strong className="dt-ai-danger">
                  {waterAlert.currentFlow} <em>L/min</em>
                </strong>
              </div>

              <div>
                <small>Duration</small>
                <strong>
                  {waterAlert.duration} <em>min</em>
                </strong>
              </div>

              <div>
                <small>Flow increase</small>
                <strong className="dt-ai-danger">
                  {(
                    (waterAlert.currentFlow / waterAlert.baselineFlow - 1) *
                    100
                  ).toFixed(0)}%
                </strong>
              </div>

              <div>
                <small>ML anomaly score</small>
                <strong>{waterAlert.anomalyScore.toFixed(4)}</strong>
              </div>

              <div>
                <small>Model threshold</small>
                <strong>{waterAlert.threshold.toFixed(4)}</strong>
              </div>
            </div>

            <div className="dt-ai-explanation">
              <Lightbulb size={20} />
              <div>
                <strong>Model explanation</strong>
                <p>{waterAlert.explanation}</p>
              </div>
            </div>

            <div className="dt-ai-recommendation">
              <ShieldCheck size={20} />
              <div>
                <strong>Recommended action</strong>
                <p>{waterAlert.recommendation}</p>
              </div>
            </div>

            {waterAlert.prediction === "ANOMALY" && (
              <div className="dt-ai-ticket">
                <div className="dt-ai-ticket-icon">
                  {waterAlert.ticketCreated ? (
                    <CheckCircle2 size={20} />
                  ) : (
                    <Ticket size={20} />
                  )}
                </div>

                <div>
                  <strong>
                    {waterAlert.ticketCreated
                      ? "Maintenance ticket created"
                      : "Maintenance workflow"}
                  </strong>

                  <span>
                    {waterAlert.ticketCreated
                      ? `Saved ticket · ${ticketRecordId ?? `WATER-${waterAlert.unitId}-001`}`
                      : "Create a maintenance ticket for the affected apartment."}
                  </span>
                </div>

                {!waterAlert.ticketCreated &&
                  !waterAlert.resolved && (
                    <button
                      onClick={createMaintenanceTicket}
                      disabled={ticketSaving}
                    >
                      {ticketSaving ? "Saving..." : "Create ticket"}
                    </button>
                  )}
              </div>
            )}

            {waterAlert.ticketCreated && !waterAlert.resolved && (
              <div className="dt-ai-ticket-created">
                <AlertTriangle size={17} />
                <span>
                  Ticket is saved. A maintenance inspection is required.
                </span>
              </div>
            )}

            {waterAlert.resolved && (
              <div className="dt-ai-resolved">
                <CheckCircle2 size={17} />
                <span>
                  The maintenance ticket has been marked as resolved.
                </span>
              </div>
            )}

            <div className="dt-ai-footer">
              <span>
                SYNTHETIC SENSOR INPUT · ISOLATION FOREST ML MODEL
              </span>

              <div>
                {waterAlert.ticketCreated && !waterAlert.resolved && (
                  <button
                    onClick={resolveWaterAlert}
                    disabled={ticketSaving}
                  >
                    <CheckCircle2 size={13} />
                    {ticketSaving ? "Updating..." : "Resolve issue"}
                  </button>
                )}

                <button
                  onClick={resetWaterSimulation}
                  disabled={ticketSaving}
                >
                  <RotateCcw size={13} />
                  Reset simulation
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="dt-ai-empty">
            <ShieldCheck size={25} />
            <div>
              <strong>
                {aiLoading
                  ? "Analysing sensor data..."
                  : "No active AI analysis"}
              </strong>
              <span>
                {aiLoading
                  ? "Waiting for the trained model response."
                  : "Run AI detection to analyse a water sensor reading."}
              </span>
            </div>
          </div>
        )}

        <div className="dt-ai-disclaimer">
          This demonstration sends synthetic sensor readings to the
          trained Isolation Forest model through the local FastAPI
          service. Predictions are model-generated; explanations and
          maintenance recommendations use rule-based logic. This does
          not confirm a real water leak.
        </div>
      </section>

      <div className="dt-disclaimer">
        <Activity size={15} />
        <span>
          Building conditions and sensor readings are simulated
          demonstration data. Interior geometry is a prototype layout,
          not an architectural or construction-accurate floor plan.
        </span>
      </div>
    </div>
  );
}

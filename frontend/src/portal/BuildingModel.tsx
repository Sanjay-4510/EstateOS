
import {
  useEffect,
  useMemo,
  useRef,
  type ComponentRef,
} from "react";
import { OrbitControls, useGLTF } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { Box3, Vector3 } from "three";

export type BuildingUnit = {
  id: string;
  floor: number;
  number: string;
  status: "Healthy" | "Attention" | "Maintenance";
};

type BuildingModelProps = {
  units: BuildingUnit[];
  selectedUnitId: string;
  selectedFloor: number | null;
  onSelectUnit: (unit: BuildingUnit) => void;
};

const STATUS_COLORS = {
  Healthy: "#80a184",
  Attention: "#e2aa50",
  Maintenance: "#c87562",
};

function ApartmentMarkers({
  units,
  selectedUnitId,
  selectedFloor,
  onSelectUnit,
  width,
  height,
  depth,
}: BuildingModelProps & {
  width: number;
  height: number;
  depth: number;
}) {
  const totalFloors = 20;
  const floorHeight = height / totalFloors;
  const frontZ = depth / 2 + 0.045;

  return (
    <group>
      {/* Subtle selected-floor highlight */}
      {selectedFloor !== null && (
        <mesh
          position={[
            0,
            (selectedFloor - 0.5) * floorHeight,
            frontZ,
          ]}
          renderOrder={3}
        >
          <planeGeometry args={[width * 0.96, floorHeight * 0.9]} />
          <meshBasicMaterial
            color="#d9b36e"
            transparent
            opacity={0.12}
            depthWrite={false}
            side={2}
          />
        </mesh>
      )}

      {units.map((unit) => {
        const floor = unit.floor;

        if (floor < 1 || floor > totalFloors) return null;

        const apartmentNumber = Number(unit.number);
        const apartmentIndex = apartmentNumber % 10 - 1;

        if (apartmentIndex < 0 || apartmentIndex > 3) {
          return null;
        }

        const x = (apartmentIndex - 1.5) * width * 0.205;
        const y = (floor - 0.5) * floorHeight;
        const selected = unit.id === selectedUnitId;

        return (
          <group
            key={unit.id}
            position={[x, y, frontZ + 0.025]}
            onClick={(event) => {
              event.stopPropagation();
              onSelectUnit(unit);
            }}
          >
            {/* Invisible but clickable apartment area */}
            <mesh>
              <planeGeometry
                args={[width * 0.19, floorHeight * 0.76]}
              />
              <meshBasicMaterial
                transparent
                opacity={0}
                depthWrite={false}
                side={2}
              />
            </mesh>

            {/* Small status indicator instead of large green dot */}
            <mesh position={[0, 0, 0.012]}>
              <circleGeometry
                args={[width * 0.009, 20]}
              />
              <meshBasicMaterial
                color={STATUS_COLORS[unit.status]}
                depthTest={false}
              />
            </mesh>

            {/* Selected apartment indicator */}
            {selected && (
              <mesh position={[0, 0, 0.016]}>
                <ringGeometry
                  args={[
                    width * 0.013,
                    width * 0.019,
                    32,
                  ]}
                />
                <meshBasicMaterial
                  color="#d9b36e"
                  depthTest={false}
                />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

export default function BuildingModel({
  units,
  selectedUnitId,
  selectedFloor,
  onSelectUnit,
}: BuildingModelProps) {
  const { scene } = useGLTF("/models/apartment.glb");
  const { camera } = useThree();
  const controlsRef = useRef<ComponentRef<typeof OrbitControls> | null>(null);

  const model = useMemo(() => {
    const cloned = scene.clone(true);

    cloned.traverse((object) => {
      object.castShadow = true;
      object.receiveShadow = true;
    });

    const bounds = new Box3().setFromObject(cloned);
    const size = bounds.getSize(new Vector3());
    const center = bounds.getCenter(new Vector3());

    // Scale the model to a predictable display width.
    const horizontalSize = Math.max(size.x, size.z, 0.01);
    const scale = 12 / horizontalSize;

    return {
      scene: cloned,
      center,
      size,
      scale,
      width: size.x,
      height: size.y,
      depth: size.z,
    };
  }, [scene]);

  const displayHeight = model.height * model.scale;
  const displayWidth = model.width * model.scale;

  useEffect(() => {
    const totalFloors = 20;

    const focusY =
      selectedFloor !== null
        ? ((selectedFloor - 0.5) / totalFloors) * displayHeight
        : displayHeight / 2;

    const target = new Vector3(0, focusY, 0);

    if (selectedFloor !== null) {
      camera.position.set(
        displayWidth * 1.15,
        focusY + displayHeight * 0.12,
        displayWidth * 1.65
      );
    } else {
      camera.position.set(
        displayWidth * 1.65,
        displayHeight * 0.85,
        displayWidth * 2.15
      );
    }

    camera.lookAt(target);

    if (controlsRef.current) {
      controlsRef.current.target.copy(target);
      controlsRef.current.update();
    }

    camera.updateProjectionMatrix();
  }, [camera, displayHeight, displayWidth, selectedFloor]);

  return (
    <>
      <color attach="background" args={["#e9e8df"]} />
      <fog attach="fog" args={["#e9e8df", 45, 100]} />

      <ambientLight intensity={1.35} />
      <hemisphereLight
        args={["#fff8e9", "#74816e", 0.85]}
      />

      <directionalLight
        position={[14, 25, 18]}
        intensity={2.1}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />

      <directionalLight
        position={[-12, 12, -8]}
        intensity={0.55}
      />

      {/* Ground */}
      <mesh
        position={[0, -0.18, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[70, 70]} />
        <meshStandardMaterial
          color="#dcd9ce"
          roughness={0.95}
        />
      </mesh>

      {/* Centre the actual GLB at ground level */}
      <group
        position={[
          -model.center.x * model.scale,
          -model.center.y * model.scale +
            (model.height * model.scale) / 2,
          -model.center.z * model.scale,
        ]}
        scale={model.scale}
      >
        <primitive object={model.scene} dispose={null} />

        {/* Clickable apartment overlays */}
        <ApartmentMarkers
          units={units}
          selectedUnitId={selectedUnitId}
          selectedFloor={selectedFloor}
          onSelectUnit={onSelectUnit}
          width={model.width}
          height={model.height}
          depth={model.depth}
        />
      </group>

      <OrbitControls
        ref={controlsRef}
        makeDefault
        target={[0, displayHeight / 2, 0]}
        enableDamping
        dampingFactor={0.075}
        minDistance={displayWidth * 0.35}
        maxDistance={displayHeight * 3}
        maxPolarAngle={Math.PI / 2.02}
        minPolarAngle={0.08}
        enablePan
      />
    </>
  );
}

useGLTF.preload("/models/apartment.glb");

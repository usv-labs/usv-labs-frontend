import { OrbitControls } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { BasePlate } from "@/components/campus/base-plate";
import { BuildingPart } from "@/components/campus/building-part";
import { CampusBuilding } from "@/components/campus/campus-building";
import { readPalette, shade } from "@/components/campus/campus-palette";
import {
  CAMERA_START,
  CAMERA_TARGET,
  FitCamera,
} from "@/components/campus/fit-camera";
import type { Building } from "@/components/campus/map-geometry";
import { OTHER_BUILDINGS } from "@/components/campus/other-buildings";
import { Trees } from "@/components/campus/trees";
import { Turntable } from "@/components/campus/turntable";
import { BUILDINGS } from "@/components/campus/university-buildings";
import { useFacade } from "@/components/campus/use-facade";
import { cn } from "@/lib/utils";

/**
 * Interactive 3D map of the USV campus (landing page). Client-only: it is
 * loaded on demand by `CampusView`, which holds the "use client" boundary.
 */
export function CampusScene({ className }: { className?: string }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const [palette] = useState(readPalette);
  const facade = useFacade(palette);
  const [hovered, setHovered] = useState<string | null>(null);
  // on touch screens dragging would trap the page scroll, so the model
  // only turns by itself there; buildings can still be tapped
  const [touch] = useState(
    () => window.matchMedia("(pointer: coarse)").matches,
  );

  function openBuilding(building: Building) {
    if (building.hasLabs) router.push("/labs");
  }

  const hoveredBuilding = BUILDINGS.find((b) => b.id === hovered);

  return (
    <div
      className={cn(
        "relative",
        hoveredBuilding?.hasLabs && "cursor-pointer",
        className,
      )}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: CAMERA_START.toArray(), fov: 32 }}
        onPointerMissed={() => setHovered(null)}
        aria-label="Hartă 3D a campusului USV"
      >
        {/* late-afternoon light: warm sun, pink sky, violet shadows */}
        <ambientLight intensity={0.35} />
        <hemisphereLight args={["#ffc4dd", "#3b3f74", 0.9]} />
        <directionalLight
          position={[-9, 11, 7]}
          color="#ffcf9e"
          intensity={2.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0005}
        >
          <orthographicCamera
            attach="shadow-camera"
            args={[-14, 14, 14, -14]}
          />
        </directionalLight>

        <FitCamera />
        <Turntable spinning={!reduceMotion && !hovered}>
          <group position={[0, -0.6, 0]}>
            <BasePlate palette={palette} />
            <Trees palette={palette} />
            {OTHER_BUILDINGS.map((footprint, index) => (
              <BuildingPart
                key={index}
                footprint={footprint}
                facade={facade}
                wall={palette.other}
                roof={shade(palette.other, 0.8)}
                litWindow={palette.litWindow}
                glow={false}
              />
            ))}
            {BUILDINGS.map((building, index) => (
              <CampusBuilding
                key={building.id}
                building={building}
                wallColor={palette.walls[index % palette.walls.length]}
                palette={palette}
                facade={facade}
                active={hovered === building.id}
                onHover={setHovered}
                onOpen={openBuilding}
              />
            ))}
          </group>
        </Turntable>

        {!touch && (
          <OrbitControls
            makeDefault
            target={CAMERA_TARGET.toArray()}
            enablePan={false}
            minDistance={10}
            maxDistance={38}
            minPolarAngle={0.35}
            maxPolarAngle={1.2}
            enableDamping
          />
        )}
      </Canvas>

      {/* name of the building under the pointer */}
      {hoveredBuilding && (
        <p className="pointer-events-none absolute top-7 right-8 rounded-full bg-white px-3 py-1 text-sm font-bold text-ink shadow-md">
          {hoveredBuilding.name}
          {hoveredBuilding.hasLabs && (
            <span className="ml-1.5 font-normal text-brand">
              · vezi laboratoarele
            </span>
          )}
        </p>
      )}
    </div>
  );
}

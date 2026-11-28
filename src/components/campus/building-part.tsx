import { useMemo } from "react";

import type { Footprint } from "@/components/campus/map-geometry";
import { BASE_THICKNESS } from "@/components/campus/scene-constants";
import { toShape } from "@/components/campus/to-shape";
import type { Facade } from "@/components/campus/use-facade";

/** One part of a building: its outline pushed up, windows on the walls. */
export function BuildingPart({
  footprint,
  facade,
  wall,
  roof,
  litWindow,
  glow = true,
}: {
  footprint: Footprint;
  facade: Facade;
  wall: string;
  roof: string;
  litWindow: string;
  /** Lit windows shine (off for the grey, non-university buildings). */
  glow?: boolean;
}) {
  const shape = useMemo(
    () => toShape(footprint.outline, footprint.holes),
    [footprint],
  );

  return (
    <mesh
      position={[0, BASE_THICKNESS, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      castShadow
      receiveShadow
    >
      <extrudeGeometry
        args={[shape, { depth: footprint.height, bevelEnabled: false }]}
      />
      {/* extrude groups: 0 = roof and floor, 1 = walls */}
      <meshStandardMaterial attach="material-0" color={roof} roughness={0.9} />
      <meshStandardMaterial
        attach="material-1"
        map={facade.map}
        emissiveMap={glow ? facade.glow : null}
        emissive={glow ? litWindow : "#000000"}
        emissiveIntensity={0.9}
        color={wall}
        roughness={0.8}
      />
    </mesh>
  );
}

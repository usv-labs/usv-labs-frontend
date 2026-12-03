import { useMemo } from "react";

import { BASE_OUTLINE } from "@/components/campus/campus-grounds";
import type { Palette } from "@/components/campus/campus-palette";
import { BASE_THICKNESS } from "@/components/campus/scene-constants";
import { toShape } from "@/components/campus/to-shape";
import { useGroundTexture } from "@/components/campus/use-ground-texture";

/** The plate the campus stands on, with the map painted on top. */
export function BasePlate({ palette }: { palette: Palette }) {
  const ground = useGroundTexture(palette);
  const shape = useMemo(() => toShape(BASE_OUTLINE), []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <extrudeGeometry
        args={[shape, { depth: BASE_THICKNESS, bevelEnabled: false }]}
      />
      {/* extrude groups: 0 = top and bottom, 1 = sides */}
      <meshStandardMaterial attach="material-0" map={ground} roughness={0.95} />
      <meshStandardMaterial
        attach="material-1"
        color={palette.groundSide}
        roughness={0.9}
      />
    </mesh>
  );
}

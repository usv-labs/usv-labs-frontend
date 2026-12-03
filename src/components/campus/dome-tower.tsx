import type { Palette } from "@/components/campus/campus-palette";
import type { Dome } from "@/components/campus/map-geometry";
import { BASE_THICKNESS } from "@/components/campus/scene-constants";

/** Observatory tower: drum, dome and the dark viewing slit. */
export function DomeTower({
  dome: { position, radius, height },
  palette,
  wall,
}: {
  dome: Dome;
  palette: Palette;
  wall: string;
}) {
  return (
    <group position={[position[0], BASE_THICKNESS, position[1]]}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[radius, radius * 1.04, height, 32]} />
        <meshStandardMaterial color={wall} roughness={0.85} />
      </mesh>
      <mesh position={[0, height, 0]} castShadow>
        <sphereGeometry
          args={[radius * 1.02, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]}
        />
        <meshStandardMaterial
          color={palette.dome}
          metalness={0.5}
          roughness={0.3}
        />
      </mesh>
      {/* viewing slit over the top of the dome */}
      <mesh position={[0, height, 0]} rotation={[0, 0.6, 0]}>
        <torusGeometry args={[radius * 1.03, radius * 0.08, 6, 24, Math.PI]} />
        <meshStandardMaterial color={palette.glass} roughness={0.6} />
      </mesh>
    </group>
  );
}

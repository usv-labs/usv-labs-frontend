import type { ThreeEvent } from "@react-three/fiber";

import { BuildingPart } from "@/components/campus/building-part";
import { type Palette, shade } from "@/components/campus/campus-palette";
import { DomeTower } from "@/components/campus/dome-tower";
import {
  type Building,
  buildingCenter,
} from "@/components/campus/map-geometry";
import { MapMarker } from "@/components/campus/map-marker";
import { BASE_THICKNESS } from "@/components/campus/scene-constants";
import type { Facade } from "@/components/campus/use-facade";

/** A university building: hover turns it brand red, click opens its labs. */
export function CampusBuilding({
  building,
  wallColor,
  palette,
  facade,
  active,
  onHover,
  onOpen,
}: {
  building: Building;
  wallColor: string;
  palette: Palette;
  facade: Facade;
  active: boolean;
  onHover: (id: string | null) => void;
  onOpen: (building: Building) => void;
}) {
  const wall = active ? palette.brand : wallColor;
  const roof = active ? shade(palette.brand, 0.8) : shade(wallColor, 0.72);
  const [cx, cz] = buildingCenter(building);
  const tallest = Math.max(
    ...building.parts.map((p) => p.height),
    ...(building.domes ?? []).map((d) => d.height + d.radius),
  );

  function handleOver(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    onHover(building.id);
  }

  return (
    <group
      onPointerOver={handleOver}
      onPointerOut={() => onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        onOpen(building);
      }}
    >
      {building.parts.map((footprint, index) => (
        <BuildingPart
          key={index}
          footprint={footprint}
          facade={facade}
          wall={wall}
          roof={roof}
          litWindow={palette.litWindow}
        />
      ))}
      {building.domes?.map((dome) => (
        <DomeTower
          key={dome.position.join()}
          dome={dome}
          palette={palette}
          wall={wall}
        />
      ))}
      {building.marker && (
        <MapMarker
          text={building.marker}
          color={building.hasLabs ? palette.brand : palette.marker}
          position={[cx, BASE_THICKNESS + tallest + 0.45, cz]}
        />
      )}
    </group>
  );
}

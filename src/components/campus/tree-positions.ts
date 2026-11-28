import { LAWNS, PARK } from "@/components/campus/campus-grounds";
import {
  inPolygon,
  type Point,
  px,
  seeded,
} from "@/components/campus/map-geometry";
import { OTHER_BUILDINGS } from "@/components/campus/other-buildings";
import { BUILDINGS } from "@/components/campus/university-buildings";

export type TreePosition = { position: Point; scale: number };

const FOOTPRINTS = [
  ...BUILDINGS.flatMap((building) => building.parts),
  ...OTHER_BUILDINGS,
];

function onBuilding(point: Point) {
  return FOOTPRINTS.some(({ outline }) => inPolygon(point, outline));
}

/** A random point inside the polygon's bounding box. */
function randomPointIn(polygon: Point[], random: () => number): Point {
  const xs = polygon.map(([x]) => x);
  const zs = polygon.map(([, z]) => z);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minZ, maxZ] = [Math.min(...zs), Math.max(...zs)];
  return [minX + random() * (maxX - minX), minZ + random() * (maxZ - minZ)];
}

/** Trees in the park and on the bigger lawns, never on a building. */
export const TREES: TreePosition[] = (() => {
  const random = seeded(42);
  const trees: TreePosition[] = [];
  const [cx, cz] = PARK.center;

  // the park, keeping off the round middle
  for (let tries = 0; trees.length < 40 && tries < 2000; tries++) {
    const point = px(765 + random() * 340, 588 + random() * 240);
    const nearMiddle =
      Math.hypot(point[0] - cx, point[1] - cz) < PARK.radius * 1.6;
    if (!nearMiddle && inPolygon(point, PARK.outline)) {
      trees.push({ position: point, scale: 0.7 + random() * 0.6 });
    }
  }

  // about one tree per square unit of lawn
  for (const lawn of LAWNS) {
    const xs = lawn.map(([x]) => x);
    const zs = lawn.map(([, z]) => z);
    const area =
      (Math.max(...xs) - Math.min(...xs)) * (Math.max(...zs) - Math.min(...zs));
    for (let i = 0; i < Math.floor(area * 1.2); i++) {
      const point = randomPointIn(lawn, random);
      if (inPolygon(point, lawn)) {
        trees.push({ position: point, scale: 0.55 + random() * 0.4 });
      }
    }
  }

  return trees.filter(({ position }) => !onBuilding(position));
})();

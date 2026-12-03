/**
 * Shared types and helpers of the campus map. Units are scene units: x
 * grows to the right (east), z grows down the map (south), y is up.
 *
 * Shapes are written in pixels of the official campus map, as SVG-style
 * point strings ("x,z x,z …"), so they can be compared with the map.
 */

export type Point = [number, number];

export type Footprint = {
  /** Outline of the building, as seen from above. */
  outline: Point[];
  /** Inner yards (holes in the outline). */
  holes?: Point[][];
  height: number;
};

export type Dome = {
  position: Point;
  radius: number;
  height: number;
};

export type Building = {
  id: string;
  /** Label shown on hover. */
  name: string;
  /** Text of the map marker, if the building gets one. */
  marker?: string;
  parts: Footprint[];
  /** Where the marker sits; defaults to the middle of the building. */
  markerAt?: Point;
  /** The building has laboratories that can be booked. */
  hasLabs?: boolean;
  /** Round towers with a dome (the observatory). */
  domes?: Dome[];
};

/** Map pixels per scene unit; the map centre (725 × 470) is the origin. */
export const MAP_SCALE = 55;
const ORIGIN_X = 725;
const ORIGIN_Z = 470;

/** One map pixel position → scene units. */
export function px(x: number, z: number): Point {
  return [(x - ORIGIN_X) / MAP_SCALE, (z - ORIGIN_Z) / MAP_SCALE];
}

/** "x,z x,z …" in map pixels → points in scene units. */
export function points(list: string): Point[] {
  return list
    .trim()
    .split(/\s+/)
    .map((pair) => {
      const [x, z] = pair.split(",").map(Number);
      return px(x, z);
    });
}

/** A building part: its height, outline and optional inner yards. */
export function part(
  height: number,
  outline: string,
  holes: string[] = [],
): Footprint {
  return { height, outline: points(outline), holes: holes.map(points) };
}

/** Even-odd test: is the point inside the polygon? */
export function inPolygon([x, z]: Point, polygon: Point[]) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, zi] = polygon[i];
    const [xj, zj] = polygon[j];
    const crosses =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** Middle of a building's footprint (bounding box of all its parts). */
export function buildingCenter(building: Building): Point {
  if (building.markerAt) return building.markerAt;
  const all = building.parts.flatMap((p) => p.outline);
  const xs = all.map(([x]) => x);
  const zs = all.map(([, z]) => z);
  return [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...zs) + Math.max(...zs)) / 2,
  ];
}

/** Small seeded random generator: same "random" layout on every load. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

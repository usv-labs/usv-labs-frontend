import { Path, Shape, ShapeUtils, Vector2 } from "three";

import type { Point } from "@/components/campus/map-geometry";

/**
 * Flat three.js shape in the x/y plane from map points, with y = -z, so
 * that after a -90° turn around x it lies on the map the right way round.
 */
export function toShape(outline: Point[], holes: Point[][] = []) {
  const toVectors = (list: Point[]) => list.map(([x, z]) => new Vector2(x, -z));
  // three triangulates the roof correctly only when the outline runs
  // counter-clockwise and the holes clockwise; map points may run either way
  const outer = toVectors(outline);
  if (ShapeUtils.isClockWise(outer)) outer.reverse();
  const shape = new Shape(outer);
  for (const hole of holes) {
    const inner = toVectors(hole);
    if (!ShapeUtils.isClockWise(inner)) inner.reverse();
    shape.holes.push(new Path(inner));
  }
  return shape;
}

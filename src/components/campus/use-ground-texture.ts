import { useEffect, useMemo } from "react";
import { RepeatWrapping } from "three";

import { BASE_OUTLINE } from "@/components/campus/campus-grounds";
import type { Palette } from "@/components/campus/campus-palette";
import { canvasTexture } from "@/components/campus/canvas-texture";
import { drawGround } from "@/components/campus/draw-ground";
import type { Point } from "@/components/campus/map-geometry";
import { GROUND_PPU } from "@/components/campus/scene-constants";

/** Texture for the top of the base plate, painted by `drawGround`. */
export function useGroundTexture(palette: Palette) {
  const texture = useMemo(() => {
    const xs = BASE_OUTLINE.map(([x]) => x);
    const zs = BASE_OUTLINE.map(([, z]) => z);
    const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
    const [minZ, maxZ] = [Math.min(...zs), Math.max(...zs)];
    const toPx = ([x, z]: Point): [number, number] => [
      (x - minX) * GROUND_PPU,
      (z - minZ) * GROUND_PPU,
    ];

    const result = canvasTexture(
      Math.ceil((maxX - minX) * GROUND_PPU),
      Math.ceil((maxZ - minZ) * GROUND_PPU),
      (context) => drawGround(context, toPx, palette),
    );
    // the base is extruded from a shape in (x, -z), whose UVs are those
    // raw coordinates; map them onto the canvas
    result.repeat.set(1 / (maxX - minX), 1 / (maxZ - minZ));
    result.offset.set(-minX / (maxX - minX), maxZ / (maxZ - minZ));
    result.wrapS = RepeatWrapping;
    result.wrapT = RepeatWrapping;
    return result;
  }, [palette]);

  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

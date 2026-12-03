import { useEffect, useMemo } from "react";
import { type CanvasTexture, RepeatWrapping } from "three";

import { canvasTexture } from "@/components/campus/canvas-texture";
import type { Palette } from "@/components/campus/campus-palette";
import { seeded } from "@/components/campus/map-geometry";
import { BAY, STOREY, TILE_WINDOWS } from "@/components/campus/scene-constants";

export type Facade = { map: CanvasTexture; glow: CanvasTexture };

/**
 * Facade tile: white wall (tinted per building by the material color) with
 * glass windows, a few of them lit; `glow` makes the lit ones shine. The
 * walls' UVs are in scene units, so one repeat fits every building.
 */
export function useFacade(palette: Palette): Facade {
  const facade = useMemo(() => {
    const size = 64 * TILE_WINDOWS;
    const random = seeded(7);
    const lit = Array.from(
      { length: TILE_WINDOWS * TILE_WINDOWS },
      () => random() < 0.3,
    );
    const eachWindow = (draw: (x: number, y: number, on: boolean) => void) => {
      for (let row = 0; row < TILE_WINDOWS; row++) {
        for (let col = 0; col < TILE_WINDOWS; col++) {
          draw(col * 64, row * 64, lit[row * TILE_WINDOWS + col]);
        }
      }
    };

    const map = canvasTexture(size, size, (context) => {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, size, size);
      eachWindow((x, y, on) => {
        context.fillStyle = on ? palette.litWindow : palette.glass;
        context.fillRect(x + 14, y + 16, 36, 28);
        // sill
        context.fillStyle = "rgba(0, 0, 0, 0.18)";
        context.fillRect(x + 12, y + 44, 40, 4);
      });
    });
    const glow = canvasTexture(size, size, (context) => {
      context.fillStyle = "#000000";
      context.fillRect(0, 0, size, size);
      eachWindow((x, y, on) => {
        if (!on) return;
        context.fillStyle = palette.litWindow;
        context.fillRect(x + 14, y + 16, 36, 28);
      });
    });

    for (const texture of [map, glow]) {
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.set(1 / (BAY * TILE_WINDOWS), 1 / (STOREY * TILE_WINDOWS));
    }
    return { map, glow };
  }, [palette]);

  useEffect(
    () => () => {
      facade.map.dispose();
      facade.glow.dispose();
    },
    [facade],
  );
  return facade;
}

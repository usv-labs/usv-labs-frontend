import {
  LAWNS,
  PARK,
  ROAD_WIDTH,
  SPORTS_FIELD,
  STREETS,
  WALKWAYS,
} from "@/components/campus/campus-grounds";
import type { Palette } from "@/components/campus/campus-palette";
import type { Point } from "@/components/campus/map-geometry";
import { OTHER_BUILDINGS } from "@/components/campus/other-buildings";
import { GROUND_PPU } from "@/components/campus/scene-constants";
import { BUILDINGS } from "@/components/campus/university-buildings";

type ToPx = (point: Point) => [number, number];

/**
 * Paints the ground like a map, bottom layer first: dark ground,
 * pavements round the buildings, lawns, the pitch, the park, walkways and
 * the streets around the campus.
 */
export function drawGround(
  context: CanvasRenderingContext2D,
  toPx: ToPx,
  palette: Palette,
) {
  const trace = (list: Point[], close = true) => {
    context.beginPath();
    list.forEach((point, index) => {
      const [x, y] = toPx(point);
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
    if (close) context.closePath();
  };
  const strokeLines = (lines: Point[][]) => {
    for (const line of lines) {
      trace(line, false);
      context.stroke();
    }
  };
  const roadPx = ROAD_WIDTH * GROUND_PPU;
  context.lineCap = "round";
  context.lineJoin = "round";

  context.fillStyle = palette.ground;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);

  // pavements round every building (lawns are drawn over them)
  context.fillStyle = palette.pavement;
  context.strokeStyle = palette.pavement;
  context.lineWidth = 0.2 * GROUND_PPU;
  const footprints = [...BUILDINGS.flatMap((b) => b.parts), ...OTHER_BUILDINGS];
  for (const { outline } of footprints) {
    trace(outline);
    context.fill();
    context.stroke();
  }

  context.fillStyle = palette.grass;
  for (const lawn of LAWNS) {
    trace(lawn);
    context.fill();
  }

  drawPitch(context, toPx, trace, palette);
  drawPark(context, toPx, trace, palette, roadPx);

  // pedestrian walkways: light paving with a tile pattern
  context.strokeStyle = palette.pavement;
  context.lineWidth = roadPx;
  strokeLines(WALKWAYS);
  context.strokeStyle = palette.paving;
  context.lineWidth = roadPx * 0.55;
  context.setLineDash([3, 5]);
  strokeLines(WALKWAYS);
  context.setLineDash([]);

  // car streets: kerb, asphalt, dashed yellow middle line
  context.strokeStyle = palette.pavement;
  context.lineWidth = roadPx * 1.4 + 8;
  strokeLines(STREETS);
  context.strokeStyle = palette.road;
  context.lineWidth = roadPx * 1.4;
  strokeLines(STREETS);
  context.strokeStyle = palette.roadLine;
  context.lineWidth = 2;
  context.setLineDash([12, 12]);
  strokeLines(STREETS);
  context.setLineDash([]);
}

/** Covered sports ground: a pitch with white lines. */
function drawPitch(
  context: CanvasRenderingContext2D,
  toPx: ToPx,
  trace: (list: Point[]) => void,
  palette: Palette,
) {
  trace(SPORTS_FIELD);
  context.fillStyle = palette.grassDark;
  context.fill();

  const [[left, top], , [right, bottom]] = SPORTS_FIELD.map(toPx);
  const inset = 8;
  const middleY = (top + bottom) / 2;
  context.strokeStyle = "rgba(255, 255, 255, 0.85)";
  context.lineWidth = 2;
  context.strokeRect(
    left + inset,
    top + inset,
    right - left - inset * 2,
    bottom - top - inset * 2,
  );
  context.beginPath();
  context.moveTo(left + inset, middleY);
  context.lineTo(right - inset, middleY);
  context.stroke();
  context.beginPath();
  context.arc((left + right) / 2, middleY, 18, 0, Math.PI * 2);
  context.stroke();
}

/** The park: grass, paths from the round middle, a fountain. */
function drawPark(
  context: CanvasRenderingContext2D,
  toPx: ToPx,
  trace: (list: Point[]) => void,
  palette: Palette,
  roadPx: number,
) {
  trace(PARK.outline);
  context.fillStyle = palette.grass;
  context.fill();

  const middle = toPx(PARK.center);
  const ringPx = PARK.radius * GROUND_PPU;
  context.strokeStyle = palette.pavement;
  context.lineWidth = roadPx * 0.5;
  for (const end of [...PARK.outline, ...PARK.pathEnds]) {
    context.beginPath();
    context.moveTo(...middle);
    context.lineTo(...toPx(end));
    context.stroke();
  }

  const circle = (radius: number) => {
    context.beginPath();
    context.arc(...middle, radius, 0, Math.PI * 2);
  };
  context.lineWidth = roadPx * 0.6;
  circle(ringPx);
  context.stroke();
  context.fillStyle = palette.grassDark;
  circle(ringPx - roadPx * 0.3);
  context.fill();
  context.fillStyle = palette.water;
  circle(ringPx * 0.45);
  context.fill();
}

import { Color } from "three";

/**
 * Colors of the stylised campus map. Brand red comes from the theme; the
 * rest are material colors of the 3D scene (no Tailwind equivalent).
 */
export type Palette = {
  ground: string;
  groundSide: string;
  road: string;
  roadLine: string;
  pavement: string;
  paving: string;
  grass: string;
  grassDark: string;
  water: string;
  tree: string;
  trunk: string;
  glass: string;
  litWindow: string;
  dome: string;
  other: string;
  marker: string;
  brand: string;
  /** Wall colors; each university building gets one, in turn. */
  walls: string[];
};

export function readPalette(): Palette {
  const brand = getComputedStyle(document.documentElement)
    .getPropertyValue("--brand")
    .trim();
  return {
    ground: "#3d4458",
    groundSide: "#262b39",
    road: "#262a36",
    roadLine: "#f5c84c",
    pavement: "#c9c2d6",
    paving: "#b2aac2",
    grass: "#5fbf6a",
    grassDark: "#3f9d52",
    water: "#4aa3d8",
    tree: "#2f8f4e",
    trunk: "#6b4a35",
    glass: "#2c3e5c",
    litWindow: "#ffd27a",
    dome: "#dfe8f2",
    other: "#9a9aa6",
    marker: "#1f2430",
    brand: brand.startsWith("#") ? brand : "#dd323f",
    walls: [
      "#7fd6cb", // teal
      "#f7a8b8", // pink
      "#f8d58a", // sand
      "#b8a6f0", // lilac
      "#9be09a", // mint
      "#f9b97f", // peach
      "#8ec5ff", // sky
      "#f4f1ea", // white
    ],
  };
}

/** Darker shade of a color, for roofs. */
export function shade(color: string, amount: number) {
  return `#${new Color(color).multiplyScalar(amount).getHexString()}`;
}

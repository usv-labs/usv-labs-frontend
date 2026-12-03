import { type Footprint, part } from "@/components/campus/map-geometry";

/**
 * Buildings around the campus that are not the university's (grey on the
 * official map). Drawn in grey and not interactive.
 */
export const OTHER_BUILDINGS: Footprint[] = [
  // next to G
  part(0.6, "608,140 670,135 683,148 683,172 612,176"),
  // I.S.C.I.R.
  part(0.6, "900,100 968,98 968,135 925,138 925,152 903,152"),
  // Camera de Comerț și Industrie
  part(0.55, "848,248 905,244 915,262 916,295 850,298"),
  // by H
  part(0.5, "1055,210 1078,208 1090,222 1090,255 1058,256"),
  // south-west corner, by Str. Teilor
  part(0.65, "540,600 570,598 572,620 606,620 606,652 570,652 570,676 543,676"),
  part(0.4, "557,680 585,680 585,706 557,706"),
  part(0.4, "610,676 678,674 680,700 612,702"),
  part(0.4, "720,672 748,670 750,694 722,696"),
  // Direcția Silvică
  part(0.6, "700,706 718,706 718,735 728,735 728,770 640,772 640,738 700,736"),
];

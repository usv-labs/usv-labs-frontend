import {
  MAP_SCALE,
  type Point,
  points,
  px,
} from "@/components/campus/map-geometry";

/** Outline of the base plate: the campus plus the streets around it. */
export const BASE_OUTLINE: Point[] = points(
  "205,198 425,176 430,120 880,84 915,138 1090,98 1168,98 1172,385 1245,390 1245,528 1148,532 1132,862 488,866 478,445 462,434 212,438",
);

/** Car streets around the campus. */
export const STREETS: Point[][] = [
  // Aleea Saturn
  "214,210 438,188 445,134 870,100",
  // Str. Scurtă
  "222,210 228,424",
  // Str. Teilor
  "228,424 474,422 496,446 503,848",
  // B-dul 1 Decembrie 1918
  "503,848 1112,846",
  // Str. Universității
  "1112,846 1130,515 1140,390 1155,110",
].map(points);

/** Pedestrian walkways inside the campus. */
export const WALKWAYS: Point[][] = [
  // along the north side, by J, G and F
  "455,200 700,192",
  // west of B
  "458,225 468,412",
  // between B and C, down past the restaurant
  "592,200 606,590",
  // north alley, from C over to H and the observatory
  "575,300 1000,302 1110,298",
  // between F and the sports hall
  "770,205 770,320",
  // the grid of the central plaza
  "610,395 865,392",
  "610,458 815,456",
  "760,392 760,548",
  "812,392 812,548",
  // under C1, to Str. Teilor
  "510,586 628,586",
  // east of A, down to the park
  "1000,310 1002,590",
  // from E and A to the park
  "870,590 1108,576",
].map(points);

/** Street and walkway width (scene units). */
export const ROAD_WIDTH = 18 / MAP_SCALE;

/** Parcul Universității, with paths running out from a round middle. */
export const PARK = {
  outline: points("872,600 1100,586 1104,826 905,828 762,812 765,662"),
  center: px(885, 715),
  radius: 26 / MAP_SCALE,
  /** Extra path ends besides the corners. */
  pathEnds: points("990,593 1102,705 1000,827"),
};

/** Lawns (green on the map). */
export const LAWNS: Point[][] = [
  // strips around Căminul 4
  "244,240 262,240 262,405 248,405",
  "305,365 335,365 335,388 305,388",
  // west of B
  "452,240 466,240 470,400 458,400",
  // central plaza, between the walkways
  "672,400 755,398 755,452 672,454",
  "765,398 808,398 808,452 765,452",
  "765,462 808,462 808,545 765,545",
  // between F, the pool and H
  "785,212 940,205 942,295 785,298",
  "945,190 1110,182 1110,290 945,290",
  // inner yards of A and D
  "860,442 923,442 923,503 860,503",
  "885,365 962,365 962,408 885,408",
  // east of A, around the observatory
  "1008,370 1105,370 1105,565 1008,565",
  // west of E, by the restaurant
  "540,528 610,528 610,578 540,578",
  // south-west corner, around Direcția Silvică
  "555,712 760,705 760,815 555,812",
].map(points);

/** The covered sports ground next to Căminul 4, drawn as a pitch. */
export const SPORTS_FIELD: Point[] = points("336,248 450,244 452,384 338,386");

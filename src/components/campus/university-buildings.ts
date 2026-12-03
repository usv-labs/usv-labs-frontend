import {
  type Building,
  MAP_SCALE,
  part,
  px,
} from "@/components/campus/map-geometry";

/**
 * University buildings (blue on the official campus map). Outlines are in
 * map pixels; heights in scene units (about 0.2 per storey).
 */
export const BUILDINGS: Building[] = [
  {
    id: "A",
    name: "Corp A",
    marker: "A",
    hasLabs: true,
    parts: [
      part(1.0, "818,410 975,412 978,525 818,525", [
        "858,440 925,440 925,505 858,505",
      ]),
    ],
    markerAt: px(945, 478),
  },
  {
    id: "AM",
    name: "Aula Magna",
    parts: [part(0.75, "955,500 995,500 997,562 955,560")],
  },
  {
    id: "B",
    name: "Corp B",
    marker: "B",
    hasLabs: true,
    parts: [
      part(
        0.95,
        "470,235 533,240 538,250 548,252 562,370 527,380 527,400 486,405",
      ),
    ],
  },
  {
    id: "C",
    name: "Corp C",
    marker: "C",
    hasLabs: true,
    parts: [part(1.0, "613,213 640,208 668,322 632,326 624,296 618,250")],
  },
  {
    id: "D",
    name: "Corp D",
    marker: "D",
    hasLabs: true,
    parts: [
      part(
        1.0,
        "870,313 978,318 978,412 965,412 965,352 905,350 905,362 882,362 882,410 866,410",
      ),
    ],
    markerAt: px(928, 333),
  },
  {
    id: "E",
    name: "Corp E · Bibliotecă și Rectorat",
    marker: "E",
    hasLabs: true,
    parts: [
      part(
        1.2,
        "628,600 640,598 640,585 680,580 680,555 845,550 848,525 870,525 870,595 862,615 845,628 812,635 810,645 760,648 760,656 680,656 678,650 640,648 628,640",
      ),
    ],
    markerAt: px(742, 605),
  },
  {
    id: "F",
    name: "Corp F",
    marker: "F",
    parts: [
      part(
        0.85,
        "702,152 740,148 742,178 733,180 735,205 758,208 759,245 706,248 706,215 714,212 712,180 703,180",
      ),
    ],
  },
  {
    id: "G",
    name: "Corp G",
    marker: "G",
    parts: [part(0.6, "549,143 593,137 596,176 551,182")],
  },
  {
    id: "H",
    name: "Corp H",
    marker: "H",
    parts: [
      part(
        0.65,
        "948,225 980,220 1015,215 1018,240 975,245 975,258 963,258 963,245 950,245",
      ),
    ],
  },
  {
    id: "J",
    name: "Corp J",
    marker: "J",
    parts: [
      part(0.6, "514,148 540,146 541,183 528,184 528,204 520,204 518,170"),
    ],
  },
  {
    id: "N",
    name: "Corp N",
    marker: "N",
    parts: [part(0.6, "1162,435 1215,433 1217,490 1160,488")],
  },
  {
    id: "C1",
    name: "Căminul nr. 1",
    marker: "C1",
    parts: [
      part(
        1.3,
        "620,485 660,483 660,500 710,500 710,470 745,470 747,545 680,548 680,575 624,575",
      ),
    ],
  },
  {
    id: "C2",
    name: "Căminul nr. 2",
    marker: "C2",
    parts: [
      part(
        1.3,
        "625,330 668,328 668,355 712,352 712,325 752,323 755,388 690,380 665,382 665,428 630,430",
      ),
    ],
  },
  {
    id: "C4",
    name: "Căminul nr. 4",
    marker: "C4",
    parts: [
      part(
        1.3,
        "268,265 326,265 326,300 312,300 312,335 333,335 333,360 300,360 300,388 272,388 272,320 262,320 262,290 268,290",
      ),
    ],
  },
  {
    id: "R",
    name: "Restaurant",
    parts: [part(0.5, "545,415 600,415 598,520 548,522")],
  },
  {
    id: "S",
    name: "Sala de sport",
    parts: [part(0.7, "765,325 858,322 860,372 795,375 795,388 767,388")],
  },
  {
    id: "NAT",
    name: "Complexul de natație",
    parts: [
      part(
        0.6,
        "763,128 800,125 800,117 840,115 843,128 870,127 872,158 765,168",
      ),
    ],
  },
  {
    id: "O",
    name: "Observatorul astronomic",
    marker: "Observator",
    parts: [part(0.3, "1020,315 1072,312 1075,362 1022,365")],
    domes: [{ position: px(1046, 334), radius: 22 / MAP_SCALE, height: 0.5 }],
  },
];

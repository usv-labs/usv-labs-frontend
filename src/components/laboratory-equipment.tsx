"use client";

import { Box, Images } from "lucide-react";
import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { LaboratoryEquipment } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Where the numbered dots sit on public/lab-room.svg, in % of the drawing
 * (positions of markers 1–3 in prototype 02b). Dot n marks the n-th
 * equipment of the lab; the drawing is the same generic room for every lab.
 */
const TOUR_POINTS = [
  { left: "36.5%", top: "43.8%" }, // desks with computers
  { left: "85.1%", top: "43.5%" }, // rack
  { left: "65.8%", top: "20.4%" }, // board / projector screen
] as const;

/** Index of the highlighted equipment (shared by the dots and the list). */
type Highlight = {
  active: number | null;
  onActiveChange: (index: number | null) => void;
};

/** Hover and keyboard focus both highlight; leaving clears it. */
const highlightHandlers = (
  index: number,
  onActiveChange: Highlight["onActiveChange"],
) => ({
  onMouseEnter: () => onActiveChange(index),
  onMouseLeave: () => onActiveChange(null),
  onFocus: () => onActiveChange(index),
  onBlur: () => onActiveChange(null),
});

/** Number in front of an equipment, matching its dot on the drawing. */
function PointNumber({ index, active }: { index: number; active: boolean }) {
  return (
    <Badge
      className={cn(
        "size-7 shrink-0 rounded-full bg-brand p-0 font-black text-brand-foreground tabular-nums transition-transform",
        active && "scale-110 ring-3 ring-brand/30",
      )}
    >
      {index + 1}
    </Badge>
  );
}

/**
 * "Tur 3D" card (prototype 02b): the generic room drawing with up to three
 * numbered dots for the lab's first equipment. The real 3D tour (rotate,
 * zoom) and the photos come later.
 */
export function LabTour({
  equipment,
  active,
  onActiveChange,
}: { equipment: LaboratoryEquipment[] } & Highlight) {
  const points = equipment.slice(0, TOUR_POINTS.length);

  return (
    <Card className="gap-0 overflow-hidden bg-ink py-0 text-ink-foreground ring-0">
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4">
        <Badge
          variant="brand"
          className="h-7 gap-1.5 bg-brand px-3 text-brand-foreground"
        >
          <Box />
          Tur 3D
        </Badge>
        <Badge
          variant="outline"
          className="h-7 gap-1.5 border-ink-foreground/20 px-3 text-ink-foreground/70"
        >
          <Images />
          Fotografii · în curând
        </Badge>
      </div>

      <div className="relative mx-auto aspect-[720/520] w-full max-w-3xl">
        <Image
          src="/lab-room.svg"
          alt="Desenul unui laborator: bănci cu calculatoare, tablă și rack de rețea"
          fill
          unoptimized
          className="object-contain"
        />
        {points.map((item, index) => (
          <Button
            key={item.id}
            variant="brand"
            size="icon-sm"
            aria-label={`${index + 1}. ${item.name}`}
            className={cn(
              "absolute size-7 -translate-x-1/2 -translate-y-1/2 rounded-full text-xs font-black ring-3 ring-ink-foreground transition-transform",
              active === index && "scale-125 ring-brand/40",
            )}
            style={TOUR_POINTS[index]}
            {...highlightHandlers(index, onActiveChange)}
          >
            {index + 1}
          </Button>
        ))}
      </div>

      <p className="px-4 pb-4 text-xs text-ink-foreground/60">
        Desen aproximativ, la fel pentru toate laboratoarele · turul 3D
        interactiv va fi disponibil mai târziu.
      </p>
    </Card>
  );
}

/** "Dotări" card: the first three equipment carry their dot's number. */
export function EquipmentCard({
  equipment,
  active,
  onActiveChange,
}: { equipment: LaboratoryEquipment[] } & Highlight) {
  return (
    <Card>
      <CardHeader>
        <p className="eyebrow">
          {equipment.length > 0 ? "Dotări · vezi punctele din tur" : "Dotări"}
        </p>
        <CardTitle className="font-serif text-xl font-semibold">
          Echipamentele laboratorului
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {equipment.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nu sunt dotări înregistrate pentru acest laborator.
          </p>
        ) : (
          <ul className="flex flex-col gap-1">
            {equipment.map((item, index) => {
              const onDrawing = index < TOUR_POINTS.length;
              return (
                <li
                  key={item.id}
                  // only the items with a dot react to hover / focus
                  tabIndex={onDrawing ? 0 : undefined}
                  className={cn(
                    "flex items-start gap-3 rounded-lg p-2 outline-none",
                    onDrawing &&
                      "focus-visible:ring-3 focus-visible:ring-ring/50",
                    active === index && "bg-brand/5",
                  )}
                  {...(onDrawing
                    ? highlightHandlers(index, onActiveChange)
                    : {})}
                >
                  {onDrawing ? (
                    <PointNumber index={index} active={active === index} />
                  ) : (
                    <span className="size-7 shrink-0" aria-hidden />
                  )}
                  <Badge
                    variant="brand"
                    className="h-7 min-w-12 font-black tabular-nums"
                  >
                    {item.quantity}×
                  </Badge>
                  <div className="min-w-0">
                    <p className="font-semibold">{item.name}</p>
                    {item.description && (
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <Separator />
        <p className="text-xs text-muted-foreground">
          Echipamentele sunt doar informative; se rezervă tot laboratorul.
        </p>
      </CardContent>
    </Card>
  );
}

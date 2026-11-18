"use client";

import { CalendarPlus, MapPin, Users, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Selection } from "@/lib/availability";
import type { Laboratory } from "@/lib/types";

import {
  formatDuration,
  formatLongDay,
  formatTimeRange,
  slotCount,
} from "./format";

const intervals = (selection: Selection) => {
  const count = slotCount(selection);
  return count === 1 ? "1 interval" : `${count} intervale`;
};

const SOON = "Trimiterea rezervării va fi disponibilă în curând.";

/** Desktop: summary card next to the week grid. */
export function SelectionPanel({
  laboratory,
  selection,
  onClear,
}: {
  laboratory: Laboratory;
  selection: Selection | null;
  onClear: () => void;
}) {
  return (
    <Card className="xl:sticky xl:top-6">
      <CardHeader>
        <p className="eyebrow">Rezervarea ta</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={
              selection
                ? selection.start.toISOString() + selection.end.toISOString()
                : "empty"
            }
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-1.5"
          >
            {selection ? (
              <>
                <CardTitle className="font-serif text-xl font-semibold">
                  {formatLongDay(selection.start)}
                </CardTitle>
                <p className="text-3xl font-black tracking-tight tabular-nums">
                  {formatTimeRange(selection.start, selection.end)}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="brand">{formatDuration(selection)}</Badge>
                  <Badge variant="outline">{intervals(selection)}</Badge>
                </div>
              </>
            ) : (
              <>
                <CardTitle className="flex items-center gap-2 font-serif text-xl font-semibold">
                  <CalendarPlus className="size-5 text-brand" />
                  Alege un interval
                </CardTitle>
                <CardDescription>
                  Apasă pe un interval liber din calendar. Apasă pe intervalul
                  de lângă ca să extinzi selecția.
                </CardDescription>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <Separator />
        <p className="flex items-center gap-2 text-sm">
          <MapPin className="size-4 text-muted-foreground" />
          {laboratory.code} · Clădirea {laboratory.building}, sala{" "}
          {laboratory.room}
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Users className="size-4 text-muted-foreground" />
          {laboratory.capacity} locuri
        </p>
      </CardContent>

      <CardFooter className="flex flex-col items-stretch gap-2">
        <Button variant="brand" size="pill" disabled>
          Continuă
        </Button>
        {selection && (
          <Button variant="ghost" size="sm" onClick={onClear}>
            <X data-icon="inline-start" />
            Șterge selecția
          </Button>
        )}
        <p className="text-center text-xs text-muted-foreground">{SOON}</p>
      </CardFooter>
    </Card>
  );
}

/** Phone: bar fixed at the bottom (prototype 03m), slides in and out. */
export function SelectionBar({ selection }: { selection: Selection | null }) {
  return (
    <AnimatePresence>
      {selection && (
        <motion.div
          key="selection-bar"
          initial={{ y: "100%" }}
          animate={{ y: 0 }}
          exit={{ y: "100%" }}
          transition={{ type: "spring", stiffness: 420, damping: 38 }}
          className="fixed inset-x-0 bottom-0 z-40 rounded-t-2xl bg-ink px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-ink-foreground shadow-2xl"
        >
          <div className="mx-auto flex max-w-xl items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="truncate font-serif text-lg font-semibold">
                {formatLongDay(selection.start)}
              </p>
              <p className="text-sm text-ink-foreground/70 tabular-nums">
                {formatTimeRange(selection.start, selection.end)} ·{" "}
                {formatDuration(selection)}
              </p>
            </div>
            <Button variant="brand" size="pill-sm" disabled title={SOON}>
              Continuă
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

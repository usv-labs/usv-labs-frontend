"use client";

import { Check, Plus } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  addDays,
  isInside,
  isoDate,
  isSelectable,
  mergeRuns,
  nextSelection,
  type Selection,
  type SlotRun,
} from "@/lib/availability";
import { enterItem, staggerList } from "@/lib/motion";
import type { TimeSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

import { BookingCard } from "./booking-card";
import { formatTime, formatWeekdayShort } from "./format";

/** Today if it is in this week, else Monday. */
function initialDay(weekStart: Date) {
  const today = isoDate(new Date());
  const days = Array.from({ length: 7 }, (_, i) =>
    isoDate(addDays(weekStart, i)),
  );
  return days.includes(today) ? today : days[0];
}

type Row =
  | { kind: "slot"; slot: TimeSlot }
  | { kind: "occupied"; run: SlotRun; rows: number };

/** Free and pending slots stay tappable; each approved booking is one card. */
function rowsFor(slots: TimeSlot[]): Row[] {
  const occupied = mergeRuns(slots).filter((run) => run.state === "OCCUPIED");
  const rows: Row[] = [];
  for (const slot of slots) {
    if (slot.state !== "OCCUPIED") {
      rows.push({ kind: "slot", slot });
      continue;
    }
    const start = new Date(slot.start_at).getTime();
    const run = occupied.find((r) => r.start.getTime() === start);
    if (run) {
      const count = Math.round((run.end.getTime() - start) / (30 * 60_000));
      rows.push({ kind: "occupied", run, rows: count });
    }
  }
  return rows;
}

/** Phone view (prototype 03m): day picker + agenda for the chosen day. */
export function DaySlotList({
  weekStart,
  slots,
  selection,
  onSelect,
}: {
  weekStart: Date;
  slots: TimeSlot[];
  selection: Selection | null;
  onSelect: (selection: Selection | null) => void;
}) {
  const [day, setDay] = useState(() => initialDay(weekStart));
  // a new week opens on its first day (or today), like the desktop grid
  const [shownWeek, setShownWeek] = useState(weekStart);
  if (shownWeek !== weekStart) {
    setShownWeek(weekStart);
    setDay(initialDay(weekStart));
  }

  const today = isoDate(new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const rows = rowsFor(
    slots.filter((slot) => isoDate(new Date(slot.start_at)) === day),
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-7 gap-1.5" role="tablist">
        {days.map((date) => {
          const key = isoDate(date);
          const active = key === day;
          return (
            <Button
              key={key}
              role="tab"
              aria-selected={active}
              variant={active ? "brand" : "outline"}
              className={cn(
                "h-auto flex-col gap-0.5 rounded-xl py-2.5",
                !active && "bg-card",
                key === today && !active && "border-brand text-brand",
              )}
              onClick={() => {
                setDay(key);
                onSelect(null);
              }}
            >
              <span className="text-[0.65rem] font-bold tracking-wide">
                {formatWeekdayShort(date)}
              </span>
              <span className="font-serif text-xl font-semibold">
                {date.getDate()}
              </span>
            </Button>
          );
        })}
      </div>

      {rows.length === 0 ? (
        <p className="rounded-xl bg-card p-6 text-center text-muted-foreground">
          Laboratorul este închis în această zi.
        </p>
      ) : (
        <motion.ol
          key={day}
          className="flex flex-col gap-2"
          variants={staggerList(0.02)}
          initial="hidden"
          animate="show"
        >
          {rows.map((row) => {
            if (row.kind === "occupied") {
              return (
                <motion.li
                  key={row.run.start.toISOString()}
                  variants={enterItem}
                  className="flex gap-3"
                >
                  <span className="w-11 shrink-0 pt-1.5 text-xs font-semibold text-muted-foreground tabular-nums">
                    {formatTime(row.run.start)}
                  </span>
                  <BookingCard
                    kind="occupied"
                    start={row.run.start}
                    end={row.run.end}
                    rows={Math.min(row.rows, 3)}
                    className="flex-1 shadow-xs"
                  />
                </motion.li>
              );
            }
            const { slot } = row;
            const selected = isInside(slot, selection);
            const enabled = isSelectable(slot);
            const pending = slot.state === "PENDING";
            return (
              <motion.li
                key={slot.start_at}
                variants={enterItem}
                className="flex items-center gap-3"
              >
                <span className="w-11 shrink-0 text-xs font-semibold text-muted-foreground tabular-nums">
                  {formatTime(new Date(slot.start_at))}
                </span>
                <Button
                  variant={selected ? "brand" : "outline"}
                  disabled={!enabled}
                  aria-pressed={selected}
                  onClick={() => onSelect(nextSelection(selection, slot))}
                  className={cn(
                    "h-11 flex-1 justify-between rounded-xl border-l-4 px-3.5",
                    !selected && "bg-card",
                    !selected && !pending && "border-l-success",
                    !selected &&
                      pending &&
                      "border-dashed border-warning/50 border-l-warning bg-warning/5",
                  )}
                >
                  <span className="flex flex-col items-start leading-tight">
                    <span className="font-serif text-sm font-semibold">
                      {selected
                        ? "Selectat"
                        : !enabled
                          ? "Trecut"
                          : pending
                            ? "În așteptare"
                            : "Liber"}
                    </span>
                    {pending && !selected && enabled && (
                      <span className="text-[0.7rem] text-warning">
                        se poate cere în continuare
                      </span>
                    )}
                  </span>
                  {selected ? (
                    <Check />
                  ) : (
                    enabled && <Plus className="text-muted-foreground" />
                  )}
                </Button>
              </motion.li>
            );
          })}
        </motion.ol>
      )}
    </div>
  );
}

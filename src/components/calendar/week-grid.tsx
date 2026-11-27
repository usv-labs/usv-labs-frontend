"use client";

import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import {
  addDays,
  canSelect,
  isInside,
  isoDate,
  isSelectable,
  mergeRuns,
  nextSelection,
  type Selection,
} from "@/lib/availability";
import type { TimeSlot } from "@/lib/types";
import { cn } from "@/lib/utils";

import { BookingCard } from "./booking-card";
import {
  formatDayMonth,
  formatDuration,
  formatTime,
  formatWeekday,
} from "./format";

/** Height of one 30-minute row, in px. */
const ROW = 32;
const MINUTE = 60_000;

/** Current time, refreshed every minute (for the "now" line). */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), MINUTE);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Number of 30-minute rows between two times. */
const rowsBetween = (start: Date, end: Date) =>
  Math.round((end.getTime() - start.getTime()) / (30 * MINUTE));

/** Top offset and height for `count` rows starting at row `index`. */
const place = (index: number, count: number) => ({
  top: index * ROW + 2,
  height: count * ROW - 4,
});

function DayColumn({
  slots,
  selection,
  onSelect,
  now,
  isToday,
}: {
  slots: TimeSlot[];
  selection: Selection | null;
  onSelect: (selection: Selection | null) => void;
  now: Date;
  isToday: boolean;
}) {
  const rowOf = (date: Date) =>
    slots.findIndex(
      (slot) => new Date(slot.start_at).getTime() === date.getTime(),
    );
  const runs = mergeRuns(slots);
  const selectionRow = selection ? rowOf(selection.start) : -1;

  // drag to select: press on a free slot, move over the others in this day
  const drag = useRef<{ anchor: TimeSlot; moved: boolean } | null>(null);
  useEffect(() => {
    const stop = () => {
      // let the click that follows a drag see `moved`, then forget the drag
      setTimeout(() => (drag.current = null));
    };
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
    };
  }, []);

  const dragOver = (slot: TimeSlot) => {
    const current = drag.current;
    if (!current || current.anchor.start_at === slot.start_at) return;
    const [first, last] =
      current.anchor.start_at < slot.start_at
        ? [current.anchor, slot]
        : [slot, current.anchor];
    const start = new Date(first.start_at);
    const end = new Date(last.end_at);
    // stops at a booked or past slot: keep the last valid range
    if (!canSelect(slots, start, end, now)) return;
    current.moved = true;
    onSelect({ start, end });
  };

  // the "now" line, only on today's column and inside opening hours
  const first = slots.length ? new Date(slots[0].start_at) : null;
  const nowOffset = first
    ? ((now.getTime() - first.getTime()) / (30 * MINUTE)) * ROW
    : -1;
  const showNow = isToday && nowOffset >= 0 && nowOffset <= slots.length * ROW;

  return (
    <div
      className={cn(
        "relative border-l select-none",
        isToday && "bg-brand/[0.03]",
      )}
      style={{ height: slots.length * ROW }}
    >
      {/* hour lines */}
      {slots.map((slot, index) =>
        new Date(slot.start_at).getMinutes() === 0 && index > 0 ? (
          <div
            key={`line-${slot.start_at}`}
            className="pointer-events-none absolute inset-x-0 border-t"
            style={{ top: index * ROW }}
          />
        ) : null,
      )}

      {/* pending requests sit behind the clickable slots */}
      {runs
        .filter((run) => run.state === "PENDING")
        .map((run) => {
          const index = rowOf(run.start);
          const count = rowsBetween(run.start, run.end);
          return (
            <BookingCard
              key={`pending-${run.start.toISOString()}`}
              kind="pending"
              start={run.start}
              end={run.end}
              rows={count}
              className="pointer-events-none absolute inset-x-1.5"
              style={place(index, count)}
            />
          );
        })}

      {/* one button per free / pending slot */}
      {slots.map((slot, index) => {
        const start = new Date(slot.start_at);
        const enabled = isSelectable(slot, now);
        if (slot.state === "OCCUPIED") return null;
        return (
          <button
            key={slot.start_at}
            type="button"
            disabled={!enabled}
            aria-label={`${formatWeekday(start)} ${formatTime(start)}`}
            onPointerDown={(event) => {
              // touch keeps tap-to-select so the page can still scroll
              if (!enabled || event.pointerType === "touch") return;
              if (event.button !== 0) return;
              drag.current = { anchor: slot, moved: false };
            }}
            onPointerEnter={() => dragOver(slot)}
            onClick={() => {
              if (drag.current?.moved) return; // the drag already selected
              onSelect(nextSelection(selection, slot));
            }}
            className={cn(
              "group/slot absolute inset-x-0 z-10 flex items-start justify-end px-2 pt-1 outline-none",
              enabled
                ? "cursor-pointer hover:bg-brand/5 focus-visible:bg-brand/10"
                : "cursor-not-allowed bg-muted/40",
            )}
            style={{ top: index * ROW, height: ROW }}
          >
            {enabled && !isInside(slot, selection) && (
              <span className="text-[0.7rem] font-bold text-brand opacity-0 transition-opacity group-hover/slot:opacity-100 group-focus-visible/slot:opacity-100">
                + {formatTime(start)}
              </span>
            )}
          </button>
        );
      })}

      {/* approved bookings */}
      {runs
        .filter((run) => run.state === "OCCUPIED")
        .map((run) => {
          const index = rowOf(run.start);
          const count = rowsBetween(run.start, run.end);
          return (
            <BookingCard
              key={`occupied-${run.start.toISOString()}`}
              kind="occupied"
              start={run.start}
              end={run.end}
              rows={count}
              className="absolute inset-x-1.5 z-20 shadow-xs"
              style={place(index, count)}
            />
          );
        })}

      {/* your selection grows smoothly as you click */}
      {selection && selectionRow >= 0 && (
        <motion.div
          layout
          transition={{ type: "spring", stiffness: 500, damping: 40 }}
          className="pointer-events-none absolute inset-x-1.5 z-20"
          style={place(
            selectionRow,
            rowsBetween(selection.start, selection.end),
          )}
        >
          <BookingCard
            kind="selected"
            start={selection.start}
            end={selection.end}
            rows={rowsBetween(selection.start, selection.end)}
            badge={formatDuration(selection)}
            className="h-full"
          />
        </motion.div>
      )}

      {showNow && (
        <div
          className="pointer-events-none absolute inset-x-0 z-30 flex items-center"
          style={{ top: nowOffset }}
          aria-hidden
        >
          <span className="-ml-1 size-2 rounded-full bg-brand" />
          <span className="h-0.5 flex-1 bg-brand" />
        </div>
      )}
    </div>
  );
}

/** Desktop week view (prototype 03), laid out like a timetable. */
export function WeekGrid({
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
  const now = useNow();
  const today = isoDate(now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const byDay = new Map<string, TimeSlot[]>();
  for (const slot of slots) {
    const key = isoDate(new Date(slot.start_at));
    byDay.set(key, [...(byDay.get(key) ?? []), slot]);
  }
  // every day shares the lab's hours: take the labels from the longest day
  const hours = [...byDay.values()].reduce<TimeSlot[]>(
    (longest, day) => (day.length > longest.length ? day : longest),
    [],
  );

  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[720px] grid-cols-[4.5rem_repeat(7,minmax(0,1fr))]">
        {/* day headings */}
        <div className="border-b" />
        {days.map((day) => {
          const key = isoDate(day);
          const isToday = key === today;
          const isPast = key < today;
          return (
            <div key={key} className="border-b border-l px-3 pt-4 pb-3">
              <p
                className={cn(
                  "font-serif text-base font-semibold",
                  isToday && "text-brand",
                  isPast && "text-muted-foreground",
                )}
              >
                {formatWeekday(day)}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                {formatDayMonth(day)}
              </p>
            </div>
          );
        })}

        {/* hour labels */}
        <div className="relative" style={{ height: hours.length * ROW }}>
          {hours.map((slot, index) => {
            const start = new Date(slot.start_at);
            return start.getMinutes() === 0 ? (
              <span
                key={slot.start_at}
                className="absolute right-3 -translate-y-1/2 text-xs text-muted-foreground tabular-nums first:translate-y-0.5"
                style={{ top: index * ROW }}
              >
                {formatTime(start)}
              </span>
            ) : null;
          })}
        </div>

        {days.map((day) => {
          const key = isoDate(day);
          const daySlots = byDay.get(key) ?? [];
          const inDay =
            selection && isoDate(selection.start) === key ? selection : null;
          return (
            <DayColumn
              key={key}
              slots={daySlots}
              selection={inDay}
              onSelect={onSelect}
              now={now}
              isToday={key === today}
            />
          );
        })}
      </div>
    </div>
  );
}

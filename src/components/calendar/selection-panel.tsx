"use client";

import { CalendarPlus, MapPin, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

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
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Separator } from "@/components/ui/separator";
import type { Selection } from "@/lib/availability";
import type { Laboratory, UserRole } from "@/lib/types";

import { BookingForm } from "./booking-form";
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

/** Why the booking button is disabled for roles that can't book directly. */
const CANNOT_BOOK: Record<Exclude<UserRole, "PROFESSOR">, string> = {
  STUDENT:
    "Cererile de rezervare pentru studenți vor fi disponibile în curând.",
  ADMIN: "Doar profesorii pot rezerva direct un laborator.",
};

const selectionKey = (selection: Selection | null) =>
  selection
    ? selection.start.toISOString() + selection.end.toISOString()
    : "empty";

function SelectionSummary({ selection }: { selection: Selection }) {
  return (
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
  );
}

/** Desktop: summary card next to the week grid; professors book from it. */
export function SelectionPanel({
  laboratory,
  role,
  selection,
  onClear,
}: {
  laboratory: Laboratory;
  role: UserRole;
  selection: Selection | null;
  onClear: () => void;
}) {
  const canBook = role === "PROFESSOR";

  return (
    <Card className="xl:sticky xl:top-6">
      <CardHeader>
        <p className="eyebrow">
          {canBook ? "Rezervare directă" : "Rezervarea ta"}
        </p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={selectionKey(selection)}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
            transition={{ duration: 0.18 }}
            className="flex flex-col gap-1.5"
          >
            {selection ? (
              <SelectionSummary selection={selection} />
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
        {canBook && selection ? (
          <BookingForm
            laboratory={laboratory}
            selection={selection}
            onBooked={onClear}
            onClear={onClear}
          />
        ) : (
          <>
            <Button variant="brand" size="pill" disabled>
              {canBook ? "Rezervă" : "Continuă"}
            </Button>
            <p className="text-center text-xs text-muted-foreground">
              {canBook
                ? "Alege mai întâi un interval din calendar."
                : CANNOT_BOOK[role]}
            </p>
          </>
        )}
      </CardFooter>
    </Card>
  );
}

/**
 * Phone: bar fixed at the bottom (prototype 03m) that slides in and out;
 * for professors, "Continuă" opens the booking bottom sheet (prototype 04m).
 */
export function SelectionBar({
  laboratory,
  role,
  selection,
  onClear,
}: {
  laboratory: Laboratory;
  role: UserRole;
  selection: Selection | null;
  onClear: () => void;
}) {
  const canBook = role === "PROFESSOR";
  // the sheet keeps the selection it was opened with, even while closing
  const [booking, setBooking] = useState<Selection | null>(null);
  const [open, setOpen] = useState(false);

  return (
    <>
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
                {/* phones have no hover, so the reason is shown as text */}
                {!canBook && (
                  <p className="text-xs text-ink-foreground/70">
                    {CANNOT_BOOK[role]}
                  </p>
                )}
              </div>
              <Button
                variant="brand"
                size="pill-sm"
                disabled={!canBook}
                onClick={() => {
                  setBooking(selection);
                  setOpen(true);
                }}
              >
                Continuă
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {canBook && (
        <Drawer open={open} onOpenChange={setOpen} showSwipeHandle>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle className="heading-display text-xl font-black">
                Rezervare directă
              </DrawerTitle>
              {booking && (
                <DrawerDescription className="tabular-nums">
                  {formatLongDay(booking.start)} ·{" "}
                  {formatTimeRange(booking.start, booking.end)} ·{" "}
                  {intervals(booking)} · {laboratory.code}
                </DrawerDescription>
              )}
            </DrawerHeader>
            <div className="overflow-y-auto px-4 pb-6">
              {booking && (
                <BookingForm
                  laboratory={laboratory}
                  selection={booking}
                  onBooked={() => {
                    setOpen(false);
                    onClear();
                  }}
                  onClear={() => {
                    setOpen(false);
                    onClear();
                  }}
                />
              )}
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </>
  );
}

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Minus, Plus, X } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { formatRequestDay } from "@/components/requests/format";
import { isoDate, type Selection } from "@/lib/availability";
import { myReservationsKey } from "@/lib/my-reservations";
import {
  createSeries,
  defaultUntil,
  isoWeekday,
  latestUntil,
  SeriesOverlapError,
  seriesKey,
  weeklyOccurrences,
} from "@/lib/recurring-series";
import {
  createReservation,
  isOverlap,
  MIN_STUDENT_PARTICIPANTS,
} from "@/lib/reservations";
import type { Laboratory, UserRole } from "@/lib/types";

import {
  formatLongDay,
  formatTime,
  formatTimeRange,
  formatWeekday,
} from "./format";

const controlClass = "h-11 rounded-xl bg-card px-4";

/** What differs between a professor's booking and a student's request. */
const MODES = {
  PROFESSOR: {
    purposeLabel: "Activitate (opțional)",
    purposePlaceholder: "Ex.: laborator Rețele, grupa 3144a",
    submit: "Rezervă",
    note: "Rezervarea este confirmată imediat.",
    errorTitle: "Nu am putut rezerva.",
    successTitle: "Rezervare confirmată",
    successSuffix: "",
  },
  STUDENT: {
    purposeLabel: "Scop (opțional)",
    purposePlaceholder: "Ex.: proiect la Rețele de calculatoare",
    submit: "Trimite cererea",
    note: "Rezervarea devine activă după aprobarea unui profesor.",
    errorTitle: "Nu am putut trimite cererea.",
    successTitle: "Cerere trimisă",
    successSuffix: " · așteaptă aprobarea",
  },
} as const;

/** Roles that can book from the calendar (an admin only manages labs). */
export type BookingRole = keyof typeof MODES;

export const canBookAs = (role: UserRole): role is BookingRole => role in MODES;

const sameSelection = (a: Selection | undefined, b: Selection) =>
  a !== undefined &&
  a.start.getTime() === b.start.getTime() &&
  a.end.getTime() === b.end.getTime();

/** What the form sends: one booking, or one every week until `until`. */
type Booking = { selection: Selection; weekly: boolean; until: string };

/** "în fiecare marți" */
const everyWeek = (date: Date) =>
  `în fiecare ${formatWeekday(date).toLowerCase()}`;

/** "4 rezervări vor fi create." */
const willCreate = (count: number) =>
  count === 1
    ? "1 rezervare va fi creată."
    : `${count} rezervări vor fi create.`;

/** The slot was taken meanwhile: the selection is dropped (a toast says why).
 * A series that overlaps existing bookings keeps it, to change the end date. */
const lostSlot = (error: unknown) =>
  isOverlap(error) && !(error instanceof SeriesOverlapError);

/**
 * The booking form inside the selection panel / bottom sheet.
 * Professor (prototype 04 / 04m): activity + participants, then "Rezervă";
 * the booking is approved at once. Student (prototype 03 / 03m): number of
 * people (min 2) + purpose, then "Trimite cererea"; the request is PENDING
 * until a professor approves it.
 */
export function BookingForm({
  laboratory,
  role,
  selection,
  onBooked,
  onClear,
}: {
  laboratory: Laboratory;
  role: BookingRole;
  selection: Selection;
  onBooked: () => void;
  onClear: () => void;
}) {
  const queryClient = useQueryClient();
  const mode = MODES[role];
  const isStudent = role === "STUDENT";
  // weekly bookings are for professors only (prototype 04)
  const [weekly, setWeekly] = useState(false);
  const [until, setUntil] = useState(() => defaultUntil(selection.start));
  const firstDay = isoDate(selection.start);
  const lastDay = latestUntil(selection.start);
  const untilIsValid = until >= firstDay && until <= lastDay;
  const weeks = untilIsValid ? weeklyOccurrences(selection.start, until) : 0;
  const isWeekly = !isStudent && weekly;
  const minimum = isStudent ? MIN_STUDENT_PARTICIPANTS : 1;
  const [purpose, setPurpose] = useState("");
  const [participants, setParticipants] = useState(
    String(isStudent ? MIN_STUDENT_PARTICIPANTS : laboratory.capacity),
  );
  const count = Number(participants);
  const countIsValid =
    Number.isInteger(count) && count >= minimum && count <= laboratory.capacity;
  // − / + keep the count between the minimum and the lab's capacity
  const step = (delta: number) => {
    const current = Number.isInteger(count) ? count : minimum;
    const next = Math.min(
      laboratory.capacity,
      Math.max(minimum, current + delta),
    );
    setParticipants(String(next));
  };

  const booking = useMutation({
    mutationFn: async ({
      selection: booked,
      weekly: repeat,
      until: end,
    }: Booking) => {
      const purposeText = purpose.trim() || null;
      if (repeat) {
        const series = await createSeries({
          laboratory_id: laboratory.id,
          day_of_week: isoWeekday(booked.start),
          start_time: formatTime(booked.start),
          end_time: formatTime(booked.end),
          start_date: isoDate(booked.start),
          end_date: end,
          participants: count,
          purpose: purposeText,
        });
        return series.reservations_count;
      }
      await createReservation({
        laboratory_id: laboratory.id,
        start_at: booked.start.toISOString(),
        end_at: booked.end.toISOString(),
        participants: count,
        purpose: purposeText,
      });
      return 1;
    },
    onSuccess: (created, { selection: booked, weekly: repeat }) => {
      const time = formatTimeRange(booked.start, booked.end);
      toast.add(
        repeat
          ? {
              type: "success",
              title: "Serie creată",
              description: `${laboratory.code} · ${everyWeek(booked.start)} · ${time} · ${created} rezervări`,
            }
          : {
              type: "success",
              title: mode.successTitle,
              description: `${laboratory.code} · ${formatLongDay(booked.start)} · ${time}${mode.successSuffix}`,
            },
      );
      // the new booking / request belongs in "Rezervările mele" right away
      void queryClient.invalidateQueries({ queryKey: myReservationsKey });
      if (repeat) void queryClient.invalidateQueries({ queryKey: seriesKey });
      onBooked();
    },
    onError: (error) => {
      // someone booked the slot meanwhile: drop the selection so the refreshed
      // calendar shows their booking instead of our selection on top of it
      if (lostSlot(error)) {
        toast.add({
          type: "error",
          title: "Intervalul a fost ocupat între timp",
          description: "Alege alt interval din calendar.",
        });
        onClear();
      }
    },
    // success shows the new booking (or the PENDING request); a 409 shows
    // who took the slot meanwhile
    onSettled: (_data, error) => {
      if (!error || isOverlap(error)) {
        return queryClient.invalidateQueries({
          queryKey: ["availability", laboratory.id],
        });
      }
      return undefined;
    },
  });

  // an error belongs to the selection it was sent for (409 is a toast instead)
  const error =
    booking.isError &&
    !lostSlot(booking.error) &&
    sameSelection(booking.variables?.selection, selection)
      ? booking.error
      : null;
  const canSubmit = countIsValid && (!isWeekly || untilIsValid);

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit) booking.mutate({ selection, weekly: isWeekly, until });
      }}
    >
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="booking-purpose">{mode.purposeLabel}</FieldLabel>
          <Input
            id="booking-purpose"
            value={purpose}
            maxLength={255}
            placeholder={mode.purposePlaceholder}
            className={controlClass}
            onChange={(event) => setPurpose(event.target.value)}
          />
        </Field>
        {isStudent ? (
          <Field data-invalid={!countIsValid || undefined}>
            <FieldLabel htmlFor="booking-participants">
              Număr de persoane
            </FieldLabel>
            {/* InputGroup fades itself when any child is disabled; a − / +
                button at the limit shouldn't fade the whole field (it fades on
                its own), but a disabled input still should */}
            <InputGroup className="h-11 rounded-xl bg-card has-disabled:bg-card has-disabled:opacity-100 has-[[data-slot=input-group-control]:disabled]:bg-input/50 has-[[data-slot=input-group-control]:disabled]:opacity-50 dark:has-disabled:bg-input/30 dark:has-[[data-slot=input-group-control]:disabled]:bg-input/80">
              <InputGroupAddon>
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Mai puține persoane"
                  disabled={countIsValid && count <= minimum}
                  onClick={() => step(-1)}
                >
                  <Minus />
                </InputGroupButton>
              </InputGroupAddon>
              <InputGroupInput
                id="booking-participants"
                type="number"
                inputMode="numeric"
                min={minimum}
                max={laboratory.capacity}
                value={participants}
                aria-invalid={!countIsValid || undefined}
                className="text-center font-semibold tabular-nums"
                onChange={(event) => setParticipants(event.target.value)}
              />
              <InputGroupAddon align="inline-end">
                <InputGroupButton
                  size="icon-sm"
                  aria-label="Mai multe persoane"
                  disabled={countIsValid && count >= laboratory.capacity}
                  onClick={() => step(1)}
                >
                  <Plus />
                </InputGroupButton>
              </InputGroupAddon>
            </InputGroup>
            <FieldDescription>
              Minimum {MIN_STUDENT_PARTICIPANTS} persoane per rezervare, maximum{" "}
              {laboratory.capacity} (locurile laboratorului).
            </FieldDescription>
          </Field>
        ) : (
          <Field data-invalid={!countIsValid || undefined}>
            <FieldLabel htmlFor="booking-participants">Participanți</FieldLabel>
            <Input
              id="booking-participants"
              type="number"
              inputMode="numeric"
              min={1}
              max={laboratory.capacity}
              value={participants}
              aria-invalid={!countIsValid || undefined}
              className={controlClass}
              onChange={(event) => setParticipants(event.target.value)}
            />
            <FieldDescription>
              Între 1 și {laboratory.capacity} (locurile laboratorului).
            </FieldDescription>
          </Field>
        )}
        {!isStudent && (
          <Field orientation="horizontal">
            <Switch
              id="booking-weekly"
              checked={weekly}
              onCheckedChange={setWeekly}
            />
            <FieldContent>
              <FieldLabel htmlFor="booking-weekly">
                Repetă săptămânal
              </FieldLabel>
              <FieldDescription>
                Î{everyWeek(selection.start).slice(1)},{" "}
                {formatTimeRange(selection.start, selection.end)}
              </FieldDescription>
            </FieldContent>
          </Field>
        )}
        {isWeekly && (
          <Field data-invalid={!untilIsValid || undefined}>
            <FieldLabel htmlFor="booking-until">Până la</FieldLabel>
            <Input
              id="booking-until"
              type="date"
              min={firstDay}
              max={lastDay}
              value={until}
              required
              aria-invalid={!untilIsValid || undefined}
              className={controlClass}
              onChange={(event) => setUntil(event.target.value)}
            />
            <FieldDescription>
              {untilIsValid
                ? willCreate(weeks)
                : `Alege o zi între ${formatRequestDay(`${firstDay}T12:00:00Z`)} și ${formatRequestDay(`${lastDay}T12:00:00Z`)}.`}
            </FieldDescription>
          </Field>
        )}
      </FieldGroup>

      {error instanceof SeriesOverlapError ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Unele săptămâni sunt deja ocupate</AlertTitle>
          <AlertDescription>
            Nu s-a creat nicio rezervare. Ocupat:{" "}
            {error.dates
              .map((date) => formatRequestDay(`${date}T12:00:00Z`))
              .join(", ")}
            . Alege altă dată de final sau alt interval.
          </AlertDescription>
        </Alert>
      ) : (
        error && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{mode.errorTitle}</AlertTitle>
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        )
      )}

      <Button
        type="submit"
        variant="brand"
        size="pill"
        disabled={!canSubmit || booking.isPending}
      >
        {booking.isPending && <Spinner data-icon="inline-start" />}
        {isWeekly ? "Rezervă săptămânal" : mode.submit}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        <X data-icon="inline-start" />
        Golește selecția
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        {isWeekly
          ? "Rezervările sunt confirmate imediat; dacă o săptămână e ocupată, nu se creează nimic."
          : mode.note}
      </p>
    </form>
  );
}

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Minus, Plus, X } from "lucide-react";
import { useState } from "react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Field,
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
import { toast } from "@/components/ui/toast";
import type { Selection } from "@/lib/availability";
import { myReservationsKey } from "@/lib/my-reservations";
import {
  createReservation,
  isOverlap,
  MIN_STUDENT_PARTICIPANTS,
} from "@/lib/reservations";
import type { Laboratory, UserRole } from "@/lib/types";

import { formatLongDay, formatTimeRange } from "./format";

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
    mutationFn: (booked: Selection) =>
      createReservation({
        laboratory_id: laboratory.id,
        start_at: booked.start.toISOString(),
        end_at: booked.end.toISOString(),
        participants: count,
        purpose: purpose.trim() || null,
      }),
    onSuccess: (_reservation, booked) => {
      toast.add({
        type: "success",
        title: mode.successTitle,
        description: `${laboratory.code} · ${formatLongDay(booked.start)} · ${formatTimeRange(booked.start, booked.end)}${mode.successSuffix}`,
      });
      // the new booking / request belongs in "Rezervările mele" right away
      void queryClient.invalidateQueries({ queryKey: myReservationsKey });
      onBooked();
    },
    onError: (error) => {
      // someone booked the slot meanwhile: drop the selection so the refreshed
      // calendar shows their booking instead of our selection on top of it
      if (isOverlap(error)) {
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
    !isOverlap(booking.error) &&
    sameSelection(booking.variables, selection)
      ? booking.error
      : null;

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (countIsValid) booking.mutate(selection);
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
      </FieldGroup>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>{mode.errorTitle}</AlertTitle>
          <AlertDescription>{error.message}</AlertDescription>
        </Alert>
      )}

      <Button
        type="submit"
        variant="brand"
        size="pill"
        disabled={!countIsValid || booking.isPending}
      >
        {booking.isPending && <Spinner data-icon="inline-start" />}
        {mode.submit}
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        <X data-icon="inline-start" />
        Golește selecția
      </Button>
      <p className="text-center text-xs text-muted-foreground">{mode.note}</p>
    </form>
  );
}

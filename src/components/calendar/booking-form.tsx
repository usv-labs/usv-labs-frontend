"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, X } from "lucide-react";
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
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { Selection } from "@/lib/availability";
import { createReservation, isOverlap } from "@/lib/reservations";
import type { Laboratory } from "@/lib/types";

import { formatLongDay, formatTimeRange } from "./format";

const controlClass = "h-11 rounded-xl bg-card px-4";

const sameSelection = (a: Selection | undefined, b: Selection) =>
  a !== undefined &&
  a.start.getTime() === b.start.getTime() &&
  a.end.getTime() === b.end.getTime();

/**
 * Activity + participants, then "Rezervă" (prototype 04 / 04m). A professor's
 * booking is approved at once; KAN-59 reuses this form for student requests.
 */
export function BookingForm({
  laboratory,
  selection,
  onBooked,
  onClear,
}: {
  laboratory: Laboratory;
  selection: Selection;
  onBooked: () => void;
  onClear: () => void;
}) {
  const queryClient = useQueryClient();
  const [purpose, setPurpose] = useState("");
  const [participants, setParticipants] = useState(String(laboratory.capacity));
  const count = Number(participants);
  const countIsValid =
    Number.isInteger(count) && count >= 1 && count <= laboratory.capacity;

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
        title: "Rezervare confirmată",
        description: `${laboratory.code} · ${formatLongDay(booked.start)} · ${formatTimeRange(booked.start, booked.end)}`,
      });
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
    // success shows the new booking; a 409 shows who took the slot meanwhile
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
          <FieldLabel htmlFor="booking-purpose">
            Activitate (opțional)
          </FieldLabel>
          <Input
            id="booking-purpose"
            value={purpose}
            maxLength={255}
            placeholder="Ex.: laborator Rețele, grupa 3144a"
            className={controlClass}
            onChange={(event) => setPurpose(event.target.value)}
          />
        </Field>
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
      </FieldGroup>

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Nu am putut rezerva.</AlertTitle>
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
        Rezervă
      </Button>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        <X data-icon="inline-start" />
        Golește selecția
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Rezervarea este confirmată imediat.
      </p>
    </form>
  );
}

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { useState } from "react";

import {
  formatRequestDay,
  formatRequestTime,
} from "@/components/requests/format";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { ApiError } from "@/lib/api";
import {
  cancelReservation,
  type CancelResult,
  LATE_CANCELLATION,
  type MyReservation,
  myReservationsKey,
} from "@/lib/my-reservations";

/** "24.12.2026" from "2026-12-24". */
const formatDate = (isoDate: string) => isoDate.split("-").reverse().join(".");

/** What the window says: withdrawing a request or cancelling a booking. */
function wording(reservation: MyReservation) {
  return reservation.status === "PENDING"
    ? {
        title: "Retragi cererea?",
        description:
          "Cererea nu a primit încă un răspuns, așa că o poți retrage fără nicio penalizare.",
        confirm: "Retrage cererea",
        done: "Cerere retrasă",
      }
    : {
        title: "Anulezi rezervarea?",
        description:
          "Intervalul devine liber pentru ceilalți. Anularea cu cel puțin 24 de ore înainte nu are nicio penalizare.",
        confirm: "Anulează rezervarea",
        done: "Rezervare anulată",
      };
}

type Props = {
  /** null → closed */
  reservation: MyReservation | null;
  onClose: () => void;
};

// Cancel a booking or withdraw a request (prototype 06, 06m on phones)
export function CancelReservationDialog({ reservation, onClose }: Props) {
  const isMobile = useIsMobile();
  const open = reservation !== null;
  const onOpenChange = (next: boolean) => {
    if (!next) onClose();
  };
  const text = reservation ? wording(reservation) : null;

  // fresh state (no leftover warning) for every reservation
  const body = reservation && (
    <CancelBody
      key={reservation.id}
      reservation={reservation}
      onDone={onClose}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="border-t-4 border-brand">
          <DrawerHeader className="text-left">
            <DrawerTitle className="heading-display text-xl font-black">
              {text?.title}
            </DrawerTitle>
            <DrawerDescription>{text?.description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{body}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="gap-6 border-t-4 border-brand p-8 sm:max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="heading-display text-2xl font-black">
            {text?.title}
          </AlertDialogTitle>
          <AlertDialogDescription>{text?.description}</AlertDialogDescription>
        </AlertDialogHeader>
        {body}
      </AlertDialogContent>
    </AlertDialog>
  );
}

function CancelBody({
  reservation,
  onDone,
}: {
  reservation: MyReservation;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const text = wording(reservation);
  // set when the server answered LATE_CANCELLATION: its message explains the penalty
  const [lateWarning, setLateWarning] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (acceptPenalty: boolean) =>
      cancelReservation(reservation.id, acceptPenalty),
    onSuccess: async (result: CancelResult) => {
      toast.add({
        type: "success",
        title: text.done,
        description: result.penalty
          ? `Penalizare: nu poți face rezervări noi până pe ${formatDate(result.penalty.valid_until)}.`
          : `${reservation.laboratory.code} · ${formatRequestDay(reservation.start_at, false)} · ${formatRequestTime(reservation.start_at, reservation.end_at)}`,
      });
      onDone();
      // the booking moves to «Istoric» and its slot is free in the calendar
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: myReservationsKey }),
        queryClient.invalidateQueries({ queryKey: ["availability"] }),
      ]);
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === LATE_CANCELLATION) {
        setLateWarning(error.message);
      }
    },
  });

  const error =
    mutation.isError &&
    !(
      mutation.error instanceof ApiError &&
      mutation.error.code === LATE_CANCELLATION
    )
      ? mutation.error.message
      : null;

  const summary: [label: string, value: string][] = [
    [
      "Laborator",
      `${reservation.laboratory.code} – ${reservation.laboratory.name}`,
    ],
    [
      "Interval",
      `${formatRequestDay(reservation.start_at)} · ${formatRequestTime(reservation.start_at, reservation.end_at)}`,
    ],
    ["Persoane", String(reservation.participants)],
  ];

  return (
    <div className="flex flex-col gap-6">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
        {summary.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-xs font-bold tracking-widest text-muted-foreground uppercase">
              {label}
            </dt>
            <dd className="break-words">{value}</dd>
          </div>
        ))}
      </dl>

      {lateWarning && (
        <Alert className="border-warning/40 bg-warning/10 text-warning">
          <TriangleAlert />
          <AlertTitle>Anulare cu mai puțin de 24 de ore înainte</AlertTitle>
          <AlertDescription className="text-warning">
            {lateWarning}
          </AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline-ink"
          size="pill"
          onClick={onDone}
          className="order-last sm:order-none"
        >
          Renunță
        </Button>
        <Button
          type="button"
          variant="brand"
          size="pill"
          disabled={mutation.isPending}
          // after the warning, the same button confirms the penalty
          onClick={() => mutation.mutate(lateWarning !== null)}
        >
          {mutation.isPending && <Spinner data-icon="inline-start" />}
          {lateWarning ? "Anulează oricum" : text.confirm}
        </Button>
      </div>
    </div>
  );
}

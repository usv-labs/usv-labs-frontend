"use client";

import {
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CircleAlert, Repeat } from "lucide-react";
import { useState } from "react";

import { hhmm } from "@/components/calendar/format";
import { formatRequestDay } from "@/components/requests/format";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardDescription,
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
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { useIsMobile } from "@/hooks/use-mobile";
import { isoDate } from "@/lib/availability";
import { fetchLaboratory, laboratoriesKey } from "@/lib/laboratories";
import { myReservationsKey } from "@/lib/my-reservations";
import {
  cancelSeries,
  fetchMySeries,
  type RecurringSeries,
  seriesKey,
} from "@/lib/recurring-series";

/** ISO weekday (1 = Monday) → "marți", as in "în fiecare marți". */
const WEEKDAYS = [
  "luni",
  "marți",
  "miercuri",
  "joi",
  "vineri",
  "sâmbătă",
  "duminică",
];

export const everyWeekday = (dayOfWeek: number) =>
  `în fiecare ${WEEKDAYS[dayOfWeek - 1]}`;

/** "YYYY-MM-DD" → "Ma 21 oct 2026" (noon UTC is the same day in Bucharest). */
const formatDate = (date: string) => formatRequestDay(`${date}T12:00:00Z`);

const bookings = (count: number) =>
  count === 1 ? "1 rezervare" : `${count} rezervări`;

/** "în fiecare marți, 10:00 – 12:00" */
const schedule = (series: RecurringSeries) =>
  `${everyWeekday(series.day_of_week)}, ${hhmm(series.start_time)} – ${hhmm(series.end_time)}`;

/**
 * "Serii recurente" in a professor's "Rezervările mele" (prototype 12 / 12m):
 * the weekly series that still have bookings, each with "Anulează seria"
 * (prototype 12b / 12bm).
 */
export function SeriesList() {
  const [toCancel, setToCancel] = useState<RecurringSeries | null>(null);
  const series = useQuery({
    queryKey: seriesKey,
    queryFn: fetchMySeries,
    refetchOnMount: "always",
  });

  const today = isoDate(new Date());
  const active = (series.data ?? []).filter(
    (item) => item.reservations_count > 0 && item.end_date >= today,
  );

  // the series only has the lab id: the code and name come from the lab
  const labIds = [...new Set(active.map((item) => item.laboratory_id))];
  const labs = useQueries({
    queries: labIds.map((id) => ({
      queryKey: [...laboratoriesKey, id],
      queryFn: () => fetchLaboratory(id),
    })),
  });
  const labName = (id: string) => {
    const lab = labs[labIds.indexOf(id)]?.data;
    return lab ? `${lab.code} – ${lab.name}` : "Laborator";
  };

  if (series.isPending) {
    return <Skeleton className="mt-10 h-24 rounded-xl bg-card" />;
  }
  // the bookings list above already shows a load error; an empty list says nothing
  if (series.isError || active.length === 0) return null;

  return (
    <section className="mt-10 animate-enter" aria-labelledby="series-heading">
      <h2 id="series-heading" className="eyebrow">
        Serii recurente ({active.length})
      </h2>
      <ul className="mt-4 flex flex-col gap-3">
        {active.map((item) => (
          <li key={item.id}>
            <Card size="sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-bold">
                  <Repeat className="size-4 shrink-0 text-brand" />
                  {labName(item.laboratory_id)} · {schedule(item)}
                </CardTitle>
                <CardDescription>
                  {formatDate(item.start_date)} – {formatDate(item.end_date)} ·{" "}
                  {bookings(item.reservations_count)}
                </CardDescription>
                <CardAction>
                  <Button
                    variant="outline-ink"
                    size="pill-sm"
                    onClick={() => setToCancel(item)}
                  >
                    Anulează seria
                  </Button>
                </CardAction>
              </CardHeader>
            </Card>
          </li>
        ))}
      </ul>

      <CancelSeriesDialog
        series={toCancel}
        name={toCancel ? labName(toCancel.laboratory_id) : ""}
        onClose={() => setToCancel(null)}
      />
    </section>
  );
}

const TITLE = "Anulezi toată seria?";

function CancelSeriesDialog({
  series,
  name,
  onClose,
}: {
  /** null → closed */
  series: RecurringSeries | null;
  name: string;
  onClose: () => void;
}) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const cancel = useMutation({
    mutationFn: (item: RecurringSeries) => cancelSeries(item.id),
    onSuccess: async (_data, item) => {
      toast.add({
        type: "success",
        title: "Seria a fost anulată",
        description: `${name} · ${schedule(item)}`,
      });
      onClose();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: seriesKey }),
        queryClient.invalidateQueries({ queryKey: myReservationsKey }),
        queryClient.invalidateQueries({ queryKey: ["availability"] }),
      ]);
    },
  });

  const open = series !== null;
  const onOpenChange = (next: boolean) => {
    if (!next) {
      cancel.reset();
      onClose();
    }
  };
  const description = series
    ? `${name} · ${schedule(series)}. Se anulează rezervările care n-au început încă, până la ${formatDate(series.end_date)}; cele trecute rămân în istoric.`
    : "";
  const error = cancel.isError && (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertDescription>{cancel.error.message}</AlertDescription>
    </Alert>
  );
  const confirm = (
    <Button
      variant="brand"
      size="pill-sm"
      disabled={cancel.isPending}
      onClick={() => series && cancel.mutate(series)}
    >
      {cancel.isPending && <Spinner data-icon="inline-start" />}
      {cancel.isPending ? "Se anulează…" : "Anulează seria"}
    </Button>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="border-t-4 border-brand">
          <DrawerHeader className="text-left">
            <DrawerTitle className="heading-display text-xl font-black">
              {TITLE}
            </DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="flex flex-col gap-3 px-4 pb-6">
            {error}
            {confirm}
            <Button
              variant="outline-ink"
              size="pill-sm"
              onClick={() => onOpenChange(false)}
            >
              Renunță
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="heading-display text-xl font-black">
            {TITLE}
          </AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error}
        <AlertDialogFooter>
          <AlertDialogCancel variant="outline-ink" size="pill-sm">
            Renunță
          </AlertDialogCancel>
          <AlertDialogAction
            variant="brand"
            size="pill-sm"
            disabled={cancel.isPending}
            onClick={() => series && cancel.mutate(series)}
          >
            {cancel.isPending && <Spinner data-icon="inline-start" />}
            {cancel.isPending ? "Se anulează…" : "Anulează seria"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

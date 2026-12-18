"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { CalendarDays, CalendarX, Repeat } from "lucide-react";
import Link from "next/link";
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LoadError, PageNav } from "@/components/list-states";
import {
  formatRequestDay,
  formatRequestTime,
} from "@/components/requests/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRequireAuth } from "@/lib/auth";
import {
  fetchMyReservations,
  isCancellable,
  type MyReservation,
  myReservationsKey,
  type ReservationPeriod,
} from "@/lib/my-reservations";
import { isoWeekday } from "@/lib/recurring-series";

import { CancelReservationDialog } from "./cancel-reservation-dialog";
import { everyWeekday, SeriesList } from "./series-list";
import { StatusBadge } from "./status-badge";

const PAGE_SIZE = 20;

const EMPTY: Record<ReservationPeriod, { title: string; description: string }> =
  {
    upcoming: {
      title: "Nicio rezervare viitoare",
      description:
        "Alege un laborator și un interval liber din calendarul lui.",
    },
    past: {
      title: "Nicio rezervare în istoric",
      description: "Rezervările încheiate, anulate sau expirate apar aici.",
    },
  };

/**
 * Under the lab name: the professor's reason for a rejected request (what the
 * student came here for), otherwise the purpose they wrote, if any.
 */
function Note({ reservation }: { reservation: MyReservation }) {
  if (reservation.status === "REJECTED") {
    const reason = reservation.rejection_reason?.trim();
    return reason ? (
      <p className="text-sm whitespace-normal text-destructive">
        Motiv: {reason}
      </p>
    ) : (
      <p className="text-sm text-muted-foreground italic">
        Profesorul nu a lăsat un motiv.
      </p>
    );
  }
  const purpose = reservation.purpose?.trim();
  return purpose ? (
    <p className="line-clamp-2 max-w-96 text-sm whitespace-normal text-muted-foreground">
      {purpose}
    </p>
  ) : null;
}

/** "Serie · în fiecare marți" on a booking that is part of a weekly series. */
function SeriesTag({ reservation }: { reservation: MyReservation }) {
  if (!reservation.series_id) return null;
  return (
    <Badge variant="brand" className="mt-1">
      <Repeat />
      Serie · {everyWeekday(isoWeekday(new Date(reservation.start_at)))}
    </Badge>
  );
}

function CalendarButton({ reservation }: { reservation: MyReservation }) {
  return (
    <Button
      variant="outline-ink"
      size="pill-sm"
      render={<Link href={`/labs/${reservation.laboratory.id}/calendar`} />}
      nativeButton={false}
    >
      <CalendarDays data-icon="inline-start" />
      Calendar
    </Button>
  );
}

/** Tab and page in the URL (/bookings?tab=past&page=2): reload and links keep them. */
const PERIODS = ["upcoming", "past"] as const satisfies ReservationPeriod[];
const bookingsParsers = {
  tab: parseAsStringLiteral(PERIODS).withDefault("upcoming"),
  page: parseAsInteger.withDefault(1),
};

function useBookingsUrlState() {
  return useQueryStates(bookingsParsers);
}

/** «Calendar», plus «Anulează» / «Retrage cererea» while it can still be cancelled. */
function Actions({
  reservation,
  onCancel,
}: {
  reservation: MyReservation;
  onCancel: (reservation: MyReservation) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <CalendarButton reservation={reservation} />
      {isCancellable(reservation) && (
        <Button
          variant="destructive"
          size="pill-sm"
          onClick={() => onCancel(reservation)}
        >
          {reservation.status === "PENDING" ? "Retrage cererea" : "Anulează"}
        </Button>
      )}
    </div>
  );
}

function BookingList({ period }: { period: ReservationPeriod }) {
  const [{ page: urlPage }, setUrlState] = useBookingsUrlState();
  const page = urlPage >= 1 ? urlPage : 1;
  const setPage = (target: number) =>
    setUrlState({ page: target > 1 ? target : null });
  const [toCancel, setToCancel] = useState<MyReservation | null>(null);
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...myReservationsKey, { period, page }],
    queryFn: () => fetchMyReservations({ period, page, pageSize: PAGE_SIZE }),
    placeholderData: keepPreviousData,
    // a professor may have answered meanwhile: always ask again when the page opens
    refetchOnMount: "always",
  });

  if (isPending) return <Skeleton className="h-72 rounded-xl bg-card" />;
  if (isError) {
    return (
      <LoadError
        title="Nu am putut încărca rezervările."
        message={error.message}
        onRetry={() => refetch()}
      />
    );
  }
  if (data.items.length === 0) {
    return (
      <Empty className="rounded-xl bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CalendarX />
          </EmptyMedia>
          <EmptyTitle>{EMPTY[period].title}</EmptyTitle>
          <EmptyDescription>{EMPTY[period].description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button
            size="pill-sm"
            render={<Link href="/labs" />}
            nativeButton={false}
          >
            Vezi laboratoarele
          </Button>
        </EmptyContent>
      </Empty>
    );
  }

  return (
    <>
      {/* desktop: table (prototype 05 / 12) */}
      <Card className="hidden px-6 py-2 md:flex">
        <Table>
          <TableHeader>
            <TableRow className="border-b-2 border-foreground hover:bg-transparent">
              <TableHead>Laborator</TableHead>
              <TableHead>Data</TableHead>
              <TableHead>Interval</TableHead>
              <TableHead>Persoane</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Acțiuni</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((reservation) => (
              <TableRow key={reservation.id}>
                <TableCell className="py-4">
                  <p className="font-bold">
                    {reservation.laboratory.code} –{" "}
                    {reservation.laboratory.name}
                  </p>
                  <SeriesTag reservation={reservation} />
                  <Note reservation={reservation} />
                </TableCell>
                <TableCell>{formatRequestDay(reservation.start_at)}</TableCell>
                <TableCell>
                  {formatRequestTime(reservation.start_at, reservation.end_at)}
                </TableCell>
                <TableCell>{reservation.participants}</TableCell>
                <TableCell>
                  <StatusBadge status={reservation.status} />
                </TableCell>
                <TableCell>
                  <Actions reservation={reservation} onCancel={setToCancel} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      {/* mobile: cards (prototype 05m / 12m) */}
      <ul className="flex flex-col gap-3 md:hidden">
        {data.items.map((reservation) => (
          <li key={reservation.id}>
            <Card size="sm">
              <CardHeader className="flex items-start justify-between gap-3">
                <CardTitle className="font-black uppercase">
                  {reservation.laboratory.code} – {reservation.laboratory.name}
                </CardTitle>
                <StatusBadge status={reservation.status} />
              </CardHeader>
              <CardContent className="flex flex-col gap-1">
                <p className="text-sm text-muted-foreground">
                  {formatRequestDay(reservation.start_at)} ·{" "}
                  {formatRequestTime(reservation.start_at, reservation.end_at)}{" "}
                  · {reservation.participants} pers.
                </p>
                <SeriesTag reservation={reservation} />
                <Note reservation={reservation} />
              </CardContent>
              <CardFooter className="pb-3">
                <Actions reservation={reservation} onCancel={setToCancel} />
              </CardFooter>
            </Card>
          </li>
        ))}
      </ul>

      {data.pages > 1 && (
        <PageNav page={page} pages={data.pages} onPageChange={setPage} />
      )}

      <CancelReservationDialog
        reservation={toCancel}
        onClose={() => setToCancel(null)}
      />
    </>
  );
}

// "Rezervările mele" (prototype 05 / 05m; 12 / 12m for professors)
export function MyBookings() {
  const { ready, user } = useRequireAuth();
  const [{ tab: period }, setUrlState] = useBookingsUrlState();
  // the page belongs to the open tab: another tab starts on its first page
  const setPeriod = (tab: ReservationPeriod) =>
    setUrlState({ tab: tab === "upcoming" ? null : tab, page: null });

  // count for the "Viitoare (n)" tab, whichever tab is open (same query as the list's first page)
  const upcoming = useQuery({
    queryKey: [...myReservationsKey, { period: "upcoming", page: 1 }],
    queryFn: () =>
      fetchMyReservations({ period: "upcoming", pageSize: PAGE_SIZE }),
    enabled: ready,
  });

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  const triggerClass =
    "flex-none px-0 text-sm font-black tracking-wider uppercase after:bg-brand data-active:text-foreground";

  return (
    <>
      <AppHeader user={user} active="/bookings" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <div className="animate-enter">
          <p className="eyebrow">Contul meu</p>
          <h1 className="mt-2 heading-display text-4xl sm:text-5xl">
            Rezervările mele
          </h1>
          <p className="mt-2 text-muted-foreground">
            {user.role === "STUDENT"
              ? "Cererile tale și răspunsul profesorului."
              : "Rezervările tale și cererile trimise."}
          </p>
        </div>

        <Tabs
          value={period}
          onValueChange={(value) => setPeriod(value as ReservationPeriod)}
          className="mt-8 animate-enter gap-6 delay-150"
        >
          <TabsList
            variant="line"
            className="w-full justify-start gap-8 border-b border-border"
          >
            <TabsTrigger value="upcoming" className={triggerClass}>
              Viitoare{upcoming.data ? ` (${upcoming.data.total})` : ""}
            </TabsTrigger>
            <TabsTrigger value="past" className={triggerClass}>
              Istoric
            </TabsTrigger>
          </TabsList>
          <TabsContent value="upcoming">
            <BookingList period="upcoming" />
          </TabsContent>
          <TabsContent value="past">
            <BookingList period="past" />
          </TabsContent>
        </Tabs>

        {user.role === "PROFESSOR" && <SeriesList />}
      </main>
    </>
  );
}

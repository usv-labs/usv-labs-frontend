"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Clock, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LoadError, NoResults } from "@/components/list-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useIsMobile } from "@/hooks/use-mobile";
import { ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import {
  addDays,
  availabilityKey,
  fetchAvailability,
  isoDate,
  type Selection,
  startOfWeek,
} from "@/lib/availability";
import { fetchLaboratory, laboratoriesKey } from "@/lib/laboratories";
import { cn } from "@/lib/utils";

import { DaySlotList } from "./day-slot-list";
import { formatWeek, hhmm } from "./format";
import { Legend } from "./legend";
import { SelectionBar, SelectionPanel } from "./selection-panel";
import { WeekGrid } from "./week-grid";

/** Previous / next week, "Azi" and the week's dates. */
function WeekToolbar({
  weekStart,
  onWeekChange,
}: {
  weekStart: Date;
  onWeekChange: (date: Date) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="outline"
        size="icon"
        className="rounded-full bg-card"
        aria-label="Săptămâna anterioară"
        onClick={() => onWeekChange(addDays(weekStart, -7))}
      >
        <ChevronLeft />
      </Button>
      <Button
        variant="outline"
        size="icon"
        className="rounded-full bg-card"
        aria-label="Săptămâna următoare"
        onClick={() => onWeekChange(addDays(weekStart, 7))}
      >
        <ChevronRight />
      </Button>
      <Button
        variant="outline"
        size="sm"
        className="rounded-full bg-card px-3.5 font-semibold"
        onClick={() => onWeekChange(new Date())}
      >
        Azi
      </Button>
      <p className="ml-1 font-serif text-xl font-semibold">
        {formatWeek(weekStart, addDays(weekStart, 6))}
      </p>
    </div>
  );
}

// Lab calendar (prototype 03 / 03m)
export function LaboratoryCalendar() {
  const { id } = useParams<{ id: string }>();
  const { ready, user } = useRequireAuth();
  const isMobile = useIsMobile();
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [selection, setSelection] = useState<Selection | null>(null);

  const lab = useQuery({
    queryKey: [...laboratoriesKey, id],
    queryFn: () => fetchLaboratory(id),
    enabled: ready,
  });
  const availability = useQuery({
    queryKey: availabilityKey(id, isoDate(weekStart)),
    queryFn: () =>
      fetchAvailability(id, isoDate(weekStart), isoDate(addDays(weekStart, 6))),
    enabled: ready && lab.isSuccess,
  });

  function showWeek(date: Date) {
    setWeekStart(startOfWeek(date));
    setSelection(null);
  }

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  const calendar = availability.isPending ? (
    <Skeleton className="h-[520px] rounded-xl bg-muted" />
  ) : availability.isError ? (
    <LoadError
      title="Nu am putut încărca disponibilitatea."
      message={availability.error.message}
      onRetry={() => availability.refetch()}
    />
  ) : isMobile ? (
    <DaySlotList
      weekStart={weekStart}
      slots={availability.data}
      selection={selection}
      onSelect={setSelection}
    />
  ) : (
    <WeekGrid
      weekStart={weekStart}
      slots={availability.data}
      selection={selection}
      onSelect={setSelection}
    />
  );

  return (
    <>
      <AppHeader user={user} active="/labs" />
      <main
        className={cn(
          "mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10",
          isMobile && selection && "pb-32",
        )}
      >
        <nav
          aria-label="Navigare"
          className="animate-enter text-sm font-semibold"
        >
          <Link href="/labs" className="text-muted-foreground hover:underline">
            Laboratoare
          </Link>
          {lab.data && (
            <>
              <span className="px-2 text-muted-foreground">›</span>
              <Link
                href={`/labs/${id}`}
                className="text-muted-foreground hover:underline"
              >
                {lab.data.code} – {lab.data.name}
              </Link>
            </>
          )}
          <span className="px-2 text-muted-foreground">›</span>
          <span className="text-brand">Calendar</span>
        </nav>

        {lab.isPending ? (
          <Skeleton className="mt-3 h-12 w-96 max-w-full bg-card" />
        ) : lab.isError ? (
          <div className="mt-6">
            {lab.error instanceof ApiError && lab.error.status === 404 ? (
              <NoResults
                title="Laboratorul nu există"
                description="A fost dezactivat sau linkul este greșit."
              >
                <Button
                  render={<Link href="/labs" />}
                  nativeButton={false}
                  size="pill-sm"
                >
                  Înapoi la laboratoare
                </Button>
              </NoResults>
            ) : (
              <LoadError
                title="Nu am putut încărca laboratorul."
                message={lab.error.message}
                onRetry={() => lab.refetch()}
              />
            )}
          </div>
        ) : (
          <>
            <h1 className="mt-2 animate-enter heading-display text-3xl delay-75 sm:text-5xl">
              {lab.data.code} – {lab.data.name}
            </h1>
            <div className="mt-4 flex animate-enter flex-wrap gap-2 delay-100">
              <Badge variant="outline" className="h-7 gap-1.5 bg-card px-3">
                <MapPin />
                Clădirea {lab.data.building} · sala {lab.data.room}
              </Badge>
              <Badge variant="outline" className="h-7 gap-1.5 bg-card px-3">
                <Users />
                {lab.data.capacity} locuri
              </Badge>
              <Badge variant="outline" className="h-7 gap-1.5 bg-card px-3">
                <Clock />
                {hhmm(lab.data.open_time)} – {hhmm(lab.data.close_time)}
              </Badge>
            </div>

            {isMobile ? (
              <div className="mt-6 flex animate-enter flex-col gap-4 delay-150">
                <WeekToolbar weekStart={weekStart} onWeekChange={showWeek} />
                <Legend />
                {calendar}
              </div>
            ) : (
              <div className="mt-8 grid animate-enter items-start gap-6 delay-150 xl:grid-cols-[minmax(0,1fr)_320px]">
                <Card className="gap-0 py-0">
                  <CardHeader className="border-b py-4">
                    <WeekToolbar
                      weekStart={weekStart}
                      onWeekChange={showWeek}
                    />
                  </CardHeader>
                  <CardContent className="px-0">{calendar}</CardContent>
                  <CardFooter className="border-t py-3">
                    <Legend />
                  </CardFooter>
                </Card>
                <SelectionPanel
                  laboratory={lab.data}
                  role={user.role}
                  selection={selection}
                  onClear={() => setSelection(null)}
                />
              </div>
            )}
          </>
        )}
      </main>
      {isMobile && lab.data && (
        <SelectionBar
          laboratory={lab.data}
          role={user.role}
          selection={selection}
          onClear={() => setSelection(null)}
        />
      )}
    </>
  );
}

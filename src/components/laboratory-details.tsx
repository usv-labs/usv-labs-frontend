"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Clock, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { EquipmentCard, LabTour } from "@/components/laboratory-equipment";
import { LoadError, NoResults } from "@/components/list-states";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import {
  availabilityKey,
  fetchAvailability,
  isoDate,
} from "@/lib/availability";
import { fetchLaboratory, laboratoriesKey } from "@/lib/laboratories";
import type { LaboratoryDetail, TimeSlot } from "@/lib/types";

/** "08:00:00" → "08:00" */
const hhmm = (time: string) => time.slice(0, 5);

const slotsLabel = (count: number) =>
  count === 1 ? "1 interval liber" : `${count} intervale libere`;

/** Is the lab free right now, and how many free slots are left today. */
function todaySummary(slots: TimeSlot[], now: Date) {
  const current = slots.find(
    (slot) => new Date(slot.start_at) <= now && now < new Date(slot.end_at),
  );
  const freeLater = slots.filter(
    (slot) => slot.state === "FREE" && new Date(slot.start_at) >= now,
  ).length;
  if (!current) return { badge: "Închis acum", free: false, freeLater };
  if (current.state === "FREE")
    return { badge: "Liber acum", free: true, freeLater };
  return { badge: "Ocupat acum", free: false, freeLater };
}

/** "Liber acum · 6 intervale libere azi" from today's availability. */
function TodayStatus({ laboratoryId }: { laboratoryId: string }) {
  const today = isoDate(new Date());
  const availability = useQuery({
    // under the "availability" prefix, so a new booking refreshes it too
    queryKey: [...availabilityKey(laboratoryId, today), "today"],
    queryFn: () => fetchAvailability(laboratoryId, today, today),
  });

  if (availability.isPending) return <Skeleton className="h-7 w-48 bg-card" />;
  if (availability.isError) return null; // informative only; the page still works

  const { badge, free, freeLater } = todaySummary(
    availability.data,
    new Date(),
  );
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Badge variant={free ? "brand" : "outline"} className="h-7 px-3">
        {badge}
      </Badge>
      <span className="text-muted-foreground">
        {freeLater
          ? `${slotsLabel(freeLater)} azi`
          : "Niciun interval liber azi"}
      </span>
    </div>
  );
}

function CalendarButton({ laboratoryId }: { laboratoryId: string }) {
  return (
    <Button
      variant="brand"
      size="pill"
      render={<Link href={`/labs/${laboratoryId}/calendar`} />}
      nativeButton={false}
    >
      <CalendarDays data-icon="inline-start" />
      Vezi calendarul și rezervă
    </Button>
  );
}

function InfoCard({ laboratory }: { laboratory: LaboratoryDetail }) {
  const rows = [
    {
      icon: MapPin,
      label: "Clădire",
      value: `${laboratory.building}, sala ${laboratory.room}`,
    },
    {
      icon: Users,
      label: "Capacitate",
      value: `${laboratory.capacity} de locuri`,
    },
    {
      icon: Clock,
      label: "Program",
      value: `${hhmm(laboratory.open_time)} – ${hhmm(laboratory.close_time)}`,
    },
  ];
  return (
    <Card>
      <CardHeader>
        <p className="eyebrow">Informații</p>
        {laboratory.description && (
          <CardDescription>{laboratory.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-3">
          {rows.map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-center gap-3">
              <Icon className="size-4 shrink-0 text-muted-foreground" />
              <dt className="w-24 shrink-0 text-sm text-muted-foreground">
                {label}
              </dt>
              <dd className="font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}

// Lab details (prototype 02b / 02bm)
export function LaboratoryDetails() {
  const { id } = useParams<{ id: string }>();
  const { ready, user } = useRequireAuth();
  // equipment highlighted from its dot on the drawing or from the list
  const [activeEquipment, setActiveEquipment] = useState<number | null>(null);

  const lab = useQuery({
    queryKey: [...laboratoriesKey, id],
    queryFn: () => fetchLaboratory(id),
    enabled: ready,
  });

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  return (
    <>
      <AppHeader user={user} active="/labs" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <nav
          aria-label="Navigare"
          className="animate-enter text-sm font-semibold"
        >
          <Link href="/labs" className="text-muted-foreground hover:underline">
            Laboratoare
          </Link>
          <span className="px-2 text-muted-foreground">›</span>
          <span className="text-brand">
            {lab.data ? `${lab.data.code} – ${lab.data.name}` : "Detalii"}
          </span>
        </nav>

        {lab.isPending ? (
          <div className="mt-3 flex flex-col gap-4">
            <Skeleton className="h-12 w-96 max-w-full bg-card" />
            <Skeleton className="h-80 rounded-xl bg-card" />
          </div>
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
            <div className="mt-2 flex animate-enter flex-col gap-4 delay-75 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex flex-col gap-3">
                <h1 className="heading-display text-3xl sm:text-5xl">
                  {lab.data.code} – {lab.data.name}
                </h1>
                <p className="text-muted-foreground">
                  Clădirea {lab.data.building} · {lab.data.capacity} locuri ·
                  Program {hhmm(lab.data.open_time)} –{" "}
                  {hhmm(lab.data.close_time)}
                </p>
                <TodayStatus laboratoryId={lab.data.id} />
              </div>
              <div className="hidden lg:block">
                <CalendarButton laboratoryId={lab.data.id} />
              </div>
            </div>

            <div className="mt-8 grid animate-enter items-start gap-6 delay-150 lg:grid-cols-[minmax(0,1fr)_380px]">
              <LabTour
                equipment={lab.data.equipment}
                active={activeEquipment}
                onActiveChange={setActiveEquipment}
              />
              <div className="flex flex-col gap-6">
                <EquipmentCard
                  equipment={lab.data.equipment}
                  active={activeEquipment}
                  onActiveChange={setActiveEquipment}
                />
                <InfoCard laboratory={lab.data} />
              </div>
            </div>

            {/* phones: the main action stays at hand (prototype 02bm) */}
            <div className="sticky bottom-4 mt-6 flex justify-center lg:hidden">
              <CalendarButton laboratoryId={lab.data.id} />
            </div>
          </>
        )}
      </main>
    </>
  );
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LaboratoryFormDialog } from "@/components/laboratory-form-dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/lib/auth";
import {
  deactivateLaboratory,
  fetchLaboratories,
  laboratoriesKey,
} from "@/lib/laboratories";
import type { Laboratory } from "@/lib/types";

const hhmm = (time: string) => time.slice(0, 5);

function ActiveBadge() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
      <span className="size-1.5 rounded-full bg-success" />
      Activ
    </span>
  );
}

function RowActions({
  onEdit,
  onDeactivate,
}: {
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  return (
    <div className="flex gap-2">
      <Button variant="outline-ink" size="pill-sm" onClick={onEdit}>
        Editează
      </Button>
      <Button
        variant="destructive"
        size="pill-sm"
        className="bg-brand/15 text-brand hover:bg-brand/25"
        onClick={onDeactivate}
      >
        Dezactivează
      </Button>
    </div>
  );
}

// Laboratory administration (prototype 10 – Administrare laboratoare)
export function AdminLaboratories() {
  const { ready, user } = useRequireAuth();
  const isAdmin = user?.role === "ADMIN";
  const queryClient = useQueryClient();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Laboratory | null>(null);
  const [toDeactivate, setToDeactivate] = useState<Laboratory | null>(null);

  // the API caps page_size at 100, plenty for one university
  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...laboratoriesKey, { admin: true }],
    queryFn: () => fetchLaboratories({ pageSize: 100 }),
    enabled: ready && isAdmin,
  });

  const deactivate = useMutation({
    mutationFn: (laboratory: Laboratory) => deactivateLaboratory(laboratory.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: laboratoriesKey });
      setToDeactivate(null);
    },
  });

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  if (!isAdmin) {
    return (
      <>
        <AppHeader user={user} active="/admin/labs" />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-12 sm:px-10">
          <p className="eyebrow">Acces restricționat</p>
          <h1 className="mt-2 heading-display text-4xl">
            Doar pentru administratori
          </h1>
          <p className="mt-4 text-muted-foreground">
            Administrarea laboratoarelor este disponibilă doar conturilor de
            administrator.
          </p>
          <Button
            className="mt-6"
            size="pill"
            render={<Link href="/labs" />}
            nativeButton={false}
          >
            Înapoi la laboratoare
          </Button>
        </main>
      </>
    );
  }

  const laboratories = data?.items ?? [];
  const buildings = [
    ...new Set(laboratories.map((lab) => lab.building)),
  ].sort();

  const openAdd = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (laboratory: Laboratory) => {
    setEditing(laboratory);
    setFormOpen(true);
  };
  const askDeactivate = (laboratory: Laboratory) => {
    deactivate.reset();
    setToDeactivate(laboratory);
  };

  return (
    <>
      <AppHeader user={user} active="/admin/labs" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow">
              Administrare{data ? ` · ${data.total} laboratoare` : ""}
            </p>
            <h1 className="mt-2 heading-display text-4xl sm:text-5xl">
              Laboratoare
            </h1>
            <p className="mt-2 text-muted-foreground">
              Adaugă, modifică sau dezactivează laboratoarele din sistem.
            </p>
          </div>
          <Button variant="brand" size="pill" onClick={openAdd}>
            <Plus /> Adaugă laborator
          </Button>
        </div>

        <div className="mt-8">
          {isPending ? (
            <Skeleton className="h-96 rounded-xl bg-card" />
          ) : isError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-4 rounded-xl bg-card p-8"
            >
              <p className="font-semibold">
                Nu am putut încărca laboratoarele.
              </p>
              <p className="text-sm text-muted-foreground">{error.message}</p>
              <Button size="pill-sm" onClick={() => refetch()}>
                Reîncearcă
              </Button>
            </div>
          ) : laboratories.length === 0 ? (
            <div className="rounded-xl bg-card p-8 text-center">
              <p className="font-semibold">Niciun laborator activ</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Adaugă primul laborator cu butonul de mai sus.
              </p>
            </div>
          ) : (
            <>
              {/* desktop: table */}
              <div className="hidden overflow-x-auto rounded-xl bg-card px-6 py-2 md:block">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b-2 border-foreground text-xs font-bold tracking-[0.12em] text-muted-foreground uppercase">
                      <th className="py-4 pr-4 font-bold">Laborator</th>
                      <th className="py-4 pr-4 font-bold">Clădire · Sală</th>
                      <th className="py-4 pr-4 font-bold">Capacitate</th>
                      <th className="py-4 pr-4 font-bold">Program</th>
                      <th className="py-4 pr-4 font-bold">Status</th>
                      <th className="py-4 font-bold">Acțiuni</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laboratories.map((laboratory) => (
                      <tr
                        key={laboratory.id}
                        className="border-b border-border last:border-0"
                      >
                        <td className="py-5 pr-4">
                          <p className="font-bold">{laboratory.code}</p>
                          <p className="text-muted-foreground">
                            {laboratory.name}
                          </p>
                        </td>
                        <td className="py-5 pr-4">
                          <p className="font-bold">{laboratory.building}</p>
                          <p className="text-muted-foreground">
                            Sala {laboratory.room}
                          </p>
                        </td>
                        <td className="py-5 pr-4">
                          {laboratory.capacity} locuri
                        </td>
                        <td className="py-5 pr-4">
                          {hhmm(laboratory.open_time)} –{" "}
                          {hhmm(laboratory.close_time)}
                        </td>
                        <td className="py-5 pr-4">
                          <ActiveBadge />
                        </td>
                        <td className="py-5">
                          <RowActions
                            onEdit={() => openEdit(laboratory)}
                            onDeactivate={() => askDeactivate(laboratory)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* mobile: cards (prototype 10m) */}
              <ul className="flex flex-col gap-3 md:hidden">
                {laboratories.map((laboratory) => (
                  <li
                    key={laboratory.id}
                    className="flex flex-col gap-3 rounded-xl bg-card p-4"
                  >
                    <div>
                      <p className="font-black uppercase">
                        {laboratory.code} – {laboratory.name}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {laboratory.building} · sala {laboratory.room} ·{" "}
                        {laboratory.capacity} locuri ·{" "}
                        {hhmm(laboratory.open_time)} –{" "}
                        {hhmm(laboratory.close_time)}
                      </p>
                    </div>
                    <RowActions
                      onEdit={() => openEdit(laboratory)}
                      onDeactivate={() => askDeactivate(laboratory)}
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </main>

      <LaboratoryFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        laboratory={editing}
        buildings={buildings}
      />

      <AlertDialog
        open={toDeactivate !== null}
        onOpenChange={(open) => {
          if (!open) setToDeactivate(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="heading-display text-xl font-black">
              Dezactivezi laboratorul {toDeactivate?.code}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Laboratorul nu va mai apărea în listă și nu va mai putea fi
              rezervat. Rezervările existente rămân în istoric.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deactivate.isError && (
            <p role="alert" className="text-sm font-medium text-destructive">
              {deactivate.error.message}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline-ink" size="pill-sm">
              Renunță
            </AlertDialogCancel>
            <Button
              variant="brand"
              size="pill-sm"
              disabled={deactivate.isPending}
              onClick={() => toDeactivate && deactivate.mutate(toDeactivate)}
            >
              {deactivate.isPending ? "Se dezactivează…" : "Dezactivează"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

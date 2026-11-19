"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Plus, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LaboratoryFormDialog } from "@/components/laboratory-form-dialog";
import { LoadError, NoResults } from "@/components/list-states";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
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
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useRequireAuth } from "@/lib/auth";
import {
  deactivateLaboratory,
  fetchLaboratories,
  laboratoriesKey,
} from "@/lib/laboratories";
import type { Laboratory } from "@/lib/types";

const hhmm = (time: string) => time.slice(0, 5);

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
      <Button variant="destructive" size="pill-sm" onClick={onDeactivate}>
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
          <Empty className="rounded-xl bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ShieldAlert />
              </EmptyMedia>
              <EmptyTitle>Doar pentru administratori</EmptyTitle>
              <EmptyDescription>
                Administrarea laboratoarelor este disponibilă doar conturilor de
                administrator.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                size="pill-sm"
                render={<Link href="/labs" />}
                nativeButton={false}
              >
                Înapoi la laboratoare
              </Button>
            </EmptyContent>
          </Empty>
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
        <div className="flex animate-enter flex-col gap-6 md:flex-row md:items-end md:justify-between">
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
            <Plus data-icon="inline-start" />
            Adaugă laborator
          </Button>
        </div>

        <div className="mt-8 animate-enter delay-150">
          {isPending ? (
            <Skeleton className="h-96 rounded-xl bg-card" />
          ) : isError ? (
            <LoadError
              title="Nu am putut încărca laboratoarele."
              message={error.message}
              onRetry={() => refetch()}
            />
          ) : laboratories.length === 0 ? (
            <NoResults
              title="Niciun laborator activ"
              description="Adaugă primul laborator cu butonul de mai sus."
            />
          ) : (
            <>
              {/* desktop: table */}
              <Card className="hidden px-6 py-2 md:flex">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b-2 border-foreground hover:bg-transparent">
                      <TableHead>Laborator</TableHead>
                      <TableHead>Clădire · Sală</TableHead>
                      <TableHead>Capacitate</TableHead>
                      <TableHead>Program</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Acțiuni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {laboratories.map((laboratory) => (
                      <TableRow key={laboratory.id}>
                        <TableCell className="py-4">
                          <p className="font-bold">{laboratory.code}</p>
                          <p className="text-muted-foreground">
                            {laboratory.name}
                          </p>
                        </TableCell>
                        <TableCell>
                          <p className="font-bold">{laboratory.building}</p>
                          <p className="text-muted-foreground">
                            Sala {laboratory.room}
                          </p>
                        </TableCell>
                        <TableCell>{laboratory.capacity} locuri</TableCell>
                        <TableCell>
                          {hhmm(laboratory.open_time)} –{" "}
                          {hhmm(laboratory.close_time)}
                        </TableCell>
                        <TableCell>
                          <Badge variant="success">Activ</Badge>
                        </TableCell>
                        <TableCell>
                          <RowActions
                            onEdit={() => openEdit(laboratory)}
                            onDeactivate={() => askDeactivate(laboratory)}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              {/* mobile: cards (prototype 10m) */}
              <ul className="flex flex-col gap-3 md:hidden">
                {laboratories.map((laboratory) => (
                  <li key={laboratory.id}>
                    <Card size="sm">
                      <CardHeader>
                        <CardTitle className="font-black uppercase">
                          {laboratory.code} – {laboratory.name}
                        </CardTitle>
                        <CardDescription>
                          {laboratory.building} · sala {laboratory.room} ·{" "}
                          {laboratory.capacity} locuri ·{" "}
                          {hhmm(laboratory.open_time)} –{" "}
                          {hhmm(laboratory.close_time)}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="pb-3">
                        <RowActions
                          onEdit={() => openEdit(laboratory)}
                          onDeactivate={() => askDeactivate(laboratory)}
                        />
                      </CardFooter>
                    </Card>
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
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{deactivate.error.message}</AlertDescription>
            </Alert>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline-ink" size="pill-sm">
              Renunță
            </AlertDialogCancel>
            <AlertDialogAction
              variant="brand"
              size="pill-sm"
              disabled={deactivate.isPending}
              onClick={() => toDeactivate && deactivate.mutate(toDeactivate)}
            >
              {deactivate.isPending && <Spinner data-icon="inline-start" />}
              {deactivate.isPending ? "Se dezactivează…" : "Dezactivează"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { CircleAlert, Inbox, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LoadError, PageNav } from "@/components/list-states";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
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
import { toast } from "@/components/ui/toast";
import { useRequireAuth } from "@/lib/auth";
import {
  approveRequest,
  fetchPendingRequests,
  type ReviewRequest,
  reviewRequestsKey,
} from "@/lib/review-requests";

import {
  formatRequestDay,
  formatRequestTime,
  formatSentAgo,
  purposeText,
  requesterInitials,
  requesterName,
  requestSummary,
} from "./format";
import { RejectRequestDialog } from "./reject-request-dialog";

const PAGE_SIZE = 20;

/** What the student wants the lab for (optional in the request form). */
function Purpose({ purpose }: { purpose: string | null }) {
  return (
    // table cells don't wrap: cap the width so a long purpose wraps (2 lines max)
    <p
      title={purpose?.trim() || undefined}
      className="mt-1 line-clamp-2 max-w-80 text-sm break-words whitespace-normal"
    >
      <span className="text-muted-foreground">Scop: </span>
      <span className={purpose?.trim() ? "" : "text-muted-foreground italic"}>
        {purposeText(purpose)}
      </span>
    </p>
  );
}

function RequesterAvatar({
  request,
  size,
}: {
  request: ReviewRequest;
  size?: "default" | "lg";
}) {
  return (
    <Avatar size={size}>
      <AvatarFallback className="bg-ink font-black text-ink-foreground">
        {requesterInitials(request.user)}
      </AvatarFallback>
    </Avatar>
  );
}

function RowActions({
  approving,
  disabled,
  onApprove,
  onReject,
  className,
}: {
  approving: boolean;
  disabled: boolean;
  onApprove: () => void;
  onReject: () => void;
  className?: string;
}) {
  return (
    <div className={className ?? "flex gap-2"}>
      <Button size="pill-sm" disabled={disabled} onClick={onApprove}>
        {approving && <Spinner data-icon="inline-start" />}
        Aprobă
      </Button>
      <Button
        variant="destructive"
        size="pill-sm"
        disabled={disabled}
        onClick={onReject}
      >
        Respinge
      </Button>
    </div>
  );
}

// Pending requests for professors (prototype 07, 07m on phones)
export function PendingRequests() {
  const { ready, user } = useRequireAuth();
  const isProfessor = user?.role === "PROFESSOR";
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);
  const [toReject, setToReject] = useState<ReviewRequest | null>(null);

  const { data, isPending, isError, error, refetch } = useQuery({
    queryKey: [...reviewRequestsKey, { page }],
    queryFn: () => fetchPendingRequests({ page, pageSize: PAGE_SIZE }),
    enabled: ready && isProfessor,
    placeholderData: keepPreviousData,
  });

  /** Reload the list, the navbar count and the calendars. */
  async function refresh() {
    // the handled request was the last one on this page
    if (page > 1 && data?.items.length === 1) setPage(page - 1);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewRequestsKey }),
      queryClient.invalidateQueries({ queryKey: ["availability"] }),
    ]);
  }

  const approve = useMutation({
    mutationFn: (request: ReviewRequest) => approveRequest(request.id),
    onSuccess: (_data, request) => {
      toast.add({
        type: "success",
        title: "Cerere aprobată",
        description: requestSummary(request),
      });
      return refresh();
    },
    // e.g. approved by another professor meanwhile: show the fresh list
    onError: () =>
      queryClient.invalidateQueries({ queryKey: reviewRequestsKey }),
  });

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  if (!isProfessor) {
    return (
      <>
        <AppHeader user={user} active="/requests" />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-12 sm:px-10">
          <Empty className="rounded-xl bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ShieldAlert />
              </EmptyMedia>
              <EmptyTitle>Doar pentru profesori</EmptyTitle>
              <EmptyDescription>
                Cererile de rezervare ale studenților sunt aprobate sau respinse
                de profesori.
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

  const requests = data?.items ?? [];
  const busy = (request: ReviewRequest) =>
    approve.isPending && approve.variables.id === request.id;
  const actionsFor = (request: ReviewRequest) => ({
    approving: busy(request),
    disabled: approve.isPending,
    onApprove: () => approve.mutate(request),
    onReject: () => {
      approve.reset();
      setToReject(request);
    },
  });

  return (
    <>
      <AppHeader user={user} active="/requests" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <div className="animate-enter">
          <p className="eyebrow">
            Aprobări
            {data
              ? ` · ${data.total} ${data.total === 1 ? "cerere" : "cereri"}`
              : ""}
          </p>
          <h1 className="mt-2 heading-display text-4xl sm:text-5xl">
            Cereri în așteptare
          </h1>
          <p className="mt-2 text-muted-foreground">
            Orice profesor poate aproba sau respinge o cerere.
          </p>
        </div>

        <div className="mt-8 flex animate-enter flex-col gap-4 delay-150">
          {approve.isError && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{approve.error.message}</AlertDescription>
            </Alert>
          )}

          {isPending ? (
            <Skeleton className="h-96 rounded-xl bg-card" />
          ) : isError ? (
            <LoadError
              title="Nu am putut încărca cererile."
              message={error.message}
              onRetry={() => refetch()}
            />
          ) : requests.length === 0 ? (
            <Empty className="rounded-xl bg-card">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Inbox />
                </EmptyMedia>
                <EmptyTitle>Nicio cerere în așteptare</EmptyTitle>
                <EmptyDescription>
                  Cererile noi ale studenților apar aici.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <>
              {/* desktop: table */}
              <Card className="hidden px-6 py-2 md:flex">
                <Table>
                  <TableHeader>
                    <TableRow className="border-b-2 border-foreground hover:bg-transparent">
                      <TableHead>Student</TableHead>
                      <TableHead>Laborator</TableHead>
                      <TableHead>Data și interval</TableHead>
                      <TableHead>Persoane</TableHead>
                      <TableHead>Trimisă</TableHead>
                      <TableHead>Acțiuni</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {requests.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="py-4">
                          <div className="flex items-center gap-3">
                            <RequesterAvatar request={request} size="lg" />
                            <div>
                              <p className="font-bold">
                                {requesterName(request.user)}
                              </p>
                              <p className="text-muted-foreground">
                                {request.user.email}
                              </p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="font-bold">{request.laboratory.code}</p>
                          <p className="text-muted-foreground">
                            {request.laboratory.name}
                          </p>
                          <Purpose purpose={request.purpose} />
                        </TableCell>
                        <TableCell>
                          <p className="font-bold">
                            {formatRequestDay(request.start_at)}
                          </p>
                          <p className="text-muted-foreground">
                            {formatRequestTime(
                              request.start_at,
                              request.end_at,
                            )}
                          </p>
                        </TableCell>
                        <TableCell>{request.participants}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatSentAgo(request.created_at)}
                        </TableCell>
                        <TableCell>
                          <RowActions {...actionsFor(request)} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>

              {/* mobile: cards (prototype 07m) */}
              <ul className="flex flex-col gap-3 md:hidden">
                {requests.map((request) => (
                  <li key={request.id}>
                    <Card>
                      <CardContent className="flex flex-col gap-4">
                        <div className="flex items-center gap-3">
                          <RequesterAvatar request={request} size="lg" />
                          <div className="min-w-0">
                            <p className="truncate font-black uppercase">
                              {requesterName(request.user)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatSentAgo(request.created_at)}
                            </p>
                          </div>
                        </div>
                        <div>
                          <p className="font-bold text-brand">
                            {request.laboratory.code} –{" "}
                            {request.laboratory.name}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {formatRequestDay(request.start_at, false)} ·{" "}
                            {formatRequestTime(
                              request.start_at,
                              request.end_at,
                            )}{" "}
                            · {request.participants} persoane
                          </p>
                          <Purpose purpose={request.purpose} />
                        </div>
                      </CardContent>
                      <CardFooter>
                        <RowActions
                          {...actionsFor(request)}
                          className="grid w-full grid-cols-2 gap-3"
                        />
                      </CardFooter>
                    </Card>
                  </li>
                ))}
              </ul>

              {data && data.pages > 1 && (
                <PageNav
                  page={page}
                  pages={data.pages}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </main>

      <RejectRequestDialog
        request={toReject}
        onClose={() => setToReject(null)}
        onRejected={async () => {
          if (toReject) {
            toast.add({
              type: "success",
              title: "Cerere respinsă",
              description: requestSummary(toReject),
            });
          }
          setToReject(null);
          await refresh();
        }}
      />
    </>
  );
}

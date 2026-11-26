"use client";

import { useMutation } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";
import { useId, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
import { rejectRequest, type ReviewRequest } from "@/lib/review-requests";

import {
  formatRequestDay,
  formatRequestTime,
  purposeText,
  requesterName,
} from "./format";

const TITLE = "Respinge cererea";
// no notifications yet: the student sees the reason in their bookings list
const DESCRIPTION = "Motivul apare la student în „Rezervările mele”.";

type Props = {
  /** null → closed */
  request: ReviewRequest | null;
  onClose: () => void;
  /** Called after the backend rejected the request. */
  onRejected: () => Promise<unknown> | void;
};

// Reject a request with an optional reason (prototype 08, 08m on phones)
export function RejectRequestDialog({ request, onClose, onRejected }: Props) {
  const isMobile = useIsMobile();
  const open = request !== null;
  const onOpenChange = (next: boolean) => {
    if (!next) onClose();
  };

  const form = request && (
    // fresh form state for every request
    <RejectForm
      key={request.id}
      request={request}
      onCancel={onClose}
      onRejected={onRejected}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent className="border-t-4 border-brand">
          <DrawerHeader className="text-left">
            <DrawerTitle className="heading-display text-xl font-black">
              {TITLE}
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              {DESCRIPTION}
            </DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{form}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto border-t-4 border-brand p-8 sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="heading-display text-2xl font-black">
            {TITLE}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {DESCRIPTION}
          </DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}

function RejectForm({
  request,
  onCancel,
  onRejected,
}: {
  request: ReviewRequest;
  onCancel: () => void;
  onRejected: () => Promise<unknown> | void;
}) {
  const id = useId();
  const [reason, setReason] = useState("");

  const mutation = useMutation({
    mutationFn: () => rejectRequest(request.id, reason),
    onSuccess: () => onRejected(),
  });

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate();
  }

  const summary: [label: string, value: string][] = [
    ["Student", requesterName(request.user)],
    ["Laborator", `${request.laboratory.code} – ${request.laboratory.name}`],
    [
      "Interval",
      `${formatRequestDay(request.start_at)} · ${formatRequestTime(request.start_at, request.end_at)}`,
    ],
    ["Persoane", String(request.participants)],
    ["Scop", purposeText(request.purpose)],
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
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

      <Field>
        <FieldLabel
          htmlFor={`${id}-reason`}
          className="text-xs font-bold tracking-widest text-muted-foreground uppercase"
        >
          Motivul respingerii (opțional)
        </FieldLabel>
        <Textarea
          id={`${id}-reason`}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={1000}
          rows={4}
          placeholder="Ex.: laboratorul este rezervat pentru examen."
          className="rounded-xl bg-card px-4 py-3"
        />
        <FieldDescription>{DESCRIPTION}</FieldDescription>
      </Field>

      {mutation.isError && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{mutation.error.message}</AlertDescription>
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline-ink"
          size="pill"
          onClick={onCancel}
          className="order-last sm:order-none"
        >
          Renunță
        </Button>
        <Button
          type="submit"
          variant="brand"
          size="pill"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <Spinner data-icon="inline-start" />}
          {mutation.isPending ? "Se respinge…" : "Respinge cererea"}
        </Button>
      </div>
    </form>
  );
}

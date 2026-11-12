"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  createLaboratory,
  laboratoriesKey,
  type LaboratoryInput,
  updateLaboratory,
} from "@/lib/laboratories";
import type { Laboratory } from "@/lib/types";

// Bookings use 30-minute slots, so opening hours are on :00 or :30.
const HALF_HOURS = Array.from({ length: 48 }, (_, index) => {
  const hours = String(Math.floor(index / 2)).padStart(2, "0");
  return `${hours}:${index % 2 ? "30" : "00"}`;
});

const fieldClass = "h-11 rounded-xl bg-card px-4 text-base";
const labelClass = "text-xs font-bold tracking-[0.12em] uppercase";

type FormState = {
  code: string;
  name: string;
  building: string;
  room: string;
  capacity: string;
  description: string;
  open_time: string;
  close_time: string;
};

function initialState(laboratory: Laboratory | null): FormState {
  return {
    code: laboratory?.code ?? "",
    name: laboratory?.name ?? "",
    building: laboratory?.building ?? "",
    room: laboratory?.room ?? "",
    capacity: laboratory ? String(laboratory.capacity) : "",
    description: laboratory?.description ?? "",
    open_time: laboratory?.open_time.slice(0, 5) ?? "08:00",
    close_time: laboratory?.close_time.slice(0, 5) ?? "22:00",
  };
}

function toInput(form: FormState): LaboratoryInput {
  return {
    code: form.code.trim(),
    name: form.name.trim(),
    building: form.building.trim(),
    room: form.room.trim(),
    capacity: Number(form.capacity),
    description: form.description.trim() || null,
    open_time: form.open_time,
    close_time: form.close_time,
  };
}

/** Client-side checks mirroring the backend schema; returns an error or null. */
function validate(input: LaboratoryInput): string | null {
  if (!input.code || !input.name || !input.building || !input.room) {
    return "Completează codul, sala, clădirea și numele.";
  }
  if (!Number.isInteger(input.capacity) || input.capacity <= 0) {
    return "Capacitatea trebuie să fie un număr întreg mai mare decât 0.";
  }
  if (input.close_time <= input.open_time) {
    return "Ora de închidere trebuie să fie după ora de deschidere.";
  }
  return null;
}

/** Only the fields that changed, so PATCH does not rewrite the rest. */
function changedFields(
  laboratory: Laboratory,
  input: LaboratoryInput,
): Partial<LaboratoryInput> {
  const original = toInput(initialState(laboratory));
  return Object.fromEntries(
    Object.entries(input).filter(
      ([key, value]) => original[key as keyof LaboratoryInput] !== value,
    ),
  );
}

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** null → add a new laboratory */
  laboratory: Laboratory | null;
  /** existing buildings, offered as suggestions */
  buildings: string[];
};

// Add / edit laboratory (prototype 10b – Editare laborator)
export function LaboratoryFormDialog({
  open,
  onOpenChange,
  laboratory,
  buildings,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto border-t-4 border-brand p-6 sm:max-w-2xl sm:p-8">
        {open && (
          <LaboratoryForm
            // fresh form state every time the dialog opens
            key={laboratory?.id ?? "new"}
            laboratory={laboratory}
            buildings={buildings}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function LaboratoryForm({
  laboratory,
  buildings,
  onDone,
}: {
  laboratory: Laboratory | null;
  buildings: string[];
  onDone: () => void;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => initialState(laboratory));
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: LaboratoryInput) =>
      laboratory
        ? updateLaboratory(laboratory.id, changedFields(laboratory, input))
        : createLaboratory(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: laboratoriesKey });
      onDone();
    },
    onError: (err) => setError(err.message),
  });

  const set =
    (field: keyof FormState) =>
    (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) =>
      setForm((current) => ({ ...current, [field]: event.target.value }));

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = toInput(form);
    const problem = validate(input);
    setError(problem);
    if (!problem) mutation.mutate(input);
  }

  const timeOptions = (current: string) =>
    (HALF_HOURS.includes(current) ? HALF_HOURS : [current, ...HALF_HOURS]).map(
      (time) => (
        <option key={time} value={time}>
          {time}
        </option>
      ),
    );

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <div>
        <DialogTitle className="heading-display text-2xl font-black">
          {laboratory
            ? `Editează laboratorul ${laboratory.code}`
            : "Adaugă laborator"}
        </DialogTitle>
        <DialogDescription className="mt-2">
          {laboratory
            ? "Modifică datele laboratorului. Schimbările se văd imediat în listă."
            : "Laboratorul nou apare în listă și poate fi rezervat."}
        </DialogDescription>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-code`} className={labelClass}>
            Cod
          </Label>
          <Input
            id={`${id}-code`}
            value={form.code}
            onChange={set("code")}
            maxLength={20}
            placeholder="C201"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-room`} className={labelClass}>
            Sală
          </Label>
          <Input
            id={`${id}-room`}
            value={form.room}
            onChange={set("room")}
            maxLength={20}
            placeholder="201"
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-building`} className={labelClass}>
            Clădire
          </Label>
          <Input
            id={`${id}-building`}
            value={form.building}
            onChange={set("building")}
            maxLength={50}
            list={`${id}-buildings`}
            placeholder="Corp C"
            className={fieldClass}
          />
          <datalist id={`${id}-buildings`}>
            {buildings.map((building) => (
              <option key={building} value={building} />
            ))}
          </datalist>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-name`} className={labelClass}>
          Nume
        </Label>
        <Input
          id={`${id}-name`}
          value={form.name}
          onChange={set("name")}
          maxLength={150}
          placeholder="Laboratorul de Rețele de Calculatoare"
          className={fieldClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-capacity`} className={labelClass}>
            Capacitate (locuri)
          </Label>
          <Input
            id={`${id}-capacity`}
            type="number"
            inputMode="numeric"
            min={1}
            value={form.capacity}
            onChange={set("capacity")}
            className={fieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-open`} className={labelClass}>
            Program – de la
          </Label>
          <select
            id={`${id}-open`}
            value={form.open_time}
            onChange={set("open_time")}
            className={`${fieldClass} border border-input outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm`}
          >
            {timeOptions(form.open_time)}
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-close`} className={labelClass}>
            Program – până la
          </Label>
          <select
            id={`${id}-close`}
            value={form.close_time}
            onChange={set("close_time")}
            className={`${fieldClass} border border-input outline-none focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm`}
          >
            {timeOptions(form.close_time)}
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor={`${id}-description`} className={labelClass}>
          Descriere
        </Label>
        <Textarea
          id={`${id}-description`}
          value={form.description}
          onChange={set("description")}
          rows={3}
          placeholder="Dotări, utilizare…"
          className="rounded-xl bg-card px-4 py-3 text-base"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline-ink"
          size="pill"
          onClick={onDone}
        >
          Renunță
        </Button>
        <Button
          type="submit"
          variant="brand"
          size="pill"
          disabled={mutation.isPending}
        >
          {mutation.isPending
            ? "Se salvează…"
            : laboratory
              ? "Salvează modificările"
              : "Adaugă laboratorul"}
        </Button>
      </div>
    </form>
  );
}

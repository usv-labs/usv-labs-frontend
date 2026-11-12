"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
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
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { useIsMobile } from "@/hooks/use-mobile";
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

/** Select value meaning "type a building that is not in the list yet". */
const NEW_BUILDING = "__new__";

const controlClass = "h-11 rounded-xl bg-card px-4";
const selectTriggerClass =
  "w-full rounded-xl bg-card px-4 data-[size=default]:h-11";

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
  /** existing buildings, offered in the building select */
  buildings: string[];
};

// Add / edit laboratory (prototype 10b, and 10bm as a bottom sheet on phones)
export function LaboratoryFormDialog({
  open,
  onOpenChange,
  laboratory,
  buildings,
}: Props) {
  const isMobile = useIsMobile();
  const title = laboratory
    ? `Editează laboratorul ${laboratory.code}`
    : "Adaugă laborator";
  const description = laboratory
    ? "Modifică datele laboratorului. Schimbările se văd imediat în listă."
    : "Laboratorul nou apare în listă și poate fi rezervat.";

  const form = open && (
    <LaboratoryForm
      // fresh form state every time the dialog opens
      key={laboratory?.id ?? "new"}
      laboratory={laboratory}
      buildings={buildings}
      onDone={() => onOpenChange(false)}
    />
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={onOpenChange} showSwipeHandle>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle className="heading-display text-xl font-black">
              {title}
            </DrawerTitle>
            <DrawerDescription>{description}</DrawerDescription>
          </DrawerHeader>
          <div className="overflow-y-auto px-4 pb-6">{form}</div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto border-t-4 border-brand p-8 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="heading-display text-2xl font-black">
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {form}
      </DialogContent>
    </Dialog>
  );
}

function TimeSelect({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const times = HALF_HOURS.includes(value)
    ? HALF_HOURS
    : [value, ...HALF_HOURS];
  return (
    <Select
      items={times.map((time) => ({ label: time, value: time }))}
      value={value}
      onValueChange={(next) => next && onChange(next)}
    >
      <SelectTrigger id={id} className={selectTriggerClass}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          {times.map((time) => (
            <SelectItem key={time} value={time}>
              {time}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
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
  const [newBuilding, setNewBuilding] = useState(
    () =>
      buildings.length === 0 ||
      (form.building !== "" && !buildings.includes(form.building)),
  );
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

  const setField = (field: keyof FormState, value: string) =>
    setForm((current) => ({ ...current, [field]: value }));
  const onText =
    (field: keyof FormState) =>
    (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setField(field, event.target.value);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = toInput(form);
    const problem = validate(input);
    setError(problem);
    if (!problem) mutation.mutate(input);
  }

  const buildingItems = [
    ...buildings.map((building) => ({ label: building, value: building })),
    { label: "Clădire nouă…", value: NEW_BUILDING },
  ];

  return (
    <form onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor={`${id}-code`}>Cod</FieldLabel>
            <Input
              id={`${id}-code`}
              value={form.code}
              onChange={onText("code")}
              maxLength={20}
              placeholder="C201"
              className={controlClass}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-room`}>Sală</FieldLabel>
            <Input
              id={`${id}-room`}
              value={form.room}
              onChange={onText("room")}
              maxLength={20}
              placeholder="201"
              className={controlClass}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-building`}>Clădire</FieldLabel>
            <Select
              items={buildingItems}
              value={newBuilding ? NEW_BUILDING : form.building || null}
              onValueChange={(next) => {
                if (next === NEW_BUILDING) {
                  setNewBuilding(true);
                  setField("building", "");
                } else if (next) {
                  setNewBuilding(false);
                  setField("building", next);
                }
              }}
            >
              <SelectTrigger
                id={`${id}-building`}
                className={selectTriggerClass}
              >
                <SelectValue placeholder="Alege clădirea" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {buildings.map((building) => (
                    <SelectItem key={building} value={building}>
                      {building}
                    </SelectItem>
                  ))}
                </SelectGroup>
                {buildings.length > 0 && <SelectSeparator />}
                <SelectGroup>
                  <SelectItem value={NEW_BUILDING}>Clădire nouă…</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>

        {newBuilding && (
          <Field>
            <FieldLabel htmlFor={`${id}-new-building`}>
              Numele clădirii noi
            </FieldLabel>
            <Input
              id={`${id}-new-building`}
              value={form.building}
              onChange={onText("building")}
              maxLength={50}
              placeholder="Corp F"
              className={controlClass}
            />
          </Field>
        )}

        <Field>
          <FieldLabel htmlFor={`${id}-name`}>Nume</FieldLabel>
          <Input
            id={`${id}-name`}
            value={form.name}
            onChange={onText("name")}
            maxLength={150}
            placeholder="Laboratorul de Rețele de Calculatoare"
            className={controlClass}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field>
            <FieldLabel htmlFor={`${id}-capacity`}>
              Capacitate (locuri)
            </FieldLabel>
            <Input
              id={`${id}-capacity`}
              type="number"
              inputMode="numeric"
              min={1}
              value={form.capacity}
              onChange={onText("capacity")}
              className={controlClass}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-open`}>Program – de la</FieldLabel>
            <TimeSelect
              id={`${id}-open`}
              value={form.open_time}
              onChange={(value) => setField("open_time", value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor={`${id}-close`}>Program – până la</FieldLabel>
            <TimeSelect
              id={`${id}-close`}
              value={form.close_time}
              onChange={(value) => setField("close_time", value)}
            />
          </Field>
        </div>

        <Field>
          <FieldLabel htmlFor={`${id}-description`}>Descriere</FieldLabel>
          <Textarea
            id={`${id}-description`}
            value={form.description}
            onChange={onText("description")}
            rows={3}
            placeholder="Dotări, utilizare…"
            className="rounded-xl bg-card px-4 py-3"
          />
        </Field>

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
            {mutation.isPending
              ? "Se salvează…"
              : laboratory
                ? "Salvează modificările"
                : "Adaugă laboratorul"}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { SlidersHorizontal } from "lucide-react";
import { useId } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { equipmentKey, fetchEquipment } from "@/lib/laboratories";
import type { LaboratoryFilters as Filters } from "@/lib/laboratory-filters";
import { cn } from "@/lib/utils";

type Props = {
  filters: Filters;
  onChange: (changes: Partial<Filters>) => void;
};

/** "Minim locuri": empty = any capacity. */
function CapacityField({ filters, onChange }: Props) {
  const id = useId();
  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>Minim locuri</FieldLabel>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={1}
        placeholder="Oricâte"
        className="h-10 bg-card"
        value={filters.minCapacity ?? ""}
        onChange={(event) => {
          const value = Number.parseInt(event.target.value, 10);
          onChange({ minCapacity: value >= 1 ? value : null });
        }}
      />
    </Field>
  );
}

/** "Dotări": several equipment from the catalog; the lab must have all. */
function EquipmentField({ filters, onChange }: Props) {
  const id = useId();
  const anchor = useComboboxAnchor();
  const catalog = useQuery({
    queryKey: equipmentKey,
    queryFn: fetchEquipment,
    staleTime: 10 * 60 * 1000, // the catalog rarely changes
  });
  const names = new Map(catalog.data?.map((item) => [item.id, item.name]));

  return (
    <Field className="gap-1.5">
      <FieldLabel htmlFor={id}>Dotări</FieldLabel>
      <Combobox
        multiple
        items={catalog.data?.map((item) => item.id) ?? []}
        value={filters.equipmentIds}
        onValueChange={(ids: string[]) => onChange({ equipmentIds: ids })}
        itemToStringLabel={(itemId: string) => names.get(itemId) ?? ""}
      >
        <ComboboxChips ref={anchor} className="min-h-10 bg-card">
          <ComboboxValue>
            {(ids: string[]) =>
              ids.map((itemId) => (
                <ComboboxChip
                  key={itemId}
                  aria-label={names.get(itemId) ?? "Dotare"}
                >
                  {names.get(itemId) ?? "…"}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput
            id={id}
            placeholder={filters.equipmentIds.length ? "" : "Alege dotările"}
            disabled={catalog.isPending || catalog.isError}
          />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          <ComboboxEmpty>Nicio dotare găsită.</ComboboxEmpty>
          <ComboboxList>
            {(itemId: string) => (
              <ComboboxItem key={itemId} value={itemId}>
                {names.get(itemId)}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}

/** The filters next to the search box (prototype 02). */
export function LaboratoryFilters({
  className,
  ...props
}: Props & { className?: string }) {
  return (
    <div
      className={cn(
        "grid gap-4 sm:grid-cols-[10rem_minmax(0,22rem)] sm:items-end",
        className,
      )}
    >
      <CapacityField {...props} />
      <EquipmentField {...props} />
    </div>
  );
}

/** Phones (prototype 02m): the same filters in a bottom sheet. */
export function LaboratoryFiltersDrawer({
  activeFilters,
  onClear,
  ...props
}: Props & { activeFilters: number; onClear: () => void }) {
  return (
    <Drawer showSwipeHandle>
      <DrawerTrigger
        render={<Button variant="outline" size="pill" className="bg-card" />}
      >
        <SlidersHorizontal data-icon="inline-start" />
        Filtre
        {activeFilters > 0 && (
          <Badge variant="brand" className="ml-1 tabular-nums">
            {activeFilters}
          </Badge>
        )}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle className="heading-display text-xl font-black">
            Filtre
          </DrawerTitle>
          <DrawerDescription>
            Clădirea o cauți din câmpul de căutare, de ex. «Corp C».
          </DrawerDescription>
        </DrawerHeader>
        <div className="px-4">
          <LaboratoryFilters {...props} className="sm:grid-cols-1" />
        </div>
        <DrawerFooter className="flex-row">
          <Button
            variant="outline"
            size="pill"
            className="flex-1"
            disabled={activeFilters === 0}
            onClick={onClear}
          >
            Șterge filtrele
          </Button>
          <DrawerClose render={<Button size="pill" className="flex-1" />}>
            Vezi rezultatele
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

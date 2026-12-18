"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search, X } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LaboratoryCard } from "@/components/laboratory-card";
import {
  LaboratoryFilters,
  LaboratoryFiltersDrawer,
} from "@/components/laboratory-filters";
import { LoadError, NoResults, PageNav } from "@/components/list-states";
import { Button } from "@/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/lib/auth";
import { fetchLaboratories, laboratoriesKey } from "@/lib/laboratories";
import { useLaboratoryFilters } from "@/lib/laboratory-filters";
import { enterItem, staggerList } from "@/lib/motion";
import { cn } from "@/lib/utils";

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

// Laboratories list (prototype 02 – Lista laboratoarelor)
export function LaboratoriesBrowser() {
  const { ready, user } = useRequireAuth();
  // search, filters and page live in the URL (reload / shared link keep them)
  const {
    search: searchInput,
    filters,
    page,
    activeFilters,
    setSearch,
    setFilters,
    setPage,
    clearAll,
  } = useLaboratoryFilters();
  // ask the API once the user stops typing
  const search = useDebouncedValue(searchInput.trim(), 300);
  const minCapacity = useDebouncedValue(filters.minCapacity, 300);
  const { equipmentIds } = filters;
  const hasCriteria = searchInput.trim() !== "" || activeFilters > 0;

  const { data, isPending, isError, error, refetch, isPlaceholderData } =
    useQuery({
      queryKey: [
        ...laboratoriesKey,
        { search, minCapacity, equipmentIds, page },
      ],
      queryFn: () =>
        fetchLaboratories({ search, minCapacity, equipmentIds, page }),
      placeholderData: keepPreviousData,
      enabled: ready,
    });

  const clearButton = (
    <Button variant="ghost" size="pill-sm" onClick={clearAll}>
      <X data-icon="inline-start" />
      Șterge filtrele
    </Button>
  );

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  return (
    <>
      <AppHeader user={user} active="/labs" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <p className="animate-enter eyebrow">
          Laboratoare
          {data ? ` · ${data.total} disponibile` : ""}
        </p>
        <h1 className="mt-2 animate-enter heading-display text-4xl delay-75 sm:text-5xl">
          Alege un laborator
        </h1>

        <div className="mt-6 flex animate-enter flex-col gap-4 delay-150 md:flex-row md:flex-wrap md:items-end">
          <div className="flex items-center gap-2">
            <InputGroup className="h-12 max-w-md flex-1 rounded-full bg-card md:w-md md:flex-none">
              <InputGroupAddon className="pl-4">
                <Search />
              </InputGroupAddon>
              <InputGroupInput
                type="search"
                value={searchInput}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Caută după nume, sală sau clădire…"
                aria-label="Caută laboratoare"
              />
            </InputGroup>
            {/* phones: the filters open in a bottom sheet (prototype 02m) */}
            <div className="md:hidden">
              <LaboratoryFiltersDrawer
                filters={filters}
                onChange={setFilters}
                activeFilters={activeFilters}
                onClear={() =>
                  setFilters({ minCapacity: null, equipmentIds: [] })
                }
              />
            </div>
          </div>
          <LaboratoryFilters
            filters={filters}
            onChange={setFilters}
            className="hidden md:grid"
          />
          {hasCriteria && <div className="md:pb-1">{clearButton}</div>}
        </div>

        <div className="mt-6">
          {isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-72 rounded-xl bg-card" />
              ))}
            </div>
          ) : isError ? (
            <LoadError
              title="Nu am putut încărca laboratoarele."
              message={error.message}
              onRetry={() => refetch()}
            />
          ) : data.items.length === 0 ? (
            <NoResults
              title="Niciun laborator găsit"
              description={
                activeFilters > 0
                  ? "Încearcă alte filtre sau alt nume, cod de sală ori clădire."
                  : "Încearcă alt nume, cod de sală sau clădire."
              }
            >
              {hasCriteria && clearButton}
            </NoResults>
          ) : (
            <motion.div
              className={cn(
                "grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3",
                isPlaceholderData && "opacity-60",
              )}
              variants={staggerList()}
              initial="hidden"
              animate="show"
            >
              {data.items.map((laboratory) => (
                <motion.div key={laboratory.id} variants={enterItem}>
                  <LaboratoryCard laboratory={laboratory} />
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>

        {data && data.pages > 1 && (
          <PageNav page={data.page} pages={data.pages} onPageChange={setPage} />
        )}
      </main>
    </>
  );
}

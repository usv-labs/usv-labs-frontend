"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { motion } from "motion/react";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LaboratoryCard } from "@/components/laboratory-card";
import { LoadError, NoResults, PageNav } from "@/components/list-states";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useRequireAuth } from "@/lib/auth";
import { fetchLaboratories, laboratoriesKey } from "@/lib/laboratories";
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
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(searchInput.trim(), 300);

  const { data, isPending, isError, error, refetch, isPlaceholderData } =
    useQuery({
      queryKey: [...laboratoriesKey, { search, page }],
      queryFn: () => fetchLaboratories({ search, page }),
      placeholderData: keepPreviousData,
      enabled: ready,
    });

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

        <InputGroup className="mt-6 h-12 max-w-md animate-enter rounded-full bg-card delay-150">
          <InputGroupAddon className="pl-4">
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            placeholder="Caută după nume sau sală…"
            aria-label="Caută laboratoare"
          />
        </InputGroup>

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
              description="Încearcă alt nume sau cod de sală."
            />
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

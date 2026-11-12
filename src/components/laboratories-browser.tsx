"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LaboratoryCard } from "@/components/laboratory-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import { useRequireAuth } from "@/lib/auth";
import type { Laboratory, Page } from "@/lib/types";

const PAGE_SIZE = 12;

function useDebouncedValue<T>(value: T, delayMs: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function fetchLaboratories(search: string, page: number) {
  const params = new URLSearchParams({
    page: String(page),
    page_size: String(PAGE_SIZE),
  });
  if (search) params.set("search", search);
  return apiFetch<Page<Laboratory>>(`/laboratories?${params}`);
}

// Laboratories list (prototype 02 – Lista laboratoarelor)
export function LaboratoriesBrowser() {
  const { ready, user } = useRequireAuth();
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const search = useDebouncedValue(searchInput.trim(), 300);

  const { data, isPending, isError, error, refetch, isPlaceholderData } =
    useQuery({
      queryKey: ["laboratories", { search, page }],
      queryFn: () => fetchLaboratories(search, page),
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
        <p className="eyebrow">
          Laboratoare
          {data ? ` · ${data.total} disponibile` : ""}
        </p>
        <h1 className="mt-2 heading-display text-4xl sm:text-5xl">
          Alege un laborator
        </h1>

        <div className="relative mt-6 max-w-md">
          <Search
            className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setPage(1);
            }}
            placeholder="Caută după nume sau sală…"
            aria-label="Caută laboratoare"
            className="h-12 rounded-full bg-card pl-13 text-base"
          />
        </div>

        <div className="mt-6">
          {isPending ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => (
                <Skeleton key={index} className="h-72 rounded-xl bg-card" />
              ))}
            </div>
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
          ) : data.items.length === 0 ? (
            <div className="rounded-xl bg-card p-8 text-center">
              <p className="font-semibold">Niciun laborator găsit</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Încearcă alt nume sau cod de sală.
              </p>
            </div>
          ) : (
            <div
              className={`grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${isPlaceholderData ? "opacity-60" : ""}`}
            >
              {data.items.map((laboratory) => (
                <LaboratoryCard key={laboratory.id} laboratory={laboratory} />
              ))}
            </div>
          )}
        </div>

        {data && data.pages > 1 && (
          <nav
            aria-label="Pagini"
            className="mt-8 flex items-center justify-center gap-4"
          >
            <Button
              variant="outline-ink"
              size="icon-pill"
              onClick={() => setPage((current) => current - 1)}
              disabled={page <= 1}
              aria-label="Pagina anterioară"
            >
              <ChevronLeft />
            </Button>
            <span className="text-sm font-semibold">
              Pagina {data.page} din {data.pages}
            </span>
            <Button
              variant="outline-ink"
              size="icon-pill"
              onClick={() => setPage((current) => current + 1)}
              disabled={page >= data.pages}
              aria-label="Pagina următoare"
            >
              <ChevronRight />
            </Button>
          </nav>
        )}
      </main>
    </>
  );
}

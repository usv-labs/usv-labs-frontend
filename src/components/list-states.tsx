"use client";

import { CircleAlert, SearchX } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

/** Failed query: what went wrong + retry. */
export function LoadError({
  title,
  message,
  onRetry,
}: {
  title: string;
  message: string;
  onRetry: () => void;
}) {
  return (
    <Alert variant="destructive" className="p-4">
      <CircleAlert />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-3">
        {message}
        <Button size="pill-sm" onClick={onRetry}>
          Reîncearcă
        </Button>
      </AlertDescription>
    </Alert>
  );
}

/** Nothing to show (empty list or no search results). */
export function NoResults({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <Empty className="rounded-xl bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchX />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
      {children && <EmptyContent>{children}</EmptyContent>}
    </Empty>
  );
}

/** Previous / "Pagina x din y" / next, for client-side page state. */
export function PageNav({
  page,
  pages,
  onPageChange,
}: {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
}) {
  const go =
    (target: number) => (event: React.MouseEvent<HTMLAnchorElement>) => {
      event.preventDefault();
      if (target >= 1 && target <= pages) onPageChange(target);
    };
  const disabled = (isDisabled: boolean) =>
    cn(isDisabled && "pointer-events-none opacity-40");

  return (
    <Pagination className="mt-8">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            text="Anterioară"
            aria-label="Pagina anterioară"
            aria-disabled={page <= 1}
            className={disabled(page <= 1)}
            onClick={go(page - 1)}
          />
        </PaginationItem>
        <PaginationItem>
          <span className="px-3 text-sm font-semibold">
            Pagina {page} din {pages}
          </span>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            href="#"
            text="Următoare"
            aria-label="Pagina următoare"
            aria-disabled={page >= pages}
            className={disabled(page >= pages)}
            onClick={go(page + 1)}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

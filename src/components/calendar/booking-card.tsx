import { Check, Clock, Lock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { formatTimeRange } from "./format";

export type BookingKind = "occupied" | "pending" | "selected";

const KINDS = {
  occupied: {
    title: "Rezervat",
    badge: { label: "Aprobat", variant: "secondary" },
    note: "Indisponibil",
    Icon: Lock,
    card: "border-border border-l-ink bg-card",
  },
  pending: {
    title: "În așteptare",
    badge: { label: "Se poate cere", variant: "warning" },
    note: "Fără răspuns încă",
    Icon: Clock,
    card: "border-dashed border-warning/50 border-l-warning bg-warning/5",
  },
  selected: {
    title: "Selecția ta",
    badge: { label: "Nou", variant: "brand" },
    note: "Clic alături = extinde",
    Icon: Check,
    card: "border-brand/40 border-l-brand bg-card bg-linear-to-b from-brand/10 to-brand/10 shadow-md shadow-brand/10",
  },
} as const;

/**
 * Calendar block in the style of a timetable card: colored bar on the left,
 * time on top, serif title, then a chip and a note as height allows.
 * `rows` is the height in 30-minute slots (decides how much is shown).
 */
export function BookingCard({
  kind,
  start,
  end,
  rows,
  badge,
  className,
  style,
}: {
  kind: BookingKind;
  start: Date;
  end: Date;
  rows: number;
  badge?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { title, note, Icon, card, ...rest } = KINDS[kind];
  const chip = { ...rest.badge, label: badge ?? rest.badge.label };

  return (
    <div
      className={cn(
        "@container flex flex-col gap-1 overflow-hidden rounded-lg border border-l-4 px-2.5 py-1.5 text-left",
        card,
        className,
      )}
      style={style}
    >
      {rows === 1 ? (
        <p className="flex items-center gap-1.5 truncate text-xs">
          <span className="font-serif font-semibold">{title}</span>
          <span className="text-muted-foreground tabular-nums">
            {formatTimeRange(start, end)}
          </span>
        </p>
      ) : (
        <>
          <p className="truncate text-[0.7rem] whitespace-nowrap text-muted-foreground tabular-nums">
            {formatTimeRange(start, end)}
          </p>
          <p className="font-serif text-sm leading-tight font-semibold">
            {title}
          </p>
        </>
      )}
      {rows >= 3 && (
        <div className="hidden flex-wrap gap-1 @[7.5rem]:flex">
          <Badge variant={chip.variant} className="h-5 px-1.5 text-[0.65rem]">
            {chip.label}
          </Badge>
        </div>
      )}
      {rows >= 4 && (
        <p className="hidden items-center gap-1 text-[0.7rem] text-muted-foreground @[7.5rem]:flex">
          <Icon className="size-3 shrink-0" />
          <span className="truncate">{note}</span>
        </p>
      )}
    </div>
  );
}

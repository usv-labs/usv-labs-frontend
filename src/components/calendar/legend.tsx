import { cn } from "@/lib/utils";

const ITEMS = [
  { label: "Liber", dot: "border border-foreground/30" },
  { label: "Ocupat", dot: "bg-ink" },
  { label: "În așteptare", dot: "border border-dashed border-warning" },
  { label: "Selecția ta", dot: "bg-brand" },
];

/** Dot legend under the calendar. */
export function Legend({ className }: { className?: string }) {
  return (
    <ul
      className={cn(
        "flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground",
        className,
      )}
      aria-label="Legendă"
    >
      {ITEMS.map(({ label, dot }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className={cn("size-2.5 rounded-full", dot)} aria-hidden />
          {label}
        </li>
      ))}
    </ul>
  );
}

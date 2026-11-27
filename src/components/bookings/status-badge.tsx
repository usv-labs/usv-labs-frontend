import { Badge } from "@/components/ui/badge";
import type { ReservationStatus } from "@/lib/types";

type BadgeVariant = React.ComponentProps<typeof Badge>["variant"];

// app/core/enums.py → ReservationStatus, as the student reads it
const STATUS: Record<
  ReservationStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "În așteptare", variant: "warning" },
  APPROVED: { label: "Aprobată", variant: "success" },
  REJECTED: { label: "Respinsă", variant: "destructive" },
  CANCELLED: { label: "Anulată", variant: "secondary" },
  EXPIRED: { label: "Expirată", variant: "secondary" },
  COMPLETED: { label: "Încheiată", variant: "outline" },
};

/** Status chip with a dot (prototype 05: "● Aprobată"). */
export function StatusBadge({ status }: { status: ReservationStatus }) {
  const { label, variant } = STATUS[status];
  return (
    <Badge variant={variant}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </Badge>
  );
}

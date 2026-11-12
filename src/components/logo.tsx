import Link from "next/link";

import { cn } from "@/lib/utils";

/** Red "RRM" badge from the prototype; links to the landing page. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Research Resource Manager – pagina principală"
      className={cn(
        "inline-flex h-8 items-center rounded-sm bg-brand px-3.5 text-sm font-black tracking-[0.18em] text-brand-foreground",
        className,
      )}
    >
      RRM
    </Link>
  );
}

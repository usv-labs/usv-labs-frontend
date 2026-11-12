import Link from "next/link";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** Black top bar of the public pages (prototype 00). */
export function SiteHeader() {
  return (
    <header className="bg-ink text-ink-foreground">
      <div className="mx-auto grid h-18 max-w-[1440px] grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-10">
        <nav
          aria-label="Navigare"
          className="flex items-center gap-8 text-xs font-black tracking-wider uppercase"
        >
          <Link
            href="#despre"
            className="hidden text-white/70 transition-colors hover:text-white sm:inline"
          >
            Despre
          </Link>
          <Link
            href="/labs"
            className="text-white/70 transition-colors hover:text-white"
          >
            Laboratoare
          </Link>
        </nav>
        <Logo />
        <div className="flex justify-end">
          <Button
            variant="brand"
            size="pill-sm"
            render={<Link href="/login" />}
            nativeButton={false}
          >
            Intră în cont
          </Button>
        </div>
      </div>
    </header>
  );
}

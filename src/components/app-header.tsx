"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { logout, ROLE_LABELS } from "@/lib/auth";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/labs", label: "Laboratoare", enabled: true },
  { href: "/bookings", label: "Rezervările mele", enabled: false },
];

function initials(user: User) {
  const name = user.display_name ?? user.username;
  return name
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Black top bar of the logged-in app (prototype 02). */
export function AppHeader({ user, active }: { user: User; active: string }) {
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

  return (
    <header className="bg-ink text-ink-foreground">
      <div className="mx-auto flex h-18 max-w-[1440px] items-center gap-6 px-4 sm:px-10">
        <Logo />
        <nav
          aria-label="Navigare principală"
          className="hidden flex-1 justify-center gap-10 text-sm font-black tracking-wider uppercase md:flex"
        >
          {NAV.map((item) =>
            item.enabled ? (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active === item.href ? "page" : undefined}
                className={cn(
                  "relative py-6 transition-colors",
                  active === item.href
                    ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:h-1 after:rounded-full after:bg-brand"
                    : "text-white/60 hover:text-white",
                )}
              >
                {item.label}
              </Link>
            ) : (
              <span
                key={item.href}
                className="cursor-not-allowed py-6 text-white/30"
                title="În curând"
              >
                {item.label}
              </span>
            ),
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3 md:ml-0">
          <span className="flex size-10 items-center justify-center rounded-full bg-brand text-sm font-black">
            {initials(user)}
          </span>
          <div className="hidden leading-tight sm:block">
            <p className="text-sm font-bold">
              {user.display_name ?? user.username}
            </p>
            <p className="text-xs text-white/60">{ROLE_LABELS[user.role]}</p>
          </div>
          <Button
            variant="ghost"
            size="icon-lg"
            onClick={handleLogout}
            aria-label="Ieși din cont"
            title="Ieși din cont"
            className="ml-1 rounded-full text-white/70 hover:bg-white/10 hover:text-white"
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </header>
  );
}

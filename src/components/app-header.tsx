"use client";

import { ChevronDown, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Logo } from "@/components/logo";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logout, ROLE_LABELS } from "@/lib/auth";
import type { User } from "@/lib/types";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; enabled: boolean };

function navFor(user: User): NavItem[] {
  const items: NavItem[] = [
    { href: "/labs", label: "Laboratoare", enabled: true },
    { href: "/bookings", label: "Rezervările mele", enabled: false },
  ];
  if (user.role === "ADMIN") {
    items.push({ href: "/admin/labs", label: "Administrare", enabled: true });
  }
  return items;
}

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
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 px-4 sm:px-10 md:h-18 md:flex-nowrap">
        <Logo className="my-5 md:my-0" />
        {/* desktop: centered in the bar; mobile: its own row under the logo */}
        <nav
          aria-label="Navigare principală"
          className="order-last flex w-full gap-5 overflow-x-auto text-[0.68rem] font-black tracking-wide whitespace-nowrap uppercase md:order-none md:w-auto md:flex-1 md:justify-center md:gap-10 md:text-sm md:tracking-wider"
        >
          {navFor(user).map((item) =>
            item.enabled ? (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active === item.href ? "page" : undefined}
                className={cn(
                  "relative py-3 transition-colors md:py-6",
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
                className="cursor-not-allowed py-3 text-white/30 md:py-6"
                title="În curând"
              >
                {item.label}
              </span>
            ),
          )}
        </nav>
        {/* user menu (prototype: avatar + name + role + chevron) */}
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"
                className="ml-auto h-auto gap-3 rounded-full py-1.5 pr-3 pl-1.5 text-left text-white hover:bg-white/10 hover:text-white aria-expanded:bg-white/10 aria-expanded:text-white md:ml-0"
              />
            }
          >
            <Avatar size="lg">
              <AvatarFallback className="bg-brand font-black text-brand-foreground">
                {initials(user)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="font-bold">
                {user.display_name ?? user.username}
              </span>
              <span className="text-xs font-normal text-white/60">
                {ROLE_LABELS[user.role]}
              </span>
            </span>
            <ChevronDown data-icon="inline-end" className="text-white/60" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <span className="block font-semibold text-foreground">
                  {user.display_name ?? user.username}
                </span>
                <span className="block font-normal">{user.email}</span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                <LogOut />
                Ieși din cont
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

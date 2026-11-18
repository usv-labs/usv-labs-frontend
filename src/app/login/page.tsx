import type { Metadata } from "next";

import { Logo } from "@/components/logo";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = { title: "Autentificare" };

const MONITORS = 5;

// Login page (prototype 01 – Autentificare)
export default function LoginPage() {
  return (
    <main className="grid flex-1 lg:grid-cols-2">
      {/* left: decorative panel, desktop only */}
      <div className="hidden bg-ink p-10 lg:block">
        <div className="relative flex h-full flex-col justify-end overflow-hidden rounded-xl bg-linear-to-br from-brand to-[#f2967a] p-10">
          <div className="absolute inset-x-0 top-1/2 h-1/2 bg-white/10" />
          <div className="absolute inset-x-6 top-1/2 flex -translate-y-full justify-around">
            {Array.from({ length: MONITORS }, (_, index) => (
              <svg
                key={index}
                viewBox="0 0 80 50"
                className="w-16 text-white"
                aria-hidden
              >
                <rect
                  x="16"
                  y="2"
                  width="48"
                  height="32"
                  rx="3"
                  fill="currentColor"
                  fillOpacity="0.35"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <rect x="36" y="34" width="8" height="8" fill="currentColor" />
                <rect x="0" y="44" width="80" height="5" fill="currentColor" />
              </svg>
            ))}
          </div>
          <p className="relative animate-enter heading-display text-6xl text-white delay-200">
            Rezervă.
            <br />
            <span className="text-ink">Lucrează.</span>
          </p>
        </div>
      </div>

      {/* right: form */}
      {/* one centered column (logo, form, footer) at every screen width */}
      <div className="flex px-6 py-8 sm:px-10 sm:py-10">
        <div className="mx-auto flex w-full max-w-md flex-col">
          <Logo className="self-start" />
          <div className="flex flex-1 animate-enter items-center py-12">
            <LoginForm />
          </div>
          <p className="text-xs text-muted-foreground">
            © 2026 Echipa 4 · Universitatea „Ștefan cel Mare” din Suceava
          </p>
        </div>
      </div>
    </main>
  );
}

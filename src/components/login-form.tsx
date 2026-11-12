"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login } from "@/lib/auth";
import { useAuthHydrated, useAuthStore } from "@/stores/auth-store";

const inputClass = "h-12 rounded-full bg-card px-5 text-base";

export function LoginForm() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const hasSession = useAuthStore((state) => state.session !== null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // already logged in → straight to the app
  useEffect(() => {
    if (hydrated && hasSession) router.replace("/labs");
  }, [hydrated, hasSession, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    setError(null);
    setPending(true);
    try {
      await login(
        String(form.get("identifier")).trim(),
        String(form.get("password")),
      );
      // Next keeps this page's state when navigating back to /login (after
      // logout), so leave the form clean instead of stuck on "Se conectează…"
      formElement.reset();
      router.replace("/labs");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Autentificarea a eșuat.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <p className="eyebrow">Bine ai revenit</p>
      <h1 className="mt-3 heading-display text-5xl">Intră în cont</h1>
      <p className="mt-4 text-muted-foreground">
        Folosește contul instituțional USV. Rolul (student sau profesor) este
        stabilit automat.
      </p>

      <Button
        size="pill"
        className="mt-8 h-auto min-h-12 w-full py-3 whitespace-normal"
        disabled
        title="Autentificarea cu Google va fi disponibilă în curând"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black text-brand">
          G
        </span>
        Continuă cu contul Google USV
        <span className="hidden shrink-0 rounded-full bg-white/20 px-2 py-0.5 text-[0.6rem] sm:inline">
          În curând
        </span>
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">
        Sunt acceptate doar adresele @student.usv.ro și adresele cadrelor
        didactice USV.
      </p>

      <div className="my-8 flex items-center gap-4 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
        <span className="h-px flex-1 bg-border" />
        sau cu utilizator și parolă
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="identifier">Utilizator sau e-mail</Label>
          <Input
            id="identifier"
            name="identifier"
            autoComplete="username"
            required
            placeholder="ex. mihai.rusu"
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Parolă</Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          variant="brand"
          size="pill"
          className="mt-2"
          disabled={pending}
        >
          {pending ? "Se conectează…" : "Intră în cont"}
        </Button>
      </form>
    </div>
  );
}

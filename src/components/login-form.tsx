"use client";

import { CircleAlert } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "@/components/ui/field";
import { PasswordInput } from "@/components/password-input";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { login } from "@/lib/auth";
import { useAuthHydrated, useAuthStore } from "@/stores/auth-store";

const inputClass = "h-12 rounded-full bg-card px-5";

export function LoginForm() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const hasSession = useAuthStore((state) => state.session !== null);
  const [password, setPassword] = useState("");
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
      await login(String(form.get("identifier")).trim(), password);
      // Next keeps this page's state when navigating back to /login (after
      // logout), so leave the form clean instead of stuck on "Se conectează…"
      formElement.reset();
      setPassword("");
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

      <form onSubmit={handleSubmit} noValidate className="mt-8">
        <FieldGroup>
          <Field>
            <Button
              type="button"
              size="pill"
              className="h-auto min-h-12 w-full py-3 whitespace-normal"
              disabled
              title="Autentificarea cu Google va fi disponibilă în curând"
            >
              Continuă cu contul Google USV
              <Badge
                variant="secondary"
                className="hidden bg-white/20 text-white sm:inline-flex"
              >
                În curând
              </Badge>
            </Button>
            <FieldDescription>
              Sunt acceptate doar adresele @student.usv.ro și adresele cadrelor
              didactice USV.
            </FieldDescription>
          </Field>

          <FieldSeparator>sau cu utilizator și parolă</FieldSeparator>

          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="identifier">Utilizator sau e-mail</FieldLabel>
            <Input
              id="identifier"
              name="identifier"
              autoComplete="username"
              required
              placeholder="ex. mihai.rusu"
              aria-invalid={error ? true : undefined}
              className={inputClass}
            />
          </Field>
          <Field data-invalid={error ? true : undefined}>
            <FieldLabel htmlFor="password">Parolă</FieldLabel>
            <PasswordInput
              id="password"
              name="password"
              autoComplete="current-password"
              required
              value={password}
              onValueChange={setPassword}
              showRequirements
              aria-invalid={error ? true : undefined}
              groupClassName="h-12 rounded-full bg-card pl-3"
            />
          </Field>

          {error && (
            <Alert variant="destructive">
              <CircleAlert />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <Button type="submit" variant="brand" size="pill" disabled={pending}>
            {pending && <Spinner data-icon="inline-start" />}
            {pending ? "Se conectează…" : "Intră în cont"}
          </Button>
        </FieldGroup>
      </form>
    </div>
  );
}

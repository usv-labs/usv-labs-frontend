"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BellRing, Check } from "lucide-react";
import { useId, useState } from "react";

import { AppHeader } from "@/components/app-header";
import { LoadError } from "@/components/list-states";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { initialsOf, nameOf, ROLE_LABELS, useRequireAuth } from "@/lib/auth";
import {
  DISPLAY_NAME_MAX,
  fetchMe,
  fetchNotificationPreferences,
  NOTIFICATION_TYPES,
  type NotificationPreference,
  type NotificationType,
  notificationPreferencesKey,
  preferencesFor,
  saveNotificationPreferences,
  updateDisplayName,
} from "@/lib/profile";
import type { User, UserRole } from "@/lib/types";

const joined = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Bucharest",
});

const labelClass =
  "text-xs font-bold tracking-widest text-muted-foreground uppercase";

function DisplayNameForm({ user }: { user: User }) {
  const id = useId();
  const [name, setName] = useState(user.display_name ?? "");
  const [missing, setMissing] = useState(false);

  const mutation = useMutation({
    mutationFn: updateDisplayName,
    onSuccess: (updated) =>
      toast.add({
        type: "success",
        title: "Nume salvat",
        description: `Apari în aplicație ca „${nameOf(updated)}”.`,
      }),
  });

  const unchanged = name.trim() === (user.display_name ?? "");
  const error = missing
    ? "Scrie numele care să apară în aplicație."
    : mutation.isError
      ? mutation.error.message
      : null;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setMissing(true);
      return;
    }
    mutation.mutate(name);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={`${id}-name`} className={labelClass}>
          Nume afișat
        </FieldLabel>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Input
            id={`${id}-name`}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setMissing(false);
              mutation.reset();
            }}
            maxLength={DISPLAY_NAME_MAX}
            autoComplete="name"
            placeholder={user.username}
            aria-invalid={error ? true : undefined}
            className="h-12 rounded-full bg-card px-5 sm:flex-1"
          />
          <Button
            type="submit"
            variant="brand"
            size="pill"
            disabled={unchanged || mutation.isPending}
          >
            {mutation.isPending ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Check data-icon="inline-start" />
            )}
            {mutation.isPending ? "Se salvează…" : "Salvează"}
          </Button>
        </div>
        {error ? (
          <FieldError>{error}</FieldError>
        ) : (
          <FieldDescription>
            Așa te văd profesorii și colegii în cereri și rezervări.
          </FieldDescription>
        )}
      </Field>
    </form>
  );
}

function AccountCard({ user }: { user: User }) {
  const details: [label: string, value: string][] = [
    ["Utilizator", user.username],
    ["E-mail", user.email],
    ["Rol", ROLE_LABELS[user.role]],
    ["Cont creat", joined.format(new Date(user.created_at))],
  ];

  return (
    <Card>
      <CardHeader className="flex items-center gap-4">
        <Avatar className="size-14">
          <AvatarFallback className="bg-brand text-lg font-black text-brand-foreground">
            {initialsOf(user)}
          </AvatarFallback>
        </Avatar>
        <div className="flex min-w-0 flex-col gap-1">
          <p className="eyebrow">Datele contului</p>
          <CardTitle className="truncate font-serif text-2xl font-semibold">
            {nameOf(user)}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 text-sm">
          {details.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className={labelClass}>{label}</dt>
              <dd className="min-w-0 break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <Separator />
        {/* new key after a save or a refresh: the field starts from the saved name */}
        <DisplayNameForm key={user.display_name ?? ""} user={user} />
      </CardContent>
    </Card>
  );
}

function PreferenceRow({
  preference,
  disabled,
  onChange,
}: {
  preference: NotificationPreference;
  disabled: boolean;
  onChange: (enabled: boolean) => void;
}) {
  const id = useId();
  const { label, description } = NOTIFICATION_TYPES[preference.type];

  return (
    <li className="flex items-center justify-between gap-6 py-4">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        id={id}
        checked={preference.enabled}
        onCheckedChange={(checked) => onChange(checked)}
        disabled={disabled}
        aria-describedby={`${id}-description`}
      />
    </li>
  );
}

function NotificationsCard({ role }: { role: UserRole }) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: notificationPreferencesKey,
    queryFn: fetchNotificationPreferences,
  });

  // The switch moves at once; the PUT sends the whole state as it is when
  // the request starts. One request at a time (same scope), so a fast second
  // click is sent after the first and the last one wins.
  const mutation = useMutation<
    NotificationPreference[],
    Error,
    { type: NotificationType; enabled: boolean }
  >({
    scope: { id: "notification-preferences" },
    mutationFn: () =>
      saveNotificationPreferences(
        queryClient.getQueryData<NotificationPreference[]>(
          notificationPreferencesKey,
        ) ?? [],
      ),
    onSuccess: (_saved, { type, enabled }) =>
      toast.add({
        type: "success",
        title: enabled ? "Notificări pornite" : "Notificări oprite",
        description: `„${NOTIFICATION_TYPES[type].label}”`,
      }),
    onError: (error) => {
      toast.add({
        type: "error",
        title: "Preferința nu a fost salvată",
        description: error.message,
      });
      // show what the server has
      return queryClient.invalidateQueries({
        queryKey: notificationPreferencesKey,
      });
    },
  });

  function handleChange(type: NotificationType, enabled: boolean) {
    void queryClient.cancelQueries({ queryKey: notificationPreferencesKey });
    queryClient.setQueryData<NotificationPreference[]>(
      notificationPreferencesKey,
      (current) =>
        current?.map((preference) =>
          preference.type === type ? { ...preference, enabled } : preference,
        ),
    );
    mutation.mutate({ type, enabled });
  }

  return (
    <Card>
      <CardHeader>
        <p className="eyebrow">Notificări</p>
        <CardTitle className="flex items-center gap-2 font-serif text-2xl font-semibold">
          <BellRing className="size-5 text-brand" />
          Ce notificări primești
        </CardTitle>
        <CardDescription>
          Notificările apar la clopoțelul din bara de sus. Schimbările se
          salvează imediat.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {query.isPending ? (
          <div className="flex flex-col gap-3" aria-busy="true">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : query.isError ? (
          <LoadError
            title="Preferințele nu s-au încărcat"
            message={query.error.message}
            onRetry={() => query.refetch()}
          />
        ) : (
          <ul className="divide-y">
            {preferencesFor(query.data, role).map((preference) => (
              <PreferenceRow
                key={preference.type}
                preference={preference}
                disabled={query.isFetching && !mutation.isPending}
                onChange={(enabled) => handleChange(preference.type, enabled)}
              />
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// "Profil" (prototype 11 / 11m), opened from the user menu
export function ProfilePage() {
  const { ready, user } = useRequireAuth();

  // fresh account data; also updates the name in the top bar
  useQuery({ queryKey: ["users", "me"], queryFn: fetchMe, enabled: ready });

  if (!ready || !user) {
    return <div className="flex-1" aria-busy="true" />;
  }

  return (
    <>
      <AppHeader user={user} active="/profile" />
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-8 sm:px-10">
        <div className="animate-enter">
          <p className="eyebrow">Contul meu</p>
          <h1 className="mt-2 heading-display text-4xl sm:text-5xl">Profil</h1>
          <p className="mt-2 text-muted-foreground">
            Numele tău în aplicație și notificările pe care le primești.
          </p>
        </div>

        <div className="mt-8 grid animate-enter items-start gap-6 delay-150 lg:grid-cols-2">
          <AccountCard user={user} />
          <NotificationsCard role={user.role} />
        </div>
      </main>
    </>
  );
}

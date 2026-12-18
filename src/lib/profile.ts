import { useAuthStore } from "@/stores/auth-store";

import { apiFetch } from "./api";
import type { User, UserRole } from "./types";

/** Backend `NotificationType` (app/core/enums.py). */
export type NotificationType =
  | "REQUEST_APPROVED"
  | "REQUEST_REJECTED"
  | "RESERVATION_CANCELLED"
  | "WAITLIST_SLOT_FREE"
  | "RESERVATION_REMINDER";

/** GET/PUT /users/me/notification-preferences item. */
export type NotificationPreference = {
  type: NotificationType;
  enabled: boolean;
};

export const DISPLAY_NAME_MAX = 100;

export const notificationPreferencesKey = ["notification-preferences"] as const;

/** Label and description of each type on the profile page. */
export const NOTIFICATION_TYPES: Record<
  NotificationType,
  { label: string; description: string; roles?: UserRole[] }
> = {
  REQUEST_APPROVED: {
    label: "Cerere aprobată",
    description: "Când un profesor îți aprobă o cerere de rezervare.",
    roles: ["STUDENT"],
  },
  REQUEST_REJECTED: {
    label: "Cerere respinsă",
    description: "Când un profesor îți respinge o cerere, cu motivul lui.",
    roles: ["STUDENT"],
  },
  RESERVATION_CANCELLED: {
    label: "Rezervare anulată",
    description: "Când o rezervare de-a ta este anulată.",
  },
  WAITLIST_SLOT_FREE: {
    label: "Interval eliberat",
    description:
      "Când se eliberează un interval pentru care ești pe lista de așteptare.",
  },
  RESERVATION_REMINDER: {
    label: "Reamintire",
    description: "Înainte să înceapă o rezervare de-a ta.",
  },
};

/**
 * Types that can reach this role (only students send requests, so only they
 * hear back about them). Types the page does not know are left out.
 */
export function preferencesFor(
  preferences: NotificationPreference[],
  role: UserRole,
) {
  return preferences.filter((preference) => {
    const known = NOTIFICATION_TYPES[preference.type];
    return known && (!known.roles || known.roles.includes(role));
  });
}

/** GET /users/me; keeps the user in the session (top bar) up to date. */
export async function fetchMe() {
  const user = await apiFetch<User>("/users/me");
  useAuthStore.getState().setUser(user);
  return user;
}

/** PATCH /users/me: the display name is the only field that can change. */
export async function updateDisplayName(displayName: string) {
  const user = await apiFetch<User>("/users/me", {
    method: "PATCH",
    json: { display_name: displayName.trim() },
  });
  useAuthStore.getState().setUser(user);
  return user;
}

export function fetchNotificationPreferences() {
  return apiFetch<NotificationPreference[]>(
    "/users/me/notification-preferences",
  );
}

/** PUT replaces the whole state, so every type is sent. */
export function saveNotificationPreferences(
  preferences: NotificationPreference[],
) {
  return apiFetch<NotificationPreference[]>(
    "/users/me/notification-preferences",
    { method: "PUT", json: { preferences } },
  );
}

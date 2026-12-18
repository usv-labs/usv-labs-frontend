"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { useAuthHydrated, useAuthStore } from "@/stores/auth-store";

import { ApiError, apiFetch } from "./api";
import type { TokenResponse, User, UserRole } from "./types";

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: "Student",
  PROFESSOR: "Profesor",
  ADMIN: "Administrator",
};

/** Name shown in the app: the display name, else the username. */
export function nameOf(user: User) {
  return user.display_name ?? user.username;
}

/** Up to two initials for the avatar ("Mihai Rusu" → "MR"). */
export function initialsOf(user: User) {
  return nameOf(user)
    .split(/[\s.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

/** Username/e-mail + password login against POST /auth/login. */
export async function login(identifier: string, password: string) {
  try {
    const data = await apiFetch<TokenResponse>("/auth/login", {
      method: "POST",
      json: { identifier, password },
      auth: false,
    });
    useAuthStore.getState().setSession({
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      user: data.user,
    });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      throw new ApiError(401, "Utilizator sau parolă greșite.");
    }
    if (error instanceof ApiError && error.status === 429) {
      throw new ApiError(429, "Prea multe încercări. Mai așteaptă un minut.");
    }
    throw error;
  }
}

/** Revokes the refresh token on the backend (best effort) and forgets the session. */
export async function logout() {
  const refreshToken = useAuthStore.getState().session?.refreshToken;
  useAuthStore.getState().clearSession();
  if (refreshToken) {
    await apiFetch("/auth/logout", {
      method: "POST",
      json: { refresh_token: refreshToken },
      auth: false,
    }).catch(() => undefined);
  }
}

/**
 * For pages that need a logged-in user: redirects to /login when there is no
 * session. `ready` is false until the stored session has been read.
 */
export function useRequireAuth() {
  const router = useRouter();
  const hydrated = useAuthHydrated();
  const session = useAuthStore((state) => state.session);

  useEffect(() => {
    if (hydrated && !session) router.replace("/login");
  }, [hydrated, session, router]);

  return { ready: hydrated && session !== null, user: session?.user ?? null };
}

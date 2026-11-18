import { useAuthStore } from "@/stores/auth-store";

import type { AccessTokenResponse } from "./types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/** Error from the backend; `message` is ready to show to the user. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ApiFetchOptions = Omit<RequestInit, "body"> & {
  /** Serialized as JSON. */
  json?: unknown;
  /** Send the access token (default true). */
  auth?: boolean;
};

/**
 * fetch() against the backend API. Adds the bearer token, refreshes it once
 * on 401 and retries; if that fails the session is cleared (the page then
 * redirects to /login).
 */
export async function apiFetch<T>(
  path: string,
  { json, auth = true, headers, ...init }: ApiFetchOptions = {},
): Promise<T> {
  const send = () => {
    const finalHeaders = new Headers(headers);
    if (json !== undefined)
      finalHeaders.set("Content-Type", "application/json");
    const token = useAuthStore.getState().session?.accessToken;
    if (auth && token) finalHeaders.set("Authorization", `Bearer ${token}`);
    return fetch(`${API_URL}${path}`, {
      ...init,
      headers: finalHeaders,
      body: json === undefined ? undefined : JSON.stringify(json),
    });
  };

  let response: Response;
  try {
    response = await send();
    if (response.status === 401 && auth && (await refreshAccessToken())) {
      response = await send();
    }
  } catch {
    throw new ApiError(0, "Serverul nu răspunde. Încearcă din nou.");
  }

  if (response.status === 401 && auth) {
    useAuthStore.getState().clearSession();
  }
  if (!response.ok) {
    throw new ApiError(response.status, await errorMessage(response));
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

// One refresh at a time, even if several requests get a 401 together.
let refreshing: Promise<boolean> | null = null;

function refreshAccessToken(): Promise<boolean> {
  refreshing ??= (async () => {
    const refreshToken = useAuthStore.getState().session?.refreshToken;
    if (!refreshToken) return false;
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!response.ok) return false;
      const data = (await response.json()) as AccessTokenResponse;
      useAuthStore.getState().setAccessToken(data.access_token);
      return true;
    } catch {
      return false;
    } finally {
      refreshing = null;
    }
  })();
  return refreshing;
}

/** FastAPI sends `detail` as a string, or as a list of validation errors. */
async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    if (typeof body.detail === "string") return body.detail;
    if (Array.isArray(body.detail) && body.detail.length > 0) {
      const first = body.detail[0] as { msg?: string };
      if (first.msg) return first.msg;
    }
  } catch {
    // not JSON
  }
  return `Eroare ${response.status}`;
}

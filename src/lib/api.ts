import { useAuthStore } from "@/stores/auth-store";

import type { AccessTokenResponse } from "./types";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000/api/v1";

/**
 * Error from the backend; `message` is ready to show to the user. `code` is
 * the backend's error code when it sent one (e.g. "LATE_CANCELLATION"), and
 * `data` the other fields of an error object (e.g. `penalty_until`).
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly code?: string,
    readonly data: Record<string, unknown> = {},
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
    throw await apiError(response);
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

/**
 * FastAPI sends `detail` as a string, as a list of validation errors, or as
 * an object with a `code` and a ready `message` (e.g. LATE_CANCELLATION).
 */
async function apiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as { detail?: unknown };
    const { detail } = body;
    if (typeof detail === "string") {
      return new ApiError(response.status, detail, detail);
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string };
      if (first.msg) return new ApiError(response.status, first.msg);
    }
    if (detail && typeof detail === "object") {
      const { code, message, ...data } = detail as {
        code?: string;
        message?: string;
      } & Record<string, unknown>;
      if (message) return new ApiError(response.status, message, code, data);
    }
  } catch {
    // not JSON
  }
  return new ApiError(response.status, `Eroare ${response.status}`);
}

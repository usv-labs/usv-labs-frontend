import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

import type { User } from "@/lib/types";

type Session = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

type AuthState = {
  session: Session | null;
  setSession: (session: Session) => void;
  setAccessToken: (accessToken: string) => void;
  /** After the profile changes (display name), so the top bar shows it. */
  setUser: (user: User) => void;
  clearSession: () => void;
};

/** Login session, persisted in localStorage so it survives page reloads. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      session: null,
      setSession: (session) => set({ session }),
      setAccessToken: (accessToken) =>
        set((state) =>
          state.session
            ? { session: { ...state.session, accessToken } }
            : state,
        ),
      setUser: (user) =>
        set((state) =>
          state.session ? { session: { ...state.session, user } } : state,
        ),
      clearSession: () => set({ session: null }),
    }),
    { name: "usv-labs-auth" },
  ),
);

const subscribeToHydration = (onChange: () => void) =>
  useAuthStore.persist.onFinishHydration(onChange);

/**
 * False on the server and until the session has been read from localStorage.
 * Guards redirects so a logged-in user is not sent to /login on first render.
 */
export function useAuthHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToHydration,
    () => useAuthStore.persist.hasHydrated(),
    () => false,
  );
}

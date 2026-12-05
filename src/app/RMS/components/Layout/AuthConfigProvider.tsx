"use client";

import { createContext, useContext, type ReactNode } from "react";

/**
 * Whether Auth0 credentials are configured for this deployment.
 *
 * `PrivateLayout` guards its pages with Auth0's `useUser()`. When the app runs
 * without Auth0 env vars there is no session endpoint to call, so every RMS
 * screen would sit on the loader forever. The RMS layout resolves this on the
 * server and passes it down, letting the guard stand down only in that state —
 * it is not protecting anything when there is no auth to begin with.
 *
 * Defaults to `true` so any consumer rendered outside the provider keeps the
 * guard rather than silently losing it.
 */
const AuthConfiguredContext = createContext(true);

export function AuthConfigProvider({
  configured,
  children,
}: {
  configured: boolean;
  children: ReactNode;
}) {
  return (
    <AuthConfiguredContext.Provider value={configured}>{children}</AuthConfiguredContext.Provider>
  );
}

export function useAuthConfigured(): boolean {
  return useContext(AuthConfiguredContext);
}

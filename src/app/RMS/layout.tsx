import { WorkspaceShell } from "@/features/workspace/WorkspaceShell";
import { backendData } from "@/lib/backend";
import type { ReactNode } from "react";
import { requireSession } from "@/lib/require-session";

import { AuthConfigProvider } from "@/components/Layout/AuthConfigProvider";
import StoreProvider from "@/components/Layout/StoreProvider";

/**
 * RMS segment root.
 *
 * Every RMS screen reads from RTK Query, so the Redux store has to be mounted
 * above them. In the standalone RMS app this lived in its root layout; under
 * the merged platform it belongs here so HRMS routes stay untouched.
 *
 * `AuthConfigProvider` tells `PrivateLayout` whether an Auth0 session endpoint
 * exists at all — see that provider for why the guard stands down without one.
 *
 * RMS is a light-only design. Without the wrapper below these pages inherit
 * `body`, which globals.css darkens under `prefers-color-scheme: dark` — so on
 * a dark-mode machine every RMS screen would render near-black. The colours
 * here are literal utilities, not theme tokens, so they hold either way.
 */
export default async function RmsLayout({ children }: { children: ReactNode }) {
  await requireSession();
  const user = await backendData<{name:string;role:string;roles?:string[]}>("/api/v1/auth/me");
  const authConfigured = Boolean(process.env.AUTH0_DOMAIN && process.env.AUTH0_CLIENT_ID);

  return (
    <AuthConfigProvider configured={authConfigured}>
      <StoreProvider>
        <WorkspaceShell module="RMS" name={user.name} user={user}>{children}</WorkspaceShell>
      </StoreProvider>
    </AuthConfigProvider>
  );
}

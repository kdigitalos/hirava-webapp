import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { SESSION_IDLE_SECONDS } from "@/lib/session-timeout";

let client: Auth0Client | undefined;

/**
 * Returns the shared Auth0 client when `AUTH0_DOMAIN` or `AUTH0_ISSUER_BASE_URL` is configured; otherwise `null`.
 * Avoids constructing `Auth0Client` during build when env vars are absent.
 */
export function getAuth0Client(): Auth0Client | null {
  if (!process.env.AUTH0_DOMAIN && !process.env.AUTH0_ISSUER_BASE_URL) {
    return null;
  }
  client ??= new Auth0Client({
    authorizationParameters: { audience: process.env.AUTH0_AUDIENCE },
    // Server-side backstop for the browser idle timer: a session unused for 15 minutes
    // (closed tab, sleeping laptop) expires even if the page never signs out.
    session: { cookie: { name: "hirava_new_auth0" }, rolling: true, inactivityDuration: SESSION_IDLE_SECONDS },
    transactionCookie: { prefix: "hirava_new_txn_" },
    routes: {
      /** Must match Auth0 Application → Allowed Callback URLs (http://localhost:3001/api/auth/callback) */
      callback: "/api/auth/callback",
      login: "/auth/login",
      profile: "/auth/profile",
      logout: "/auth/logout",
    },
  });
  return client;
}

/** Shared client instance export for compatibility. */
export const auth0 = getAuth0Client();


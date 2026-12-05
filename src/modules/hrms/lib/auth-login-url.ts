/** Post-login route; `src/app/dashboard/page.tsx` splits admin vs employee. */
export const DEFAULT_AUTH_RETURN_TO = "/dashboard";

export function getAuthLoginUrl(returnTo: string = DEFAULT_AUTH_RETURN_TO): string {
  return `/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
}

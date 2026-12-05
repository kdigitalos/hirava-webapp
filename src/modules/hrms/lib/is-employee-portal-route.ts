/** Drops the "/HRMS" mount prefix, so matching works both under it and at root. */
function stripMount(pathname: string): string {
  return pathname.replace(/^\/HRMS(?=\/|$)/i, "") || "/";
}

/** Employee-facing workspace under `/Employee/*` (not the admin HR shell). */
export function isEmployeePortalRoute(pathname: string | null | undefined): boolean {
  if (!pathname) {
    return false;
  }
  const path = stripMount(pathname);
  return path === "/Employee" || path.startsWith("/Employee/");
}

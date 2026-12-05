export const ADMIN_ASK_ME_BASE = "/Admin/AskMe" as const;
export const EMPLOYEE_ASK_ME_BASE = "/Employee/ask-me" as const;

const ADMIN_PREFIX = "/Admin/AskMe";

/** Current Ask Me URL prefix (admin vs employee portal). */
export function askMeBaseFromPathname(pathname: string | null | undefined): string {
  const p = pathname ?? "";
  if (p === "/Employee/ask-me" || p.startsWith("/Employee/ask-me/")) {
    return EMPLOYEE_ASK_ME_BASE;
  }
  if (p.startsWith(ADMIN_PREFIX)) {
    return ADMIN_ASK_ME_BASE;
  }
  return ADMIN_ASK_ME_BASE;
}

/** Rewrites a canonical admin nav href (e.g. `/Admin/AskMe/tickets`) for the active zone. */
/** True when viewing Ask Me under the employee portal (not admin helpdesk). */
export function isEmployeeAskMePortal(pathname: string | null | undefined): boolean {
  const p = pathname ?? "";
  return p === "/Employee/ask-me" || p.startsWith("/Employee/ask-me/");
}

export function resolveAskMeHref(
  adminNavHref: string,
  pathname: string | null | undefined,
): string {
  if (!adminNavHref.startsWith(ADMIN_PREFIX)) {
    return adminNavHref;
  }
  const tail = adminNavHref.slice(ADMIN_PREFIX.length);
  const base = askMeBaseFromPathname(pathname);
  /** Employee home is `/Employee/ask-me` (no `/dashboard` segment). */
  if (base === EMPLOYEE_ASK_ME_BASE && (tail === "/dashboard" || tail === "")) {
    return EMPLOYEE_ASK_ME_BASE;
  }
  return `${base}${tail.startsWith("/") ? tail : `/${tail}`}`;
}

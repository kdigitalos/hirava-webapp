/** Admin shell ESS vs employee portal (`/Employee/*`) — same feature modules, different URL prefix. */
export const ADMIN_ESS_BASE = "/Admin/EmployeeSelfService" as const;
export const EMPLOYEE_ESS_BASE = "/Employee" as const;

export const ESS_BASE_COOKIE = "hirava_new_ess_base";

export function essBaseFromPathname(pathname: string | null | undefined): string {
  const p = (pathname ?? "").replace(/^\/HRMS(?=\/|$)/i, "");
  if (p === "/Employee" || p.startsWith("/Employee/")) {
    return EMPLOYEE_ESS_BASE;
  }
  if (p.startsWith("/Admin/EmployeeSelfService")) {
    return ADMIN_ESS_BASE;
  }
  return ADMIN_ESS_BASE;
}

/** Join base (`/Employee` or `/Admin/EmployeeSelfService`) with a path like `my-tasks/12`. */
export function joinEssPath(base: string, relativePath: string): string {
  const r = relativePath.replace(/^\/+/, "");
  return `${base.startsWith("/HRMS/") ? base : `/HRMS${base}`}/${r}`;
}

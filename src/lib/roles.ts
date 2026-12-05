/**
 * Effective responsibilities returned by the API as `roles` (lowercase): the primary role, roles an
 * administrator added (admin, hr, recruiter, finance, payroll_manager) and data-derived ones (employee, manager,
 * interviewer). The API enforces access; these helpers only decide what navigation to show.
 */
export type RoleCarrier = { role?: string | null; roles?: readonly string[] | null };

export const assignableRoles = ["admin", "hr", "recruiter", "finance", "payroll_manager"] as const;

export const roleLabels: Record<string, string> = {
  admin: "Admin", hr: "HR", recruiter: "Recruiter", finance: "Finance", payroll_manager: "Payroll Manager", manager: "Manager",
  interviewer: "Interviewer", clearance: "Clearance owner", employee: "Employee", candidate: "Candidate",
};

export function rolesOf(user: RoleCarrier | null | undefined): string[] {
  if (!user) return [];
  const roles = user.roles?.length ? user.roles : user.role ? [user.role] : [];
  return [...new Set(roles.map(role => role.toLowerCase()))];
}

export function hasRole(user: RoleCarrier | null | undefined, ...wanted: string[]): boolean {
  const roles = rolesOf(user);
  return wanted.some(role => roles.includes(role));
}

/** Which workspaces and menu groups a user should see. */
export function workspaceAccess(user: RoleCarrier | null | undefined) {
  return {
    hrAdmin: hasRole(user, "admin", "hr"),
    accountAdmin: hasRole(user, "admin"),
    payroll: hasRole(user, "admin", "finance", "payroll_manager"),
    // Managers approve their team; clearance owners sign exit clearances on the same page.
    teamApprovals: hasRole(user, "manager", "clearance"),
    // Recruiting staff get the full RMS; interviewers (including managers on a panel) only their feedback tasks.
    rms: hasRole(user, "admin", "hr", "recruiter", "interviewer"),
    rmsStaff: hasRole(user, "admin", "hr", "recruiter"),
    hrms: hasRole(user, "admin", "hr", "finance", "payroll_manager", "employee", "manager"),
  };
}

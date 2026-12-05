import { UserRole } from "@/generated/prisma/client";

/**
 * Admin shell and `/admin` for HR operators. Reporting managers use the employee portal with
 * team approvals; their manager responsibility comes from the reporting hierarchy.
 */
export function isAdminPanelRole(role: UserRole | null | undefined): boolean {
  return role === UserRole.ADMIN || role === UserRole.HR;
}

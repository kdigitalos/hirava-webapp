/** True on any `/Admin/EmployeeManagement/...` URL (case-insensitive path segments). */
export function isAdminEmployeeManagementRoute(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) return false;
  const parts = pathname.split("/").filter(Boolean);
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (
      parts[i].toLowerCase() === "admin" &&
      parts[i + 1]?.toLowerCase() === "employeemanagement"
    ) {
      return true;
    }
  }
  return false;
}

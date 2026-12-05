/** True on any `/Admin/EmployeeSelfService/...` URL (case-insensitive segments). */
export function isAdminEmployeeSelfServiceRoute(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) return false;
  const parts = pathname.split("/").filter(Boolean);
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (
      parts[i].toLowerCase() === "admin" &&
      parts[i + 1]?.toLowerCase() === "employeeselfservice"
    ) {
      return true;
    }
  }
  return false;
}

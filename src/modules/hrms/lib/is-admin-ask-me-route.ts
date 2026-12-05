/** True on any `/Admin/AskMe/...` URL (case-insensitive path segments). */
export function isAdminAskMeRoute(
  pathname: string | null | undefined,
): boolean {
  if (!pathname) return false;
  const parts = pathname.split("/").filter(Boolean);
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (
      parts[i].toLowerCase() === "admin" &&
      parts[i + 1]?.toLowerCase() === "askme"
    ) {
      return true;
    }
  }
  return false;
}

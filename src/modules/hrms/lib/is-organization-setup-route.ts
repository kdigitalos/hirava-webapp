/** Drops the "/HRMS" mount prefix, so matching works both under it and at root. */
function stripMount(pathname: string): string {
  return pathname.replace(/^\/HRMS(?=\/|$)/i, "") || "/";
}

/** Admin "Setup Organization" area — has its own sidebar, suppresses the HR module rail. */
export function isOrganizationSetupRoute(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  const path = stripMount(pathname);
  return (
    path === "/Admin/OrganizationSetup" ||
    path.startsWith("/Admin/OrganizationSetup/")
  );
}

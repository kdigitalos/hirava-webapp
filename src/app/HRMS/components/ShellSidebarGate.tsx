"use client";

import { usePathname } from "next/navigation";

import { isEmployeePortalRoute } from "@/lib/is-employee-portal-route";
import { isOrganizationSetupRoute } from "@/lib/is-organization-setup-route";

import { ShellSidebar } from "./Sidebar";

type ShellSidebarGateProps = {
  initialPathname?: string;
  /** Only `ADMIN` users get the HR module rail (Onboarding, Exit, etc.). */
  showAdminModuleNav: boolean;
};

/**
 * Admin panel: HR module sidebar (`ShellSidebar`). Employee panel: no module
 * rail — employee routes use `EmployeeSidebar` in their own layout.
 * Uses `usePathname()` because `x-pathname` from proxy is not always present on RSC.
 */
export function ShellSidebarGate({
  initialPathname = "",
  showAdminModuleNav,
}: ShellSidebarGateProps) {
  const pathname = usePathname();
  const effective = pathname || initialPathname;

  if (isEmployeePortalRoute(effective)) {
    return null;
  }
  if (isOrganizationSetupRoute(effective)) {
    return null;
  }
  const isAdminRoute = effective.toLowerCase().includes("/admin");
  if (!showAdminModuleNav && !isAdminRoute) {
    return null;
  }
  return <ShellSidebar initialPathname={initialPathname} />;
}


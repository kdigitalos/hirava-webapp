"use client";
import { HvRouteSubnav } from "@/features/org/HvRouteSubnav";
import { useAccountNavigation } from "@/features/auth/AccountNavigationContext";
import { organizationSetupNav } from "@/config/organization-setup-nav";
export function OrgSetupSidebar() {
 const accountAccess = useAccountNavigation();
 return <HvRouteSubnav title="Organization Setup" items={organizationSetupNav.filter(item => accountAccess || !(item.href.endsWith("/user-access") || item.href.endsWith("/roles-permissions") || item.href.endsWith("/integrations")))} />;
}

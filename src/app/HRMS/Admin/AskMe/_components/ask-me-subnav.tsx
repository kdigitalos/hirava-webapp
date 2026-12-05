"use client";

import { usePathname } from "next/navigation";

import { HvRouteSubnav } from "@/features/org/HvRouteSubnav";
import { askMeNav } from "@/config/ask-me-nav";
import { isEmployeeAskMePortal, resolveAskMeHref } from "@/lib/ask-me-base";

/** Subnav entries shown in the employee portal (no settings / roles / reports). */
const EMPLOYEE_ASK_ME_NAV_HREFS = new Set([
  "/Admin/AskMe/dashboard",
  "/Admin/AskMe/tickets",
  "/Admin/AskMe/knowledge-base",
]);

export function AskMeSubnav() {
  const pathname = usePathname();
  const navItems = isEmployeeAskMePortal(pathname)
    ? askMeNav.filter((item) => EMPLOYEE_ASK_ME_NAV_HREFS.has(item.href))
    : askMeNav;

  return <HvRouteSubnav title="Ask Me helpdesk" items={navItems.map(item => ({...item, href: resolveAskMeHref(item.href, pathname)}))} />;
}

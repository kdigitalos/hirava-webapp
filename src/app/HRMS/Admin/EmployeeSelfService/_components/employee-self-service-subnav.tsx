"use client";
import { HvRouteSubnav } from "@/features/org/HvRouteSubnav";
import { employeeSelfServiceNav } from "@/config/employee-self-service-nav";
import { usePathname } from "next/navigation";
import { essBaseFromPathname } from "@/lib/ess-base";
export function EmployeeSelfServiceSubnav() {
 const pathname = usePathname();
 const normalizedPath = pathname.replace(/^\/HRMS(?=\/|$)/i, "");
 const base = essBaseFromPathname(normalizedPath);
 return <HvRouteSubnav title="Employee self service" items={employeeSelfServiceNav.map(item => {
  const href = item.href === "/Employee/Dashboard" ? `${base}/dashboard` : item.href.replace(/^\/Employee/, base);
  return {...item, href, active: href.endsWith("/dashboard") ? normalizedPath.toLowerCase() === href.toLowerCase() || normalizedPath === base : normalizedPath === href || normalizedPath.startsWith(`${href}/`)};
 })} />;
}

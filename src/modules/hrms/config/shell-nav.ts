import type { StaticImageData } from "next/image";

import askme from "@/assets/askme.png";
import attendance from "@/assets/attendance.png";
import employeeSelfServiceIcon from "@/assets/ci_calendar-days (1).png";
import assetManagementIcon from "@/assets/tabler_file-.png";
import dashboard from "@/assets/dashboard.png";
import employee from "@/assets/employee.png";
import offboarding from "@/assets/offboarding.png";
import onboarding from "@/assets/onboarding.png";
import payroll from "@/assets/payroll.png";

export type ShellNavItem = {
  href: string;
  label: string;
  icon: StaticImageData;
  /**
   * When set, item is active when pathname starts with this prefix.
   * Compared with the /HRMS mount prefix stripped from both sides, so it
   * matches whether or not the value carries it.
   */
  activePathPrefix?: string;
};

export const shellNav: ShellNavItem[] = [
  { href: "/HRMS/admin/dashboard", label: "Dashboard", icon: dashboard },
  { href: "/HRMS/payroll", label: "Payroll", icon: payroll, activePathPrefix: "/HRMS/payroll" },
  { href: "/HRMS/Admin/OrganizationSetup/user-access", label: "Account Access", icon: employee,
    activePathPrefix: "/HRMS/Admin/OrganizationSetup" },
  {
    href: "/HRMS/Admin/Onboarding/dashboard",
    label: "On Boarding",
    icon: onboarding,
    activePathPrefix: "/HRMS/Admin/Onboarding",
  },
  {
    href: "/HRMS/Admin/ExitManagement/dashboard",
    label: "Exit Management",
    icon: offboarding,
    activePathPrefix: "/HRMS/Admin/ExitManagement",
  },
  {
    href: "/HRMS/Admin/EmployeeManagement/employee-directory",
    label: "Employee Management",
    icon: employee,
    activePathPrefix: "/HRMS/Admin/EmployeeManagement",
  },
  {
    href: "/HRMS/Admin/Recruitment/job-openings",
    label: "Recruitment",
    icon: onboarding,
    activePathPrefix: "/HRMS/Admin/Recruitment",
  },
  {
    href: "/HRMS/Admin/EmployeeSelfService/dashboard",
    label: "Employee Self service",
    icon: employeeSelfServiceIcon,
    activePathPrefix: "/HRMS/Admin/EmployeeSelfService",
  },
  {
    href: "/HRMS/Admin/AssetManagement/asset-categories",
    label: "Asset Management",
    icon: assetManagementIcon,
    activePathPrefix: "/HRMS/Admin/AssetManagement",
  },
  {
    href: "/HRMS/Admin/AttendanceLeave/policy-configuration",
    label: "Attendance & Leave",
    icon: attendance,
    activePathPrefix: "/HRMS/Admin/AttendanceLeave",
  },
  {
    href: "/HRMS/Admin/AskMe/dashboard",
    label: "Ask Me",
    icon: askme,
    activePathPrefix: "/HRMS/Admin/AskMe",
  },
];

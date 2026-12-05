export type ExitManagementNavItem = {
  href: string;
  label: string;
};

export const exitManagementNav: ExitManagementNavItem[] = [
  { href: "/Admin/ExitManagement/dashboard", label: "Dashboard" },
  { href: "/Admin/ExitManagement/templates", label: "Templates" },
  { href: "/Admin/ExitManagement/exit-employees", label: "Exit Employees" },
  {
    href: "/Admin/ExitManagement/full-final-settlement",
    label: "Full & Final Settlement",
  },
  { href: "/Admin/ExitManagement/clearance-owners", label: "Clearance Owners" },
];

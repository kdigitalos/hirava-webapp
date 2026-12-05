export type EmployeeSelfServiceNavItem = {
  href: string;
  label: string;
};

export const employeeSelfServiceNav: EmployeeSelfServiceNavItem[] = [
  { href: "/Employee/Dashboard", label: "Dashboard" },
  { href: "/Employee/my-profile", label: "My profile" },
  { href: "/Employee/my-tasks", label: "My tasks" },
  {
    href: "/Employee/leaves-management",
    label: "Leaves & Management",
  },
  {
    href: "/Employee/payslips-docs",
    label: "Payslips & Docs",
  },
];

export type EmployeeManagementNavItem = {
  href: string;
  label: string;
};

export const employeeManagementNav: EmployeeManagementNavItem[] = [
  {
    href: "/Admin/EmployeeManagement/employee-directory",
    label: "Employee Directory",
  },
  {
    href: "/Admin/EmployeeManagement/probation-management",
    label: "Probation Management",
  },
  {
    href: "/Admin/EmployeeManagement/profile-management",
    label: "Profile Management",
  },
  {
    href: "/Admin/EmployeeManagement/document-repository",
    label: "Document Repository",
  },
  {
    href: "/Admin/EmployeeManagement/self-service-requests",
    label: "Self-Service Requests",
  },
];

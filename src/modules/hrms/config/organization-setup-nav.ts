export type OrganizationSetupNavItem = {
  href: string;
  label: string;
  description: string;
  icon:
    | "dashboard"
    | "globe"
    | "building"
    | "briefcase"
    | "chart"
    | "shield"
    | "users"
    | "lock";
};

export const organizationSetupNav: OrganizationSetupNavItem[] = [
  { href: "/Admin/OrganizationSetup/user-access", label: "Account Access", description: "Invite people and manage login access", icon: "users" },
  {
    href: "/Admin/OrganizationSetup/dashboard",
    label: "Dashboard",
    description: "Organizational Setup",
    icon: "dashboard",
  },
  {
    href: "/Admin/OrganizationSetup/company-profile",
    label: "Company Profile",
    description: "Basic company information",
    icon: "globe",
  },
  {
    href: "/Admin/OrganizationSetup/branches",
    label: "Branches",
    description: "Manage Locations",
    icon: "building",
  },
  {
    href: "/Admin/OrganizationSetup/departments",
    label: "Department & Designations",
    description: "Organizational structure",
    icon: "briefcase",
  },
  {
    href: "/Admin/OrganizationSetup/reporting-hierarchy",
    label: "Reporting Hierarchy",
    description: "Organization chart",
    icon: "chart",
  },
  {
    href: "/Admin/OrganizationSetup/roles-permissions",
    label: "Roles & Permissions",
    description: "Access control",
    icon: "shield",
  },
  {
    href: "/Admin/OrganizationSetup/approval-rules",
    label: "Approval Rules",
    description: "Who approves leave, claims and more",
    icon: "shield",
  },
  {
    href: "/Admin/OrganizationSetup/manager-mapping",
    label: "Manager Mapping",
    description: "Employee Manager Assignments",
    icon: "users",
  },
  {
    href: "/Admin/OrganizationSetup/privacy-policy",
    label: "Privacy Policy",
    description: "Manage and monitor privacy policies",
    icon: "lock",
  },
  {
    href: "/Admin/OrganizationSetup/integrations",
    label: "Integrations",
    description: "Your AI provider key and email delivery",
    icon: "shield",
  },
];

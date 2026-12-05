import type {
  StatKey,
} from "./dashboard-types";

export const STAT_DEFS: {
  label: string;
  iconColor: string;
  iconBg: string;
  icon: "groups" | "clock" | "person-warning" | "warning";
  key: StatKey;
}[] = [
  {
    label: "Active Groups",
    key: "activeGroups",
    iconColor: "text-indigo-500",
    iconBg: "bg-indigo-500/10",
    icon: "groups",
  },
  {
    label: "Candidates in Progress",
    key: "candidatesInProgress",
    iconColor: "text-[#22C55E]",
    iconBg: "bg-[#DCFCE7]",
    icon: "clock",
  },
  {
    label: "Open Offboarding Cases",
    key: "openOffboardingCases",
    iconColor: "text-[#EF4444]",
    iconBg: "bg-[#FEE2E2]",
    icon: "person-warning",
  },
  {
    label: "Tasks Overdue",
    key: "tasksOverdue",
    iconColor: "text-[#F97316]",
    iconBg: "bg-[#FFEDD5]",
    icon: "warning",
  },
  {
    label: "Employee In Probation",
    key: "employeesInProbation",
    iconColor: "text-[#F97316]",
    iconBg: "bg-[#FFEDD5]",
    icon: "warning",
  },
];

export const QUICK_ACTIONS: {
  label: string;
  icon: string;
  href?: string;
}[] = [
  { label: "Create New Candidates", icon: "add-person", href: "/HRMS/Admin/Onboarding/candidates" },
  { label: "Create New Group", icon: "people", href: "/HRMS/Admin/Onboarding/groups/create" },
  { label: "Create Template", icon: "grid", href: "/HRMS/Admin/Onboarding/templates/create" },
  { label: "Create Case", icon: "plus", href: "/HRMS/Admin/ExitManagement/exit-employees" },
  { label: "Templates & Stages", icon: "document", href: "/HRMS/Admin/Onboarding/templates" },
  { label: "View Groups", icon: "audit", href: "/HRMS/Admin/Onboarding/groups" },
];

export const FILTER_OPTIONS: {
  key: "team" | "location" | "status" | "owner" | "dateRange";
  label: string;
  options: { value: string; label: string }[];
}[] = [
  {
    key: "team",
    label: "team",
    options: [
      { value: "", label: "All Team" },
      { value: "hr", label: "HR" },
      { value: "engineering", label: "Engineering" },
      { value: "sales", label: "Sales" },
      { value: "marketing", label: "Marketing" },
      { value: "operations", label: "Operations" },
      { value: "finance", label: "Finance" },
    ],
  },
  {
    key: "location",
    label: "Location",
    options: [
      { value: "", label: "All Location" },
      { value: "hyderabad", label: "Hyderabad" },
      { value: "bangalore", label: "Bangalore" },
      { value: "chennai", label: "Chennai" },
      { value: "mumbai", label: "Mumbai" },
      { value: "remote", label: "Remote" },
      { value: "client location", label: "Client Location" },
      { value: "head office", label: "Head Office" },
    ],
  },
  {
    key: "status",
    label: "Status",
    options: [
      { value: "", label: "All Status" },
      { value: "not-started", label: "Not Started" },
      { value: "in-progress", label: "In Progress" },
      { value: "pending-approval", label: "Pending Approval" },
      { value: "rejected", label: "Rejected" },
      { value: "completed", label: "Completed" },
    ],
  },
  {
    key: "owner",
    label: "Owner",
    options: [
      { value: "", label: "All Owner" },
      { value: "me", label: "Me" },
      { value: "my-team", label: "My Team" },
      { value: "hr manager", label: "HR Manager" },
      { value: "recruiter", label: "Recruiter" },
      { value: "team lead", label: "Team Lead" },
    ],
  },
  {
    key: "dateRange",
    label: "Date Range",
    options: [
      { value: "", label: "All Time" },
      { value: "today", label: "Today" },
      { value: "7d", label: "Last 7 Days" },
      { value: "30d", label: "Last 30 Days" },
      { value: "90d", label: "Last 90 Days" },
      { value: "this-month", label: "This Month" },
      { value: "this-quarter", label: "This Quarter" },
      { value: "this-year", label: "This Year" },
    ],
  },
];


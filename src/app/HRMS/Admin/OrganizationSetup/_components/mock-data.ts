export type Stat = {
  key: string;
  value: string;
  label: string;
  iconBg: string;
  iconColor: string;
};

export type HealthItem = {
  label: string;
  status: "ok" | "warning";
  highlight?: string;
};

export type HierarchyNode = {
  id: string;
  title: string;
  subtitle: string;
  tone: "ceo" | "director" | "team";
  children?: HierarchyNode[];
};

export type DepartmentSlice = {
  label: string;
  value: number;
  color: string;
};

export type LocationBar = {
  label: string;
  value: number;
};

export type DesignationBar = {
  label: string;
  value: number;
  color: string;
};

export type CostCenterRow = {
  name: string;
  employees: number;
  allocation: string;
};

export type RecentChange = {
  id: string;
  actorInitials: string;
  actorName: string;
  title: string;
  when: string;
  avatarBg: string;
  icon: "building" | "users" | "location" | "briefcase" | "merge";
};

export type BranchStats = {
  total: number;
  active: number;
  employees: number;
  countries: number;
};

export type Branch = {
  id: string;
  name: string;
  code: string;
  location: string;
  head: string;
  email: string;
  phone: string;
  employees: number;
  status: "Active" | "In Active";
};

export type Designation = {
  id: string;
  title: string;
  subtitle: string;
  level: number;
  employees: number;
};

export type Department = {
  id: string;
  name: string;
  code: string;
  description: string;
  employees: number;
  designations: Designation[];
};

export type PermissionModule = {
  key: string;
  name: string;
  subtitle: string;
};

export type CrudPermission = {
  create: boolean;
  read: boolean;
  update: boolean;
  delete: boolean;
};

export type Role = {
  id: string;
  name: string;
  description: string;
  userCount: number;
  isSystem: boolean;
  isDefault: boolean;
  permissions: Record<string, CrudPermission>;
};

export type RolesStats = {
  totalRoles: number;
  customRoles: number;
  totalUsers: number;
  modules: number;
};

export type ManagerMappingStats = {
  totalEmployees: number;
  mapped: number;
  unmapped: number;
  managers: number;
};

export type ManagerMappingRow = {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  currentManager: string | null;
  assignedManager: string | null;
};

export type ManagerOption = {
  id: string;
  label: string;
};

export type PrivacyPolicyRow = {
  id: string;
  title: string;
  description: string;
  type: string;
  applicableTo: string;
  lastUpdated: string;
  status: "Active" | "Inactive" | "Draft";
};

export const stats: Stat[] = [
  { key: "bu",   value: "8",   label: "Total Business Units",       iconBg: "bg-blue-50",    iconColor: "text-blue-500" },
  { key: "dep",  value: "24",  label: "Departments Count",          iconBg: "bg-emerald-50", iconColor: "text-emerald-500" },
  { key: "loc",  value: "5",   label: "Active Locations",           iconBg: "bg-orange-50",  iconColor: "text-orange-500" },
  { key: "dl",   value: "12",  label: "Designation Levels",         iconBg: "bg-rose-50",    iconColor: "text-rose-500" },
  { key: "cc",   value: "6",   label: "Cost Centers",               iconBg: "bg-pink-50",    iconColor: "text-pink-500" },
  { key: "asn",  value: "94%", label: "Employees Assigned to Structure", iconBg: "bg-violet-50", iconColor: "text-violet-500" },
];

export const healthItems: HealthItem[] = [
  { label: "Departments mapped to business units", status: "ok" },
  { label: "Managers assigned to departments",     status: "ok" },
  { label: "Employees assigned to designations",   status: "warning", highlight: "87%" },
  { label: "Locations mapped to employees",        status: "ok" },
  { label: "Cost centers assigned to payroll",     status: "warning", highlight: "92%" },
];

export const hierarchy: HierarchyNode = {
  id: "ceo",
  title: "Priya Sharma",
  subtitle: "CEO",
  tone: "ceo",
  children: [
    {
      id: "eng",
      title: "Rajesh Kumar",
      subtitle: "Director of Engineering",
      tone: "director",
      children: [
        { id: "eng-mgr",   title: "Engineering Managers", subtitle: "4 Managers",  tone: "team" },
        { id: "eng-staff", title: "Engineers",            subtitle: "32 Employees", tone: "team" },
      ],
    },
    {
      id: "ops",
      title: "Ananya Iyer",
      subtitle: "Director of Operations",
      tone: "director",
      children: [
        { id: "ops-mgr",   title: "Operations Managers", subtitle: "3 Managers",  tone: "team" },
        { id: "ops-staff", title: "Staff",               subtitle: "24 Employees", tone: "team" },
      ],
    },
    {
      id: "sales",
      title: "Vikram Patel",
      subtitle: "Director of Sales",
      tone: "director",
      children: [
        { id: "sales-mgr",   title: "Sales Managers", subtitle: "5 Managers",  tone: "team" },
        { id: "sales-staff", title: "Sales Team",     subtitle: "28 Employees", tone: "team" },
      ],
    },
  ],
};

export const departmentDistribution: DepartmentSlice[] = [
  { label: "Engineering",      value: 45, color: "#3B82F6" },
  { label: "Sales & Marketing", value: 25, color: "#10B981" },
  { label: "Operations",       value: 18, color: "#F59E0B" },
  { label: "HR & Admin",       value: 8,  color: "var(--ac-light,#8b5cf6)" },
  { label: "Finance",          value: 4,  color: "#EF4444" },
];

export const locationBars: LocationBar[] = [
  { label: "Bangalore", value: 52 },
  { label: "Mumbai",    value: 38 },
  { label: "Pune",      value: 23 },
  { label: "Hyderabad", value: 18 },
  { label: "Delhi NCR", value: 12 },
];

export const designationBars: DesignationBar[] = [
  { label: "Senior",   value: 18, color: "#EF4444" },
  { label: "Mid-level", value: 52, color: "#F59E0B" },
  { label: "Junior",   value: 73, color: "#10B981" },
];

export const costCenters: CostCenterRow[] = [
  { name: "Engineering - R&D",  employees: 45, allocation: "31.5%" },
  { name: "Sales Operations",   employees: 28, allocation: "19.6%" },
  { name: "Marketing",          employees: 22, allocation: "15.4%" },
  { name: "Customer Support",   employees: 18, allocation: "12.6%" },
  { name: "Administration",     employees: 16, allocation: "11.2%" },
  { name: "Finance & Accounting", employees: 14, allocation: "9.7%" },
];

export const branchStats: BranchStats = {
  total: 4,
  active: 10,
  employees: 550,
  countries: 3,
};

export const branches: Branch[] = [
  { id: "b1", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "Active"    },
  { id: "b2", name: "Bangalore Office", code: "BG-002", location: "Bangalore, Karnataka, India.",   head: "Jai",   email: "jai@techsolutions.com",   phone: "+91 98745691239", employees: 150, status: "Active"    },
  { id: "b3", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "Active"    },
  { id: "b4", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "In Active" },
  { id: "b5", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "In Active" },
  { id: "b6", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "Active"    },
  { id: "b7", name: "Headquarters",    code: "HQ-001", location: "Hyderabad, Telangana, India.",   head: "Aseem", email: "aseem@techsolutions.com", phone: "+91 98745691239", employees: 201, status: "Active"    },
];

export const departments: Department[] = [
  {
    id: "eng",
    name: "Engineering",
    code: "ENG",
    description: "Software development and technical operations",
    employees: 145,
    designations: [
      { id: "eng-1", title: "VP of Engineering",   subtitle: "Head of Engineering",   level: 1, employees: 1  },
      { id: "eng-2", title: "Engineering Manager", subtitle: "Team lead",             level: 2, employees: 8  },
      { id: "eng-3", title: "Senior Engineer",     subtitle: "Senior technical role", level: 3, employees: 35 },
      { id: "eng-4", title: "Software Engineer",   subtitle: "Mid-level engineer",    level: 4, employees: 67 },
      { id: "eng-5", title: "Junior Engineer",     subtitle: "Entry level",           level: 5, employees: 34 },
    ],
  },
  {
    id: "pm",
    name: "Product Management",
    code: "PM",
    description: "Product strategy and roadmap execution",
    employees: 28,
    designations: [
      { id: "pm-1", title: "VP of Product",       subtitle: "Head of Product",     level: 1, employees: 1  },
      { id: "pm-2", title: "Senior Product Manager", subtitle: "Senior role",      level: 2, employees: 6  },
      { id: "pm-3", title: "Product Manager",     subtitle: "Mid-level PM",        level: 3, employees: 12 },
      { id: "pm-4", title: "Associate Product Manager", subtitle: "Entry level",   level: 4, employees: 9  },
    ],
  },
  {
    id: "hr",
    name: "Human Resources",
    code: "HR",
    description: "People operations and talent management",
    employees: 28,
    designations: [
      { id: "hr-1", title: "HR Director",  subtitle: "Head of HR",         level: 1, employees: 1  },
      { id: "hr-2", title: "HR Manager",   subtitle: "Team lead",          level: 2, employees: 4  },
      { id: "hr-3", title: "HR Specialist", subtitle: "Senior specialist", level: 3, employees: 12 },
      { id: "hr-4", title: "HR Associate", subtitle: "Entry level",        level: 4, employees: 11 },
    ],
  },
  {
    id: "sales",
    name: "Sales",
    code: "SALES",
    description: "Revenue generation and client relationships",
    employees: 28,
    designations: [
      { id: "sales-1", title: "VP of Sales",        subtitle: "Head of Sales",        level: 1, employees: 1  },
      { id: "sales-2", title: "Sales Director",     subtitle: "Regional lead",        level: 2, employees: 3  },
      { id: "sales-3", title: "Senior Sales Manager", subtitle: "Senior role",        level: 3, employees: 8  },
      { id: "sales-4", title: "Sales Executive",    subtitle: "Field sales",          level: 4, employees: 16 },
    ],
  },
];

export const permissionModules: PermissionModule[] = [
  { key: "dashboard",  name: "Dashboard",        subtitle: "View And Manage Dashboard" },
  { key: "employees",  name: "Employees",        subtitle: "Employee Management" },
  { key: "attendance", name: "Attendance",       subtitle: "Attendance Tracking" },
  { key: "leave",      name: "Leave Management", subtitle: "Leave Requests And Approvals" },
  { key: "payroll",    name: "Payroll",          subtitle: "Salary And Payroll Processing" },
  { key: "performance", name: "Performance",     subtitle: "Performances Reviews" },
  { key: "recruitment", name: "Recruitment",     subtitle: "Hiring And Recruitment" },
  { key: "training",   name: "Training",         subtitle: "Trainings Program" },
  { key: "reports",    name: "Reports",          subtitle: "Analytics And Reports" },
  { key: "settings",   name: "Settings",         subtitle: "System Configuration" },
];

function allPermissions(value: boolean): Record<string, CrudPermission> {
  const out: Record<string, CrudPermission> = {};
  for (const m of permissionModules) {
    out[m.key] = { create: value, read: value, update: value, delete: value };
  }
  return out;
}

function readOnlyExcept(
  overrides: Record<string, Partial<CrudPermission>>,
): Record<string, CrudPermission> {
  const out: Record<string, CrudPermission> = {};
  for (const m of permissionModules) {
    out[m.key] = { create: false, read: true, update: false, delete: false, ...overrides[m.key] };
  }
  return out;
}

const FULL: CrudPermission = {
  create: true,
  read: true,
  update: true,
  delete: true,
};

/** HR Manager: broad operational access; payroll limited (no create/delete payroll runs); settings read-only aside from viewing. */
const HR_MANAGER_PERMISSIONS: Record<string, CrudPermission> = {
  dashboard: FULL,
  employees: FULL,
  attendance: FULL,
  leave: FULL,
  payroll: { create: false, read: true, update: true, delete: false },
  performance: FULL,
  recruitment: FULL,
  training: FULL,
  reports: FULL,
  settings: { create: false, read: true, update: false, delete: false },
};

export const rolesStats: RolesStats = {
  totalRoles: 4,
  customRoles: 2,
  totalUsers: 550,
  modules: permissionModules.length,
};

export const roles: Role[] = [
  {
    id: "super-admin",
    name: "Super Admin",
    description: "Full system access with all permissions",
    userCount: 3,
    isSystem: true,
    isDefault: true,
    permissions: allPermissions(true),
  },
  {
    id: "hr-manager",
    name: "HR Manager",
    description: "Human resources management with employee access",
    userCount: 8,
    isSystem: false,
    isDefault: false,
    permissions: HR_MANAGER_PERMISSIONS as Role["permissions"],
  },
  {
    id: "team-lead",
    name: "Team Lead",
    description: "Team management with limited permissions",
    userCount: 24,
    isSystem: false,
    isDefault: false,
    permissions: readOnlyExcept({
      performance: { create: true, read: true, update: true },
    }),
  },
  {
    id: "employee",
    name: "Employee",
    description: "Basic employee self-service access",
    userCount: 642,
    isSystem: true,
    isDefault: true,
    permissions: readOnlyExcept({
      attendance: { read: true },
      leave:      { create: true, read: true },
    }),
  },
];

export const permissionGuidelines: string[] = [
  "Changes to permissions take effect immediately for all users with this role",
  "System roles (Default) cannot be deleted but can be modified",
  "Always test permission changes with a non-admin account before deploying",
  "Deleting sensitive permissions (like Payroll) requires admin approval",
];

export const managerMappingStats: ManagerMappingStats = {
  totalEmployees: 10,
  mapped: 7,
  unmapped: 550,
  managers: 3,
};

export const managerOptions: ManagerOption[] = [
  { id: "mgr-vyshnavi", label: "Vyshnavi - Engineering Manager" },
  { id: "mgr-avinash",  label: "Avinash- Engineering Manager" },
  { id: "mgr-priya",    label: "Priya - HR Manager" },
  { id: "mgr-rajesh",   label: "Rajesh - Sales Lead" },
];

export const managerMappingRows: ManagerMappingRow[] = [
  { id: "mm-1", name: "Hemanth Sai", email: "hemanthsai@Techcorp.Com", department: "Engineering", designation: "Senior Engineer",  currentManager: "Vyshnavi", assignedManager: "mgr-vyshnavi" },
  { id: "mm-2", name: "Hemanth Sai", email: "hemanthsai@Techcorp.Com", department: "Engineering", designation: "Senior Engineer",  currentManager: "Vyshnavi", assignedManager: "mgr-avinash" },
  { id: "mm-3", name: "Bhavan",      email: "bhavan@Techcorp.Com",     department: "Product",     designation: "Senior Engineer",  currentManager: "Avinash",  assignedManager: "mgr-avinash" },
  { id: "mm-4", name: "Bhavan",      email: "bhavan@Techcorp.Com",     department: "HR",          designation: "HR Specialist",    currentManager: null,       assignedManager: null },
  { id: "mm-5", name: "Bhavan",      email: "bhavan@Techcorp.Com",     department: "Sales",       designation: "Senior Engineer",  currentManager: null,       assignedManager: null },
  { id: "mm-6", name: "Bhavan",      email: "bhavan@Techcorp.Com",     department: "Engineering", designation: "Senior Engineer",  currentManager: null,       assignedManager: null },
];

export const privacyPolicyRows: PrivacyPolicyRow[] = [
  {
    id: "pp-1",
    title: "Data Access And Control Policy",
    description: "Guidelines For Accessing And Controlling Employee Data",
    type: "Data Access & Control",
    applicableTo: "All Employees",
    lastUpdated: "15/10/2024",
    status: "Active",
  },
  {
    id: "pp-2",
    title: "Email And Communication Monitoring Policy",
    description: "Policy Regarding Monitoring Of Company Email And Communications",
    type: "Communication Monitoring",
    applicableTo: "All Employees",
    lastUpdated: "15/10/2024",
    status: "Active",
  },
  {
    id: "pp-3",
    title: "Data Retention Schedule",
    description: "Defines How Long Different Types Of Data Are Retained",
    type: "Data Retention",
    applicableTo: "All Employees",
    lastUpdated: "15/10/2024",
    status: "Active",
  },
  {
    id: "pp-4",
    title: "Biometric Data Usage Policy",
    description: "Guidelines For Collecting And Using Biometric Data",
    type: "Biometric/Device Data Usage",
    applicableTo: "All Employees",
    lastUpdated: "15/10/2024",
    status: "Active",
  },
  {
    id: "pp-5",
    title: "Third-Party Data Sharing Policy",
    description: "Rules For Sharing Employee Data With Third Parties",
    type: "Third-Party Sharing",
    applicableTo: "All Employees",
    lastUpdated: "15/10/2024",
    status: "Active",
  },
];

export const recentChanges: RecentChange[] = [
  { id: "c1", actorInitials: "PS", actorName: "Priya Sharma", title: 'Created new department "Product Design"',  when: "2 hours ago", avatarBg: "bg-rose-100 text-rose-700",     icon: "building" },
  { id: "c2", actorInitials: "RK", actorName: "Rajesh Kumar", title: "Updated manager for Engineering department", when: "5 hours ago", avatarBg: "bg-emerald-100 text-emerald-700", icon: "users" },
  { id: "c3", actorInitials: "AI", actorName: "Ananya Iyer",  title: 'Added new location "Chennai Office"',         when: "1 day ago",   avatarBg: "bg-amber-100 text-amber-700",     icon: "location" },
  { id: "c4", actorInitials: "VP", actorName: "Vikram Patel", title: 'Updated designation "Senior Product Manager"', when: "1 day ago",   avatarBg: "bg-violet-100 text-violet-700",   icon: "briefcase" },
  { id: "c5", actorInitials: "NR", actorName: "Neha Reddy",   title: 'Merged "Customer Success" into "Operations"',  when: "2 days ago",  avatarBg: "bg-rose-100 text-rose-700",       icon: "merge" },
];

export type OrgNode = {
  id: string;
  name: string;
  email: string | null;
  designation: string;
  department: string;
  avatarPhoto?: string;
  initials: string;
  avatarColor: string;
  reportsToId: string | null;
  directReportCount: number;
  children: OrgNode[];
};

export type ReportingHierarchyStats = {
  totalEmployees: number;
  departments: number;
  managers: number;
  hierarchyLevels: number;
};

export type DepartmentOption = { id: string; name: string };

export type ReportingHierarchyPayload = {
  stats: ReportingHierarchyStats;
  roots: OrgNode[];
  departments: string[];
  departmentOptions: DepartmentOption[];
};

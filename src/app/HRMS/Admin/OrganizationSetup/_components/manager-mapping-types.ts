export type ManagerMappingStats = {
  totalEmployees: number;
  mapped: number;
  unmapped: number;
  managers: number;
};

export type ManagerMappingRow = {
  id: string;
  name: string;
  email: string | null;
  department: string;
  designation: string;
  currentManager: string | null;
  currentManagerId: string | null;
  assignedManager: string | null;
};

export type ManagerOption = {
  id: string;
  label: string;
};

export type StatKey =
  | "activeGroups"
  | "candidatesInProgress"
  | "openOffboardingCases"
  | "tasksOverdue"
  | "employeesInProbation";

export type DashboardPayload = {
  stats: Record<StatKey, number>;
  onboardingGroups: {
    id: string;
    name: string;
    department: string;
    location: string;
    manager: string;
    members: number;
    start: string;
    status: string;
    progress: number;
  }[];
  offboardingCases: {
    id: string;
    name: string;
    department: string;
    manager: string;
    members: number;
    start: string;
    status: string;
    progress: number;
  }[];
  todaysTasks: {
    id: string;
    title: string;
    group: string;
    assignee: string;
    date: string;
    status: "done" | "in-progress" | "pending";
  }[];
  candidatesInProgressList: {
    id: string;
    name: string;
    role: string;
    stage: string;
    progress: number;
    start: string;
    location: string;
    atRisk: boolean;
  }[];
};

export type DashboardFilters = {
  team: string;
  location: string;
  status: string;
  owner: string;
  dateRange: string;
};

export type OnboardingCase = {
  id: string;
  name: string;
  department: string;
  location: string;
  status: string;
  members: number;
  date: string;
  progress: number;
  ownerInitials: string;
  ownerName: string;
};

export type OffboardingCase = {
  id: string;
  name: string;
  department: string;
  status: string;
  members: number;
  date: string;
  checklist: number;
  ownerInitials: string;
  ownerName: string;
  ownerRole: string;
};

export type TodaysTask = {
  id: string;
  title: string;
  group: string;
  assignee: string;
  date: string;
  status: "pending-orange" | "in-progress" | "pending-grey-done";
};

export type CandidateInProgress = {
  id: string;
  name: string;
  role: string;
  stage: string;
  atRisk: boolean;
  progress: number;
  start: string;
  location: string;
};

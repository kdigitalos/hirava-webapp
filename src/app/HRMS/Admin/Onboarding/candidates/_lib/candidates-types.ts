/** Mirrors `OnboardingCandidateStatus` from Prisma for table + filters. */
export type CandidateStatus =
  | "invited"
  | "in_progress"
  | "completed"
  | "withdrawn";

/** One task from the assigned template, dated from the start date. */
export type ChecklistItem = {
  id: string;
  stage: string;
  title: string;
  owner: string;
  due: string | null;
  done: boolean;
  doneAt: string | null;
  doneBy: string | null;
};

/** Row model aligned with the Add Candidate form + DB record. */
export type CandidateRow = {
  /** Prisma `OnboardingCandidate.id` */
  recordId: string;
  /** Human-readable ID from `details.displayCandidateId` (or fallback). */
  candidateId: string;
  email: string;
  name: string;
  /** Display DD-MM-YYYY */
  startDate: string;
  /** From `<input type="date" />` */
  startDateIso: string;
  department: string;
  departmentLabel: string;
  role: string;
  roleLabel: string;
  template: string;
  probationPolicy: string;
  probationLabel: string;
  manager: string;
  managerLabel: string;
  description: string;
  status: CandidateStatus;
  lastActivity: string;
  checklist: ChecklistItem[];
};

export type NewCandidatePayload = {
  email: string;
  name: string;
  startDateIso: string;
  department: string;
  departmentLabel: string;
  role: string;
  roleLabel: string;
  template: string;
  probationPolicy: string;
  probationLabel: string;
  manager: string;
  managerLabel: string;
  description: string;
};

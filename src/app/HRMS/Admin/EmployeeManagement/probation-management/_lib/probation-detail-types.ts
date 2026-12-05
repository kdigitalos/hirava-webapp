export type TimelineStep = {
  id: string;
  label: string;
  date: string;
  state: "completed" | "current" | "upcoming";
};

export type ReviewRecommendation = "CONFIRM" | "EXTEND" | "TERMINATE";

export type ProbationReviewListItem = {
  id: string;
  title: string;
  date: string;
  dateSort: string;
  status: string;
  description: string;
  reviewedBy: string;
  performanceRating?: number;
  /** 10 for current reviews; older reviews were out of 5. */
  ratingScale?: number;
  attendanceRating?: string;
  skills?: string[];
  recommendation?: ReviewRecommendation;
  recommendationReason?: string;
  managerComments?: string | null;
  hrComments?: string | null;
};

export type ExtensionHistoryItem = {
  id: string;
  date: string;
  note: string;
  monthsAdded: number;
};

export type ProbationDetailResponse = {
  id: string;
  name: string;
  empId: string;
  initials: string;
  avatarColor: string;
  avatarPhoto?: string;
  role: string;
  location: string;
  department: string;
  reportingManager: string;
  joiningDate: string;
  probationStart: string;
  probationEnd: string;
  durationMonths: number;
  extensions: number;
  maxExtensions: number;
  status: "Active Probation" | "Overdue" | "Extended" | "Confirmed" | "Termination in progress" | "Terminated";
  daysRemaining: number | "completed";
  confirmedAt: string | null;
  termination: {
    exitId: string;
    exitStatus: string;
    reason: string | null;
    lastWorkingDate: string | null;
  } | null;
  timeline: TimelineStep[];
  reviews: ProbationReviewListItem[];
  extensionHistory: ExtensionHistoryItem[];
};

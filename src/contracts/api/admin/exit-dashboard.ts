// API response contracts extracted from the imported backend.
import { ExitRequestStatus } from "@/generated/prisma/client";
type Period = "month" | "quarter" | "year";

export type RecentExitStatus = "Pending Approval" | "Clearance In Progress" | "F&F Pending";

export type RecentExitRequest = {
  id: string;
  name: string;
  department: string;
  exitDateIso: string | null;
  status: RecentExitStatus;
  initials: string;
};

export type ExitDashboardResponse = {
  period: { kind: Period; startIso: string; endIso: string };
  stats: {
    totalExits: number;
    upcomingExits: number;
    pendingApprovals: number;
    clearancePending: number;
    fnfPending: number;
  };
  reasons: { label: string; count: number; pct: number; color: string }[];
  recentRequests: RecentExitRequest[];
};

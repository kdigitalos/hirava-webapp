// API response contracts extracted from the imported backend.
import { Prisma } from "@/generated/prisma/client";
import {
  EmployeeStatus,
  LeaveRequestStatus,
} from "@/generated/prisma/client";

export type EmployeeSelfServiceDashboardResponse = {
  profile: {
    firstName: string;
    displayName: string;
    jobTitle: string;
    department: string;
    manager: string;
  };
  tasks: { total: number; pending: number };
  leaveBalances: { label: string; used: number; total: number; color: string }[];
  payslip: {
    amountInr: string;
    periodLabel: string;
    hasDownload: boolean;
  } | null;
  team: {
    id: string;
    name: string;
    role: string;
    status: string;
    initials: string;
    bg: string;
  }[];
  reminders: { title: string; subtitle: string }[];
  whosOut: {
    name: string;
    leaveType: string;
    dates: string;
    initials: string;
    bg: string;
  }[];
};

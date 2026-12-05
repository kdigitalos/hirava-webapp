// API response contracts extracted from the imported backend.
import {
  EmployeeStatus,
  ExitRequestStatus,
  Prisma,
} from "@/generated/prisma/client";
export type AdminDashboardResponse = {
  summary: {
    totalEmployees: number;
    newHires30d: number;
    newHiresChangePercent: number | null;
    pendingApprovals: number;
    attritionRate30dPercent: number;
    attritionChangePercentPoints: number | null;
  };
  departmentHeadcount: { name: string; count: number }[];
  attritionTrend: {
    monthLabels: string[];
    hires: number[];
    exits: number[];
  };
  hiringExitsYear: {
    year: number;
    monthLabels: string[];
    hires: number[];
    exits: number[];
  };
  jobTitleMix: { label: string; value: number; color: string }[];
  employees: {
    /** Prisma cuid — use in profile URLs */
    recordId: string;
    id: string;
    employeeCode: string;
    name: string;
    role: string;
    lead: string;
    status: string;
    initials: string;
    bg: string;
  }[];
  payroll: {
    name: string;
    position: string;
    salary: string;
    status: "Paid" | "Pending";
    initials: string;
    bg: string;
  }[];
  attendance: {
    name: string;
    checkIn: string;
    checkOut: string;
    date: string;
    status: "On time" | "Leave" | "Late" | "—";
    initials: string;
    bg: string;
  }[];
};

export type AttendancePeriod = "yearly" | "monthly";

export type AttendanceOverviewDto = {
  attendanceRatePercent: number;
  presentDays: number;
  absentDays: number;
  onLeaveDays: number;
  workingDaysInPeriod: number;
};

export type LeaveSummaryItemDto = {
  label: string;
  used: number;
  total: number;
};

export type RecentActivityDto = {
  lastCheckIn: string | null;
  lastCheckOut: string | null;
  recentLeave: string | null;
};

export type AttendanceResponse = {
  employeeId: string;
  period: AttendancePeriod;
  periodLabel: string;
  year: number;
  month: number | null;
  overview: AttendanceOverviewDto;
  leaveSummary: LeaveSummaryItemDto[];
  recentActivity: RecentActivityDto;
};

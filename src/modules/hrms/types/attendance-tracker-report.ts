export type AttendanceReportTrendPoint = {
  /** YYYY-MM-DD (UTC calendar day) */
  date: string;
  /** % of active employees that day */
  presentPct: number;
  latePct: number;
  absentPct: number;
};

export type AttendanceReportDistribution = {
  presentPct: number;
  latePct: number;
  leaveEarlyPct: number;
  absentPct: number;
};

export type AttendanceReportKpis = {
  totalEmployeesLabel: string;
  /** e.g. "500/525" */
  totalEmployeesFraction: string;
  totalEmployeesNumerator: number;
  totalEmployeesDenominator: number;
  averageAttendancePct: number;
  /** percentage points vs previous period of same length */
  averageAttendanceDeltaPct: number;
  totalOvertimeHours: number;
};

export type AttendanceTrackerReportPayload = {
  startDate: string;
  endDate: string;
  departments: { id: string; name: string }[];
  kpis: AttendanceReportKpis;
  trend: AttendanceReportTrendPoint[];
  distribution: AttendanceReportDistribution;
};

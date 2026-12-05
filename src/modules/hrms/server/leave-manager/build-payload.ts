export type LeaveManagerLegendItem = {
  key: string;
  name: string;
  colorHex: string;
};

export type LeaveManagerCalendarEvent = {
  leaveTypeName: string;
  colorHex: string;
  label: string;
};

export type LeaveManagerCalendarDay = {
  date: string;
  dayOfMonth: number | null;
  inMonth: boolean;
  isToday: boolean;
  events: LeaveManagerCalendarEvent[];
};

export type LeaveManagerOnLeaveRow = {
  employeeId: string;
  employeeName: string;
  avatarUrl: string | null;
  leaveTypeName: string;
  colorHex: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  reason: string | null;
};

export type LeaveManagerSummary = {
  daysTaken: number;
  daysTakenDeltaFromLastMonth: number;
  daysRemaining: number;
  daysRemainingLabel: string;
  upcomingLeavesCount: number;
  nextLeaveDate: string | null;
  nextLeaveLabel: string | null;
  pendingRequestsCount: number;
};

export type LeaveManagerPayload = {
  summary: LeaveManagerSummary;
  calendarTitle: string;
  calendarYear: number;
  calendarMonth: number;
  calendarWeeks: LeaveManagerCalendarDay[][];
  legend: LeaveManagerLegendItem[];
  onLeaveToday: LeaveManagerOnLeaveRow[];
};


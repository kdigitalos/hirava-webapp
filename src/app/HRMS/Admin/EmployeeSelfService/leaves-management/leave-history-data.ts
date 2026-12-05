export type LeaveHistoryLeaveKind = "annual" | "sick" | "personal" | "public";

export type LeaveHistoryStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";

export type LeaveHistoryRow = {
  id: string;
  appliedOn: string;
  leavePeriod: string;
  leaveKind: LeaveHistoryLeaveKind;
  leaveLabel: string;
  duration: string;
  reason: string;
  status: LeaveHistoryStatus;
};

/** Dot colours aligned with the Leave History legend. */
export const leaveHistoryKindDot: Record<LeaveHistoryLeaveKind, string> = {
  annual: "bg-blue-500",
  sick: "bg-red-500",
  personal: "bg-violet-600",
  public: "bg-emerald-500",
};

/** Legend rows for the calendar card (same colours as table dots). */
export const leaveCalendarLegend: { kind: LeaveHistoryLeaveKind; label: string }[] = [
  { kind: "annual", label: "Annual Leave" },
  { kind: "sick", label: "Sick Leave" },
  { kind: "personal", label: "Personal Leave" },
  { kind: "public", label: "Public Holidays" },
];

export type CalendarLeaveMarker = { day: number; kind: LeaveHistoryLeaveKind };

/** Sample markers per month — extend or replace with API data later. */
export function calendarMarkersForMonth(year: number, monthIndex: number): CalendarLeaveMarker[] {
  if (year === 2025 && monthIndex === 7) {
    return [
      { day: 7, kind: "annual" },
      { day: 14, kind: "sick" },
      { day: 23, kind: "personal" },
      { day: 26, kind: "public" },
    ];
  }
  return [];
}

export const leaveHistorySample: LeaveHistoryRow[] = [
  {
    id: "1",
    appliedOn: "5-08-25 10.30 AM",
    leavePeriod: "15-08-25 to 19-08-25",
    leaveKind: "annual",
    leaveLabel: "Annual Leave",
    duration: "5 Days",
    reason: "Family Vacation",
    status: "Approved",
  },
  {
    id: "2",
    appliedOn: "2-08-25 09.15 AM",
    leavePeriod: "20-08-25 to 21-08-25",
    leaveKind: "sick",
    leaveLabel: "Sick Leave",
    duration: "2 Days",
    reason: "Medical Appointment",
    status: "Pending",
  },
  {
    id: "3",
    appliedOn: "28-07-25 04.45 PM",
    leavePeriod: "05-08-25",
    leaveKind: "personal",
    leaveLabel: "Personal Leave",
    duration: "1 Day",
    reason: "Personal work",
    status: "Approved",
  },
  {
    id: "4",
    appliedOn: "12-07-25 11.00 AM",
    leavePeriod: "26-08-25",
    leaveKind: "public",
    leaveLabel: "Public Holiday",
    duration: "1 Day",
    reason: "Company holiday",
    status: "Approved",
  },
];

export function getLeaveHistoryById(id: string): LeaveHistoryRow | undefined {
  return leaveHistorySample.find((r) => r.id === id);
}

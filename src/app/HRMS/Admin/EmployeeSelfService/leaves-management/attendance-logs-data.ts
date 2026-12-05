export type AttendanceLogStatus = "Present" | "Late";

export type AttendanceLogRow = {
  id: string;
  /** Display e.g. 6-08-25 */
  date: string;
  checkIn: string;
  checkOut: string;
  /** e.g. 8h 0 min */
  totalHours: string;
  status: AttendanceLogStatus;
};

export type AttendanceMonthSummary = {
  presentDays: number;
  lateArrivals: number;
  leaveDays: number;
  totalHours: number;
};

export const attendanceMonthSummarySample: AttendanceMonthSummary = {
  presentDays: 22,
  lateArrivals: 2,
  leaveDays: 3,
  totalHours: 176,
};

export const attendanceLogsSample: AttendanceLogRow[] = [
  {
    id: "a1",
    date: "6-08-25",
    checkIn: "9.45 AM",
    checkOut: "6.45 PM",
    totalHours: "8h 0 min",
    status: "Present",
  },
  {
    id: "a2",
    date: "5-08-25",
    checkIn: "9.50 AM",
    checkOut: "6.40 PM",
    totalHours: "8h 0 min",
    status: "Late",
  },
  {
    id: "a3",
    date: "4-08-25",
    checkIn: "9.42 AM",
    checkOut: "6.30 PM",
    totalHours: "8h 0 min",
    status: "Present",
  },
  {
    id: "a4",
    date: "3-08-25",
    checkIn: "10.05 AM",
    checkOut: "6.15 PM",
    totalHours: "7h 45 min",
    status: "Late",
  },
  {
    id: "a5",
    date: "2-08-25",
    checkIn: "9.40 AM",
    checkOut: "6.50 PM",
    totalHours: "8h 0 min",
    status: "Present",
  },
];

export function getAttendanceLogById(id: string): AttendanceLogRow | undefined {
  return attendanceLogsSample.find((r) => r.id === id);
}

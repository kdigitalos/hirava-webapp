export type TrackerRowStatus = "PRESENT" | "ABSENT" | "LATE" | "ON_LEAVE";

export type AttendanceTrackerRow = {
  recordId: string | null;
  employeeId: string;
  employeeName: string;
  department: string;
  checkIn: string | null;
  checkOut: string | null;
  totalHours: string | null;
  status: TrackerRowStatus;
  avatarUrl: string | null;
};

export type AttendanceTrackerStats = {
  presentToday: string;
  onLeave: number;
  lateArrivals: number;
  absent: number;
};

export type AttendanceLeaveNavItem = {
  href: string;
  label: string;
};

export const attendanceLeaveNav: AttendanceLeaveNavItem[] = [
  {
    href: "/Admin/AttendanceLeave/policy-configuration",
    label: "Policy Configuration",
  },
  {
    href: "/Admin/AttendanceLeave/times-attendance-tracker",
    label: "Times & Attendance tracker",
  },
  {
    href: "/Admin/AttendanceLeave/leave-manager",
    label: "Leave Manager",
  },
  {
    href: "/Admin/AttendanceLeave/approval-queue",
    label: "Approval queue",
  },
  {
    href: "/Admin/AttendanceLeave/shifts",
    label: "Shifts & Overtime",
  },
  {
    href: "/Admin/AttendanceLeave/hr-operations",
    label: "HR operations",
  },
];

"use client";
import { attendanceLeaveNav } from "@/config/attendance-leave-nav";
import { HvSubnav } from "@/features/hr-operations/hv-kit";

/** Attendance & Leave sub-navigation, styled like the prototype's `.subnav` (new screens/attendance.html). */
export function AttendanceLeaveSubnav() { return <HvSubnav title="Attendance and Leave" items={attendanceLeaveNav} />; }

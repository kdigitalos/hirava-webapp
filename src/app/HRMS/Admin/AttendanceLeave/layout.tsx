import { AttendanceLeaveSubnav } from "./_components/attendance-leave-subnav";

export default function AdminAttendanceLeaveLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="hv" data-page="attendance">
      <AttendanceLeaveSubnav />
      {children}
    </div>
  );
}

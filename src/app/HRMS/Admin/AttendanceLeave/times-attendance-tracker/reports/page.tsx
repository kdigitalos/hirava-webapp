import { Suspense } from "react";

import { AttendanceReportsClient } from "./_components/attendance-reports-client";

export default function TimesAttendanceTrackerReportsPage() {
  return (
    <Suspense fallback={<div className="hv" data-page="attendance"><div className="empty">Loading report…</div></div>}>
      <AttendanceReportsClient />
    </Suspense>
  );
}

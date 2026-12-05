import Link from "next/link";

import { HvIcon } from "@/features/hv/HvIcon";

// Rendered inside the ESS layout's `.hv[data-page="self-service"]`; header row in the prototype language.
export default function EmployeePerformanceHubPage() {
  return (
    <div className="ph">
      <div>
        <h1>Performance Hub</h1>
        <p>Manage improvement plans, record review evidence and publish plans for employee acknowledgment.</p>
      </div>
      <div className="actions">
        <Link className="btn primary" href="/HRMS/Admin/EmployeeSelfService/performance-improvement-plan"><HvIcon name="target" />Manage improvement plans</Link>
      </div>
    </div>
  );
}

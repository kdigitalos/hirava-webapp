import { HvIcon } from "@/features/hv/HvIcon";

// Same design language as the job screens (new screens/jobs.html): page header and a one-line empty state.
export default function EmployeeJobOpeningsPage() {
  return (
    <div data-ui="page" className="hv" data-page="jobs">
      <div className="ph"><div><h1 data-ui="title">Job Openings</h1></div></div>
      <div className="empty"><HvIcon name="brief" />Browse internal roles — wire listings to your ATS or HR data when ready.</div>
    </div>
  );
}

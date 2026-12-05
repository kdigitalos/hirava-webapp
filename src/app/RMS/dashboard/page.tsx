"use client";

// RMS dashboard. Markup and classes follow the approved prototype (new screens/rms-dashboard.html);
// the counts query, period filter, links and every widget are unchanged from the original page.
import { useState } from "react";
import Link from "next/link";
import { useGetDashboardCountQuery } from "@/redux/services/dashboardApi";
import { getDateRangeForPeriod } from "@/lib/date-utils";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import JobStatistics from "@/components/JobStatistics";
import BarChart from "@/components/BarChart";
import CandidatesPipeline from "@/components/dashboard/CandidatesPipeline";
import JobStatusOverview from "@/components/dashboard/JobStatusOverview";
import InterviewsLevelBreakdown from "@/components/dashboard/InterviewsLevelBreakdown";
import UpcomingInterviews from "@/components/dashboard/UpcomingInterviews";
import ActiveJobPostings from "@/components/dashboard/ActiveJobPostings";
import RecentApplications from "@/components/dashboard/RecentApplications";

const periods = [{ label: "All time", value: "all" }, { label: "Today", value: "today" }, { label: "Yesterday", value: "yesterday" }, { label: "Weekly", value: "weekly" }, { label: "Monthly", value: "monthly" }, { label: "Yearly", value: "yearly" }];
const actions = [
  { label: "Create job opening", href: "/RMS/job-openings/new", icon: "plus" },
  { label: "Add candidate", href: "/RMS/candidates/create", icon: "userplus" },
  { label: "Schedule interview", href: "/RMS/interviews/create", icon: "cal" },
  { label: "View analytics", href: "/RMS/analytics", icon: "chart" },
  { label: "Open operations", href: "/RMS/operations", icon: "settings2" },
];

export default function Dashboard() {
  const [period, setPeriod] = useState("all");
  const range = getDateRangeForPeriod(period);
  const counts = useGetDashboardCountQuery(range);
  const metrics = [
    { label: "Total jobs created", value: counts.data?.totalJobsCreated, change: counts.data?.jobsCreatedPercentIncrease, icon: "brief", tone: "" },
    { label: "Total candidates applied", value: counts.data?.totalCandidatesApplied, change: counts.data?.candidatesAppliedPercentIncrease, icon: "users", tone: "ic-blue" },
    { label: "Interviews pending", value: counts.data?.totalInterviewsPending, change: counts.data?.interviewsPendingPercentIncrease, icon: "cal", tone: "ic-amber" },
  ];
  const periodLabel = periods.find((p) => p.value === period)?.label;

  return (
    <div className="hv" data-page="rms-dashboard">
      <div className="ph">
        <div><h1>Dashboard</h1><p>Your recruitment activity, all in one place.</p></div>
        <div className="actions" style={{ alignItems: "center" }}>
          <label htmlFor="rms-dash-period" style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }}>Time period</label>
          <select id="rms-dash-period" className="input" value={period} onChange={(e) => setPeriod(e.target.value)}>{periods.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}</select>
        </div>
      </div>

      {counts.isError && (
        <div className="info red" role="alert" style={{ alignItems: "center" }}>
          <HvIcon name="alert" />Dashboard counts could not be loaded.
          <button type="button" className="btn sm" style={{ marginLeft: "auto" }} onClick={() => void counts.refetch()}><HvIcon name="refresh" /> Retry</button>
        </div>
      )}

      <div className="kpis" aria-label="Recruitment totals">
        {metrics.map((m) => {
          const change = m.change == null ? null : String(m.change).replace(/%/g, "");
          const n = Number(change);
          return (
            <div key={m.label} className="card kpi lift">
              <div className="k-top"><span className={`k-ico ${m.tone}`}><HvIcon name={m.icon} /></span>{m.label}</div>
              <div className="kv">{counts.isFetching ? "..." : counts.isError ? "Unavailable" : <CountUp value={Number(m.value ?? 0)} inr />}</div>
              <div className="k-sub">{periodLabel}</div>
              {!counts.isFetching && !counts.isError && change != null && (
                <div className="chg" style={n < 0 ? { color: "var(--red)" } : n === 0 ? { color: "var(--muted)" } : undefined}>{n > 0 ? "+" : ""}{change}% change</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Charts on the left, actions and live lists on the right; the pipeline card grows so both columns end level. */}
      <div className="grid g12">
        <div className="s8 col">
          <JobStatistics />
          <CandidatesPipeline />
        </div>
        <div className="s4 col">
          <section className="card">
            <div className="ch"><h3>Quick actions</h3><p>Keep your hiring moving.</p></div>
            <div className="qlinks">
              {actions.map((a) => <Link key={a.href} href={a.href}><span className="sq"><HvIcon name={a.icon} /></span>{a.label}</Link>)}
            </div>
          </section>
          <UpcomingInterviews />
          <RecentApplications />
        </div>
      </div>

      <div className="grid g12">
        <section className="card s4">
          <div className="ch"><h3>Candidate outcomes</h3><p>Yearly overview: hired, rejected, offered, interviewed and withdrawn.</p></div>
          <BarChart />
        </section>
        <JobStatusOverview />
        <InterviewsLevelBreakdown />
      </div>

      <ActiveJobPostings />
    </div>
  );
}

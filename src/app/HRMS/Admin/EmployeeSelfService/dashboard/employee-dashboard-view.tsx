"use client";
// ESS dashboard. Markup and classes follow the approved prototype (new screens/self-service.html);
// the data, links and retry flow are unchanged. Rendered inside the ESS layout's `.hv[data-page="self-service"]`.
import Link from "next/link";
import { useEffect, useState } from "react";
import type { EmployeeSelfServiceDashboardResponse } from "@/contracts/api/employee-self-service/dashboard";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp, useGrow } from "@/features/hv/primitives";
import { joinEssPath } from "@/lib/ess-base";
import { avatarInitials } from "@/lib/initials";
import { CheckInButton } from "@/app/HRMS/Employee/Dashboard/CheckInButton";

type Today = { checkInTime: string | null; checkOutTime: string | null; linked: boolean };

/** HR and admins are employees too: they clock in here with the same location and server-time rules. */
function TodayCheckIn() {
  const [today, setToday] = useState<Today | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/attendance-today", { cache: "no-store" })
      .then(async response => {
        const body = response.ok ? await response.json() : null;
        if (active) setToday(body ? { checkInTime: body.checkInTime ?? null, checkOutTime: body.checkOutTime ?? null, linked: true }
          : { checkInTime: null, checkOutTime: null, linked: false });
      })
      .catch(() => { if (active) setToday({ checkInTime: null, checkOutTime: null, linked: false }); });
    return () => { active = false; };
  }, []);
  return (
    <div style={{ marginLeft: "auto", width: 240, flex: "none", background: "#fff", color: "var(--ink)", borderRadius: 14, padding: 12, position: "relative" }}>
      {today ? <CheckInButton key={`${today.checkInTime}-${today.checkOutTime}`} initialTime={today.checkInTime}
        initialCheckOutTime={today.checkOutTime} disabled={!today.linked} />
        : <div className="skel" style={{ height: 44 }} aria-label="Loading attendance" />}
    </div>
  );
}

const statusChip: Record<string, string> = {
  Active: "chip green dot",
  "On leave": "chip blue dot",
  Terminated: "chip grey dot",
};

function PageHeader() {
  return (
    <div className="ph">
      <div><span className="eyebrow">YOUR WORKSPACE</span><h1>Employee Self Service</h1><p>Your profile, time off and work essentials.</p></div>
    </div>
  );
}

function PersonGlyph() {
  return (
    <svg width="28" height="28" fill="currentColor" viewBox="0 0 24 24" aria-hidden style={{ transform: "translateY(3px)" }}>
      <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
    </svg>
  );
}

function BalanceBar({ used, total, color }: { used: number; total: number; color: string }) {
  const width = useGrow(total > 0 ? Math.min(100, (used / total) * 100) : 0);
  return <div className="track"><i style={{ width: `${width}%`, background: color }} /></div>;
}

export function EmployeeDashboardView({ data, error, loading, onRetry, essBase }: {
  data: EmployeeSelfServiceDashboardResponse | null;
  error: string | null;
  loading: boolean;
  onRetry: () => void;
  essBase: string;
}) {
  if (loading || error || !data) {
    return <>
      <PageHeader />
      <section className="card" aria-live="polite" aria-busy={loading}>
        <div className="ch"><h3>{loading ? "Loading your workspace" : "Dashboard unavailable"}</h3></div>
        <div className={loading ? "empty" : "info amber"}>
          <HvIcon name={loading ? "clock" : "alert"} />
          <span style={{ flex: 1 }}>{loading ? "Getting your employee details." : error || "Your employee details could not be loaded."}</span>
          {!loading && <button className="btn primary sm" type="button" onClick={onRetry}><HvIcon name="refresh" />Try again</button>}
        </div>
      </section>
    </>;
  }

  const p = data?.profile;
  const tasks = data?.tasks;
  const leaveBalances = data?.leaveBalances ?? [];
  const payslip = data?.payslip;
  const team = data?.team ?? [];
  const reminders = data?.reminders ?? [];
  const whosOut = data?.whosOut ?? [];

  return (
    <>
      {error && <div className="info amber"><HvIcon name="alert" />{error}</div>}

      <PageHeader />

      <div className="grid g12">
        <div className="s8 col">
          <section className="card welcome" style={{ flexWrap: "wrap" }}>
            <span className="avatar lg"><PersonGlyph /></span>
            <div>
              <h2>Welcome back, {p?.firstName ?? "—"}</h2>
              <p>{p?.jobTitle ?? "—"} · {p?.department ?? "—"}</p>
              <p>Manager : <b>{p?.manager ?? "—"}</b></p>
            </div>
            <TodayCheckIn />
          </section>

          <section className="card">
            <div className="ch"><h3>Quick Actions</h3></div>
            <div className="qa4">
              <Link href={joinEssPath(essBase, "leaves-management")}><span className="sq"><HvIcon name="cal" /></span>Apply Leave</Link>
              <Link href={joinEssPath(essBase, "job-openings")}><span className="sq"><HvIcon name="send" /></span>Create a Announcement</Link>
              <Link href={joinEssPath(essBase, "payslips-docs")}><span className="sq"><HvIcon name="wallet" /></span>View Pay slip</Link>
              <Link href={joinEssPath(essBase, "leaves-management")}><span className="sq"><HvIcon name="clock" /></span>Check attendance</Link>
            </div>
          </section>

          <section className="card">
            <div className="ch">
              <h3>My Team {data && <span className="chip">{team.length}</span>}</h3>
              <div className="r"><Link className="more" href={joinEssPath(essBase, "my-profile")}>View All Team Members <HvIcon name="chev" /></Link></div>
            </div>
            {team.length === 0 && data && <div className="empty"><HvIcon name="users" />You have no direct reports yet.</div>}
            {team.length > 0 && (
              // Long teams scroll inside the card so the left column stays level with the right one.
              <div className="list" style={{ maxHeight: 290, overflowY: "auto" }}>
                {team.map((member) => (
                  <div key={member.id} className="li">
                    <span className="avatar sm" style={{ background: member.bg }}>{avatarInitials(member.name, member.initials)}</span>
                    <div className="t"><b>{member.name}</b><small>{member.role}</small></div>
                    <span className={statusChip[member.status] ?? "chip grey dot"}>{member.status}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="ch"><h3>Who&apos;s Out Today</h3></div>
            {whosOut.length === 0 && data && <div className="empty"><HvIcon name="cal" />No approved leave for colleagues today.</div>}
            {whosOut.length > 0 && (
              <div className="out">
                {whosOut.map((person, i) => (
                  <div key={`${person.name}-${person.dates}-${i}`}>
                    <span className="avatar sm" style={{ background: person.bg }}>{avatarInitials(person.name, person.initials)}</span>
                    <span style={{ minWidth: 0 }}><b>{person.name}</b><small>{person.leaveType} · {person.dates}</small></span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="s4 col">
          <section className="card">
            <div className="ch"><h3>My Tasks</h3></div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
              <span className="big">{tasks ? <CountUp value={tasks.total} /> : "—"}</span>
              <span className="chip amber">{tasks ? `${tasks.pending} Pending` : "—"}</span>
            </div>
            <p style={{ fontSize: 11.5, color: "var(--muted)", margin: "6px 0 12px" }}>Support tickets you raised (Ask Me)</p>
            <Link className="btn sm" href={joinEssPath(essBase, "my-tasks")}>View all tasks</Link>
          </section>

          <section className="card">
            <div className="ch"><h3>Leave Balance</h3></div>
            {leaveBalances.length === 0 && data && <div className="empty"><HvIcon name="cal" />No leave balances for this year yet.</div>}
            {leaveBalances.map((lb) => (
              <div key={lb.label} className="lb">
                <div className="top"><b>{lb.label}</b><span>{lb.used}/{lb.total}</span></div>
                <BalanceBar used={lb.used} total={lb.total} color={lb.color} />
              </div>
            ))}
          </section>

          <section className="card">
            <div className="ch"><h3>Latest Pay Slip</h3></div>
            {payslip ? (
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 10, marginBottom: 12 }}>
                <span className="big" style={{ color: "var(--green)" }}>{payslip.amountInr}</span>
                <small style={{ color: "var(--muted)", fontSize: 11.5 }}>{payslip.periodLabel}</small>
              </div>
            ) : (
              <div className="empty" style={{ marginBottom: 12 }}><HvIcon name="wallet" />No payroll on file. HR can add it in your profile.</div>
            )}
            <Link className="btn sm" href={joinEssPath(essBase, "payslips-docs")}>
              <HvIcon name="download" />{payslip ? "Payslips & Docs" : "Open payslips"}
            </Link>
          </section>

          <section className="card">
            <div className="ch"><h3>Reminders</h3><p>Upcoming public holidays</p></div>
            {reminders.length === 0 && data && <div className="empty"><HvIcon name="cal" />No upcoming holidays in the system.</div>}
            {reminders.length > 0 && (
              <div className="list">
                {reminders.map((r) => (
                  <div key={r.title + r.subtitle} className="li">
                    <span className="sq"><HvIcon name="cal" /></span>
                    <div className="t"><b>{r.title}</b><small>{r.subtitle}</small></div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

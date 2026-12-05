import { viewData } from "@/lib/backend";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

import { EmployeeTaskStatus, LeaveRequestStatus } from "@/generated/prisma/enums";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { CheckInButton } from "./CheckInButton";
import { DashboardAvatar } from "./DashboardAvatar";
import { initialsOr } from "@/lib/initials";

export const metadata: Metadata = {
  title: "Employee Dashboard",
};

type AttendanceDay = {
  key: string;
  label: string;
  status: "weekly-off" | "checked" | "unrecorded";
  checkIn: string | null;
  checkOut: string | null;
};

type LeaveBalanceItem = {
  type: string;
  used: number;
  total: number;
  remaining: number;
  color: string;
};

type AnnouncementItem = {
  id: string;
  title: string;
  tag: string;
  description: string;
  dept: string;
  date: string;
};

function formatTime(dt: Date): string {
  return dt.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

/** UTC midnight for `n` days before today (records store workDate at UTC midnight). */
function utcDayOffset(n: number): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - n));
}

function utcKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function getDayLabel(date: Date): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${days[date.getUTCDay()]}, ${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

function isUtcWeekend(date: Date): boolean {
  const day = date.getUTCDay();
  return day === 0 || day === 6;
}

function announcementTagClass(tag: string): string {
  switch (tag.toLowerCase()) {
    case "hr":
      return "chip blue";
    case "events":
      return "chip green";
    case "development":
      return "chip";
    default:
      return "chip grey";
  }
}

function employeePhotoUrl(details: unknown): string | null {
  if (!details || typeof details !== "object") return null;
  const rel = (details as { employeePhoto?: unknown }).employeePhoto;
  if (typeof rel !== "string" || !rel.trim()) return null;
  return `/api/uploads/${rel.trim().replace(/^\/+/, "")}`;
}

function initialsFrom(name: string): string {
  return initialsOr("", name);
}

function readNetPay(json: unknown): string | null {
  if (!json || typeof json !== "object") return null;
  const rec = json as Record<string, unknown>;
  const raw = typeof rec.netPay === "number" ? rec.netPay : typeof rec.grossSalary === "number" ? rec.grossSalary : null;
  if (raw == null || !Number.isFinite(raw)) return null;
  return `₹ ${raw.toLocaleString("en-IN")}`;
}

type DashboardData = {
  avatarUrl: string | null; jobTitle: string; department: string; managerName: string; netPayStr: string | null;
  leaveBalances: LeaveBalanceItem[]; announcements: AnnouncementItem[]; myTasks: number; pendingApprovals: number;
  leaveRequests: number; openClaims: number; checkedInToday: boolean; checkInTime: string | null; checkOutTime: string | null;
  employeeFound: boolean; firstName: string; initials: string; last7: AttendanceDay[];
};
export default async function EmployeeDashboardPage() {
  const { avatarUrl, jobTitle, department, managerName, netPayStr, leaveBalances, announcements, myTasks, pendingApprovals, leaveRequests, openClaims, checkInTime, checkOutTime, employeeFound, firstName, initials, last7 } = await viewData<DashboardData>("employee-dashboard");
  // Markup follows the approved prototype (new screens/self-service.html); data and links are unchanged.
  // The Employee layout is not `.hv`, so this page renders its own `.hv[data-page="self-service"]` root.
  const statCards = [
    { label: "My Tasks", value: myTasks, icon: "list", tone: "" },
    { label: "Pending Approvals", value: pendingApprovals, icon: "clock", tone: "ic-amber" },
    { label: "Leave Requests", value: leaveRequests, icon: "cal", tone: "ic-green" },
    { label: "Open Claims", value: openClaims, icon: "receipt", tone: "ic-red" },
  ];

  const quickActions = [
    { label: "Profile", href: "/Employee/my-profile", icon: "users" },
    { label: "Apply Leave", href: "/Employee/leaves-management", icon: "cal" },
    { label: "Claims", href: "/Employee/reimbursements-claims", icon: "receipt" },
    { label: "View Pay slip", href: "/Employee/payslips-docs", icon: "wallet" },
    { label: "Check attendance", href: "/Employee/leaves-management", icon: "clock" },
  ];

  const payPeriod = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date());

  return (
    <div className="hv" data-page="self-service">
      <div className="kpis">
        {statCards.map((card) => (
          <div key={card.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${card.tone}`}><HvIcon name={card.icon} /></span>{card.label}</div>
            <div className="k-val"><CountUp value={card.value} /></div>
          </div>
        ))}
      </div>

      <div className="grid g12">
        <div className="s8 col">
          {/* Welcome */}
          <section className="card welcome">
            <DashboardAvatar src={avatarUrl} initials={initials} />
            <div>
              <h1 style={{ fontSize: 20, letterSpacing: "-.4px" }}>Welcome back, {firstName}</h1>
              <p>
                {jobTitle}
                {jobTitle && department && " · "}
                {department}
              </p>
              {managerName && <p>Manager: <b>{managerName}</b></p>}
            </div>
          </section>

          {/* Quick actions */}
          <section className="card">
            <div className="ch"><h3>Quick Actions</h3></div>
            <div className="qa4" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))" }}>
              {quickActions.map((action) => (
                <Link key={action.label} href={action.href}><span className="sq"><HvIcon name={action.icon} /></span>{action.label}</Link>
              ))}
            </div>
          </section>

          {/* Today / Attendance */}
          <section className="card">
            <div className="ch"><h3>Today / Attendance</h3></div>

            <CheckInButton key={`${checkInTime}-${checkOutTime}`} initialTime={checkInTime} initialCheckOutTime={checkOutTime} disabled={!employeeFound} />

            <p className="eyebrow" style={{ margin: "18px 0 6px" }}>Last 7 Days</p>
            {last7.length === 0 ? (
              <div className="empty"><HvIcon name="clock" />No attendance yet.</div>
            ) : (
              <div className="list">
                {last7.map((day) => (
                  <div key={day.key} className="li">
                    <div className="t"><b>{day.label}</b></div>
                    {day.status === "weekly-off" && <span className="chip amber dot">Weekly Off</span>}
                    {day.status === "unrecorded" && <span className="chip grey"><HvIcon name="x" />No attendance recorded</span>}
                    {day.status === "checked" && day.checkIn && (
                      <span className="chip green"><HvIcon name="check" />{`${day.checkIn}${day.checkOut ? ` – ${day.checkOut}` : ""}`}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="s4 col">
          {/* Latest Pay Slip */}
          <section className="card">
            <div className="ch"><h3>Latest Pay Slip</h3></div>
            <div className="mini">
              <div><small>Pay Period</small><b style={{ fontSize: 14 }}>{payPeriod}</b></div>
              <div><small>Net Pay</small><b style={{ color: "var(--green)" }}>{netPayStr ?? "—"}</b></div>
            </div>
            <div className="hlinks" style={{ marginTop: 14 }}>
              <Link href="/Employee/payslips-docs" className="btn sm"><HvIcon name="eye" />View</Link>
              <Link href="/Employee/payslips-docs" className="btn sm"><HvIcon name="download" />Download</Link>
            </div>
          </section>

          {/* Leave Balance */}
          <section className="card">
            <div className="ch"><h3>Leave Balance</h3><div className="r"><Link className="more" href="/Employee/leaves-management">View Leave Details <HvIcon name="chev" /></Link></div></div>
            {leaveBalances.length === 0 ? (
              <div className="empty"><HvIcon name="cal" />No leave balances configured.</div>
            ) : (
              leaveBalances.map((lb) => {
                const pct = lb.total > 0 ? Math.round((lb.used / lb.total) * 100) : 0;
                return (
                  <div key={lb.type} className="lb">
                    <div className="top"><b>{lb.type}</b><span>{lb.used}/{lb.total}</span></div>
                    <div className="track"><i style={{ width: `${pct}%`, background: lb.color }} /></div>
                    <small style={{ display: "block", marginTop: 4, fontSize: 11, color: "var(--muted)" }}>{lb.remaining} remaining</small>
                  </div>
                );
              })
            )}
          </section>

          {/* Announcements */}
          <section className="card">
            <div className="ch"><h3>Announcements</h3><div className="r"><Link className="more" href="/Employee/Dashboard">View all announcements <HvIcon name="chev" /></Link></div></div>
            {announcements.length === 0 ? (
              <div className="empty"><HvIcon name="send" />No announcements right now.</div>
            ) : (
              <div className="list">
                {announcements.map((item) => (
                  <div key={item.id} className="li">
                    <div className="t">
                      <b>{item.title}</b>
                      <small>{item.description}</small>
                      <small>{item.dept} · {item.date}</small>
                    </div>
                    <span className={announcementTagClass(item.tag)}>{item.tag}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

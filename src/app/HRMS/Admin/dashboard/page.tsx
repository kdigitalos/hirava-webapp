"use client";

// HRMS admin dashboard. Markup and classes follow the approved prototype (new screens/dashboard.html);
// data, links and the add-meeting flow are unchanged from the original page.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { AdminDashboardResponse } from "@/contracts/api/admin/dashboard";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, Bar, CountUp, Ring, RING_COLOURS } from "@/features/hv/primitives";

type ScheduleItem = {
  id: string;
  type: "meetings" | "events";
  title: string;
  location: string;
  startAt: string;
  endAt: string;
};

type Kpi = { label: string; icon: string; tone?: string; value: number | null; decimals?: number; suffix?: string; trend: string; trendTone: "n" | "up" | "bad" };

export default function AdminDashboardPage() {
  const [dashboardData, setDashboardData] = useState<AdminDashboardResponse | null>(null);
  const [scheduleItems, setScheduleItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [meetingsTab, setMeetingsTab] = useState<"Meetings" | "Events">("Meetings");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashRes, schedRes] = await Promise.all([
        fetch("/api/admin/dashboard", { cache: "no-store" }),
        fetch("/api/admin/schedule-items", { cache: "no-store" }),
      ]);
      if (dashRes.ok) {
        setDashboardData((await dashRes.json()) as AdminDashboardResponse);
      } else if (dashRes.status === 403) {
        setError("Access forbidden. Admin role required.");
      } else if (dashRes.status === 503) {
        setError("Database is not configured.");
      } else {
        setError("Failed to load dashboard data.");
      }
      if (schedRes.ok) {
        const schedJson = (await schedRes.json()) as { items: ScheduleItem[] };
        setScheduleItems(schedJson.items || []);
      }
    } catch {
      setError("Could not connect to database API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial load, same as the original page
    void loadDashboard();
  }, [loadDashboard]);

  const summary = dashboardData?.summary;
  const signed = (n: number) => `${n >= 0 ? "▲ +" : "▼ "}${n}`;
  const kpis: Kpi[] = [
    { label: "Total Employees", icon: "users", value: summary?.totalEmployees ?? null, trend: "Current headcount", trendTone: "n" },
    {
      label: "New Hires", icon: "userplus", tone: "ic-green", value: summary?.newHires30d ?? null,
      trend: summary?.newHiresChangePercent != null ? `${signed(Math.round(summary.newHiresChangePercent))}% vs previous 30 days` : "Last 30 days",
      trendTone: summary?.newHiresChangePercent == null || summary.newHiresChangePercent === 0 ? "n" : summary.newHiresChangePercent > 0 ? "up" : "bad",
    },
    { label: "Pending Approvals", icon: "clock", tone: "ic-amber", value: summary?.pendingApprovals ?? null, trend: "Leaves / Exits / Docs", trendTone: "n" },
    {
      label: "Attrition Rate", icon: "door", tone: "ic-red", value: summary?.attritionRate30dPercent ?? null, decimals: 1, suffix: "%",
      trend: summary?.attritionChangePercentPoints != null ? `${signed(summary.attritionChangePercentPoints)} pts vs previous 30 days` : "Last 30 days",
      // Rising attrition is bad news.
      trendTone: summary?.attritionChangePercentPoints == null || summary.attritionChangePercentPoints === 0 ? "n" : summary.attritionChangePercentPoints > 0 ? "bad" : "up",
    },
  ];

  return (
    <div className="hv" data-page="dashboard">
      {error && <div className="info amber"><HvIcon name="alert" />{error}</div>}
      {loading && !dashboardData && <div className="empty"><HvIcon name="clock" />Loading live database metrics…</div>}

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <span className="per">Last 30 days</span>
            <div className="k-top"><span className={`k-ico ${k.tone ?? ""}`}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val">{k.value == null ? "—" : <CountUp value={k.value} decimals={k.decimals} suffix={k.suffix} />}</div>
            <div className={`trend ${k.trendTone}`}>{k.trend}</div>
          </div>
        ))}
      </div>

      <p className="qa-h">QUICK ACTIONS</p>
      <div className="qa">
        <Link href="/Admin/EmployeeManagement/employee-directory"><span className="sq"><HvIcon name="userplus" /></span>Add New Employee<span className="arr"><HvIcon name="chev" /></span></Link>
        <Link href="/HRMS/Admin/EmployeeManagement/document-repository?tab=documents"><span className="sq"><HvIcon name="upload" /></span>Upload Document<span className="arr"><HvIcon name="chev" /></span></Link>
        <Link href="/Admin/EmployeeSelfService/job-openings"><span className="sq"><HvIcon name="send" /></span>Post Announcement<span className="arr"><HvIcon name="chev" /></span></Link>
        <Link href="/Admin/OrganizationSetup/reporting-hierarchy"><span className="sq"><HvIcon name="layers" /></span>View Org Chart<span className="arr"><HvIcon name="chev" /></span></Link>
      </div>

      <div className="grid g12">
        <div className="s8 col">
          <PayrollActivities items={dashboardData?.payroll ?? []} />
          <Attendance items={dashboardData?.attendance ?? []} />
          <EmployeeList items={dashboardData?.employees ?? []} />
        </div>
        <div className="s4 col">
          <MeetingsEvents activeTab={meetingsTab} onTabChange={setMeetingsTab} scheduleItems={scheduleItems} onReloadSchedule={loadDashboard} />
          <EmployeeRoles mix={dashboardData?.jobTitleMix ?? []} total={summary?.totalEmployees} />
          <HiringExits data={dashboardData?.hiringExitsYear} />
          <AttritionTrend trend={dashboardData?.attritionTrend} />
        </div>
      </div>

      {/* Full-width row: keeps the two columns above level with real data (no stretched charts). */}
      <DepartmentHeadcount items={dashboardData?.departmentHeadcount ?? []} />
    </div>
  );
}

// ── Tables ───────────────────────────────────────────────────────────────────

const statusChip = (status: string) => {
  const s = status.toLowerCase();
  if (["paid", "on time", "active"].includes(s)) return "chip green dot";
  if (["pending", "late"].includes(s)) return "chip amber dot";
  if (["leave", "on leave"].includes(s)) return "chip blue dot";
  if (["inactive", "terminated", "exited"].includes(s)) return "chip red dot";
  return "chip dot";
};
const titleCase = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase().replace(/_/g, " ") : s);

function PayrollActivities({ items }: { items: AdminDashboardResponse["payroll"] }) {
  return (
    <section className="card flush">
      <div className="ch"><h3>Payroll Activities</h3><div className="r"><Link className="more" href="/Admin/EmployeeManagement/employee-directory">See more <HvIcon name="chev" /></Link></div></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table>
          <thead><tr><th>Employee name</th><th>Position</th><th>Salary paid</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((p, i) => (
              <tr key={`${p.name}-${i}`}>
                <td><div className="who"><Avatar name={p.name} initials={p.initials} /><b>{p.name}</b></div></td>
                <td>{p.position}</td>
                <td>{p.salary}</td>
                <td><span className={statusChip(p.status)}>{p.status}</span></td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={4}><div className="empty"><HvIcon name="wallet" />No payroll data found in database.</div></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Attendance({ items }: { items: AdminDashboardResponse["attendance"] }) {
  return (
    <section className="card flush">
      <div className="ch"><h3>Attendance</h3><div className="r"><Link className="more" href="/Admin/AttendanceLeave/times-attendance-tracker">View all <HvIcon name="chev" /></Link></div></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table>
          <thead><tr><th>Employee</th><th>Check in</th><th>Check out</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((a, i) => (
              <tr key={`${a.name}-${i}`}>
                <td><div className="who"><Avatar name={a.name} initials={a.initials} /><b>{a.name}</b></div></td>
                <td>{a.checkIn}</td>
                <td>{a.checkOut}</td>
                <td>{a.date}</td>
                <td>{a.status === "—" ? "—" : <span className={statusChip(a.status)}>{a.status}</span>}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={5}><div className="empty"><HvIcon name="clock" />No attendance recorded today yet.</div></td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function EmployeeList({ items }: { items: AdminDashboardResponse["employees"] }) {
  const [search, setSearch] = useState("");
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((e) => [e.name, e.id, e.employeeCode, e.role, e.lead].some((v) => v?.toLowerCase().includes(q)));
  }, [search, items]);

  return (
    <section className="card flush">
      <div className="ch">
        <h3>Employee List</h3>
        <div className="r">
          <div className="in-ico"><HvIcon name="search" /><input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employees..." style={{ width: 230, height: 36 }} /></div>
        </div>
      </div>
      <div className="tw" style={{ marginTop: 14, maxHeight: 420 }}>
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Job role</th><th>Status</th><th>Lead</th><th>Details</th></tr></thead>
          <tbody>
            {filtered.map((e, i) => (
              <tr key={`${e.id}-${i}`}>
                <td className="id-cell">{e.employeeCode}</td>
                <td><div className="who"><Avatar name={e.name} initials={e.initials} size="xs" /><b>{e.name}</b></div></td>
                <td>{e.role}</td>
                <td><span className={statusChip(e.status)}>{titleCase(e.status)}</span></td>
                <td>{e.lead}</td>
                <td><Link className="more" href="/Admin/EmployeeManagement/employee-directory">View details</Link></td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={6}><div className="empty"><HvIcon name="users" />{items.length === 0 ? "No employees stored in database." : "No employees match your search."}</div></td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Charts ───────────────────────────────────────────────────────────────────

function DepartmentHeadcount({ items }: { items: { name: string; count: number }[] }) {
  const max = Math.max(1, ...items.map((d) => d.count));
  return (
    <section className="card">
      <div className="ch"><h3>Department Headcount</h3><div className="r"><span className="live-b">Live Database Data</span></div></div>
      {items.length === 0 ? (
        <div className="empty"><HvIcon name="layers" />No departments with employees yet.</div>
      ) : (
        <div className="bars">
          {items.map((d) => (
            <div key={d.name} className="bc">
              <b style={{ fontSize: 12 }}>{d.count}</b>
              <Bar percent={(d.count / max) * 85} title={`${titleCase(d.name)}: ${d.count}`} />
              <small>{titleCase(d.name)}</small>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function EmployeeRoles({ mix, total }: { mix: AdminDashboardResponse["jobTitleMix"]; total?: number }) {
  const sum = mix.reduce((s, r) => s + r.value, 0);
  const count = total ?? sum;
  const segments: [number, string][] = sum ? mix.map((r, i) => [(r.value / sum) * 100, RING_COLOURS[i % RING_COLOURS.length]!]) : [];
  return (
    <section className="card">
      <div className="ch"><h3>Total Employee Roles</h3></div>
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <Ring size={124} stroke={16} segments={segments}><b><CountUp value={count} /></b><small>employees</small></Ring>
        <div className="legend">
          {mix.length === 0 && <div>No job roles yet</div>}
          {mix.map((r, i) => (
            <div key={r.label}><i style={{ background: RING_COLOURS[i % RING_COLOURS.length] }} />{r.label}<b>{r.value}</b></div>
          ))}
        </div>
      </div>
    </section>
  );
}

function linePath(values: number[], max: number) {
  const step = 320 / Math.max(1, values.length - 1);
  return values.map((v, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)} ${(110 - (v / max) * 85).toFixed(1)}`).join(" ");
}

function HiringExits({ data }: { data?: AdminDashboardResponse["hiringExitsYear"] }) {
  const labels = data?.monthLabels ?? ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const hires = data?.hires ?? labels.map(() => 0);
  const exits = data?.exits ?? labels.map(() => 0);
  const max = Math.max(1, ...hires, ...exits);
  const hirePath = linePath(hires, max);
  return (
    <section className="card">
      <div className="ch">
        <h3>Hiring &amp; Exits ({data?.year ?? new Date().getFullYear()})</h3>
        <div className="r lg"><span><i style={{ background: "var(--ac,#7c3aed)" }} />Hires</span><span><i style={{ background: "#f97066" }} />Exits</span></div>
      </div>
      <svg className="line-chart" viewBox="0 0 320 120" preserveAspectRatio="none" style={{ width: "100%", height: 130 }}>
        <defs><linearGradient id="hv-hg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--ac,#7c3aed)" stopOpacity=".2" /><stop offset="1" stopColor="var(--ac,#7c3aed)" stopOpacity="0" /></linearGradient></defs>
        <g stroke="#f1eef8"><line x1="0" x2="320" y1="30" y2="30" /><line x1="0" x2="320" y1="60" y2="60" /><line x1="0" x2="320" y1="90" y2="90" /></g>
        <path d={`${hirePath} L320 120 L0 120Z`} fill="url(#hv-hg)" />
        <path className="ln" d={hirePath} fill="none" stroke="var(--ac,#7c3aed)" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path className="ln" d={linePath(exits, max)} fill="none" stroke="#f97066" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="months">{labels.filter((_, i) => i % 2 === 0).map((m) => <span key={m}>{m.toUpperCase()}</span>)}</div>
    </section>
  );
}

function AttritionTrend({ trend }: { trend?: AdminDashboardResponse["attritionTrend"] }) {
  const labels = trend?.monthLabels ?? [];
  const hires = trend?.hires ?? [];
  const exits = trend?.exits ?? [];
  // Same scale as the prototype: never fewer than 4 per month, so one hire is a short bar, not a full one.
  const max = Math.max(4, ...hires, ...exits);
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const net = hires.reduce((a, b) => a + b, 0) - exits.reduce((a, b) => a + b, 0);
  return (
    <section className="card grow">
      <div className="ch"><h3>Attrition Trend</h3><p>Last 12 months — hires vs exits</p></div>
      <div className="lg"><span><i style={{ background: "var(--ac,#7c3aed)" }} />Hires</span><span><i style={{ background: "#f97066" }} />Exits</span></div>
      <div className="bars" style={{ gap: 6, minHeight: 110 }}>
        {labels.map((m, i) => (
          <div key={`${m}-${i}`} className="bc">
            <div style={{ display: "flex", gap: 2, alignItems: "flex-end", height: "100%", width: "100%", justifyContent: "center" }}>
              <Bar style={{ maxWidth: 9 }} percent={((hires[i] ?? 0) / max) * 100} title={`${m}: ${hires[i] ?? 0} hires`} />
              <Bar style={{ maxWidth: 9, background: "linear-gradient(180deg,#fda29b,#f97066)" }} percent={((exits[i] ?? 0) / max) * 100} title={`${m}: ${exits[i] ?? 0} exits`} />
            </div>
            <small>{m.charAt(0)}</small>
          </div>
        ))}
      </div>
      <div className="m3">
        <div><b><CountUp value={avg(hires)} decimals={1} /></b><small>Avg Monthly Hires</small></div>
        <div><b><CountUp value={avg(exits)} decimals={1} /></b><small>Avg Monthly Exits</small></div>
        <div><b><CountUp value={net} prefix={net >= 0 ? "+" : ""} /></b><small>Net Growth</small></div>
      </div>
    </section>
  );
}

// ── Meetings & Events ────────────────────────────────────────────────────────

const hhmm = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

function MeetingsEvents({ activeTab, onTabChange, scheduleItems, onReloadSchedule }: {
  activeTab: "Meetings" | "Events";
  onTabChange: (t: "Meetings" | "Events") => void;
  scheduleItems: ScheduleItem[];
  onReloadSchedule: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [startAt, setStartAt] = useState("");
  const [endAt, setEndAt] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const kind = activeTab === "Meetings" ? "Meeting" : "Event";

  const filtered = useMemo(
    () => scheduleItems.filter((item) => item.type === (activeTab === "Meetings" ? "meetings" : "events")),
    [scheduleItems, activeTab],
  );

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !startAt || !endAt) {
      setFormError("All fields are required.");
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetch("/api/admin/schedule-items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeTab === "Meetings" ? "meetings" : "events",
          title: title.trim(),
          location: location.trim(),
          startAt: new Date(startAt).toISOString(),
          endAt: new Date(endAt).toISOString(),
        }),
      });
      if (!res.ok) {
        const json = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(json?.error ?? "Failed to save schedule item.");
      }
      setTitle(""); setLocation(""); setStartAt(""); setEndAt("");
      setOpen(false);
      onReloadSchedule();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Error creating schedule item.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="card">
      <div className="ch"><h3>Meetings &amp; Events</h3><div className="r"><button type="button" className="btn sm" onClick={() => setOpen(true)}>+ Add {kind}</button></div></div>
      <div className="tabs" style={{ marginBottom: 12 }}>
        {(["Meetings", "Events"] as const).map((t) => (
          <button key={t} type="button" className={t === activeTab ? "on" : ""} style={t === activeTab ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined} onClick={() => onTabChange(t)}>{t}</button>
        ))}
      </div>
      {filtered.map((m) => (
        <div key={m.id} className="ev">
          <div className="tm"><b>{hhmm(m.startAt)}</b><small>{hhmm(m.endAt)}</small></div>
          <div className="t"><b>{m.title}</b><small><HvIcon name="pin" />{m.location}</small></div>
        </div>
      ))}
      {filtered.length === 0 && <div className="empty"><HvIcon name="cal" />No {activeTab.toLowerCase()} scheduled in database. Use + Add to schedule one.</div>}

      {open && (
        <>
          <div className="scrim open" onClick={() => setOpen(false)} />
          <form className="modal open" onSubmit={save} role="dialog" aria-modal="true" aria-label={`Add New ${kind}`}>
            <div className="dh"><span className="sq"><HvIcon name="cal" /></span><div><h3>Add New {kind}</h3></div><button type="button" className="ibtn x" onClick={() => setOpen(false)} aria-label="Close"><HvIcon name="x" /></button></div>
            <div className="db">
              {formError && <div className="info red" style={{ marginBottom: 14 }}>{formError}</div>}
              <div className="form">
                <div className="f full"><label>Title <i>*</i></label><input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Client Sync Meeting" /></div>
                <div className="f full"><label>Location <i>*</i></label><input className="input" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. Main Conference Room / Zoom" /></div>
                <div className="f"><label>Start time <i>*</i></label><input className="input" type="datetime-local" required value={startAt} onChange={(e) => setStartAt(e.target.value)} /></div>
                <div className="f"><label>End time <i>*</i></label><input className="input" type="datetime-local" required value={endAt} onChange={(e) => setEndAt(e.target.value)} /></div>
              </div>
            </div>
            <div className="df"><button type="button" className="btn" onClick={() => setOpen(false)}>Cancel</button><button type="submit" className="btn primary" disabled={submitting}>{submitting ? "Saving…" : "Save Schedule"}</button></div>
          </form>
        </>
      )}
    </section>
  );
}

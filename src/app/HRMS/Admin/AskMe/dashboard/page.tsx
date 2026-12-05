"use client";

// Helpdesk dashboard - prototype new screens/ask-me.html (ph + actions, kpis strip, department bars + quick
// stats, Recent Tickets flush table). Rendered inside the Ask Me layout's `.hv[data-page="ask-me"]` scope.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, Bar, CountUp } from "@/features/hv/primitives";
import { isEmployeeAskMePortal, resolveAskMeHref } from "@/lib/ask-me-base";
import type { AskMeAdminTicketRow } from "@/types/ask-me-ticket-ui";

import { PriorityChip, StatusChip } from "../_components/ask-me-chips";

/* --- Stat cards --- */
const STAT_CARDS = [
  { label: "Total Tickets", value: "0", sub: "Live from database", icon: "inbox", tone: "" },
  { label: "Open Tickets", value: "0", sub: "Needs attention", icon: "alert", tone: "ic-amber" },
  { label: "Closed Tickets", value: "0", sub: "Resolved", icon: "check", tone: "ic-green" },
  { label: "Avg Resolution Time", value: "—", sub: "Computed from closed/resolved", icon: "clock", tone: "ic-blue" },
];

const EMPLOYEE_STAT_CARDS = [
  { label: "My open requests", value: "0", sub: "Awaiting HR / IT", icon: "alert", tone: "ic-amber" },
  { label: "Resolved", value: "0", sub: "Last 90 days", icon: "check", tone: "ic-green" },
  { label: "Avg. first reply", value: "—", sub: "Based on your ticket history", icon: "clock", tone: "" },
];

/* --- Chart --- */
const DEFAULT_DEPT_DATA = [
  { name: "HR", value: 0 },
  { name: "Payroll", value: 0 },
  { name: "IT", value: 0 },
  { name: "Leave", value: 0 },
];

function DeptChart({ data }: { data: { name: string; value: number }[] }) {
  const dept = data.length > 0 ? data : DEFAULT_DEPT_DATA;
  const maxVal = Math.max(0, ...dept.map((d) => d.value));
  return (
    <div className="bars" style={{ height: 200 }}>
      {dept.map((d) => (
        <div key={d.name} className="bc">
          <b style={{ fontSize: 12 }}>{d.value}</b>
          <Bar percent={maxVal > 0 ? (d.value / maxVal) * 85 : 0} title={`${d.name}: ${d.value} tickets`} />
          <small>{d.name}</small>
        </div>
      ))}
    </div>
  );
}

/** Counts up plain integers; other labels (e.g. "6.4h", "Unavailable") are shown as-is. */
function StatValue({ value }: { value: string | number }) {
  const text = String(value);
  return /^\d+$/.test(text) ? <CountUp value={Number(text)} /> : <>{text}</>;
}

/* --- Quick Stats --- */
const QUICK_STATS = [
  { label: "Escalated", value: 0 },
  { label: "In Progress", value: 0 },
  { label: "Unassigned", value: 0 },
  { label: "Critical Priority", value: 0 },
];

/* --- Recent tickets --- */
type Priority = "High" | "Medium" | "Low" | "Critical";
type TicketStatus = "In Progress" | "Open" | "Escalated" | "Closed" | "Resolved";

type AdminStats = {
  total: number;
  open: number;
  closed: number;
  inProgress: number;
  escalated: number;
  unassigned: number;
  critical: number;
  avgResolutionLabel: string;
  departmentDistribution: { name: string; value: number }[];
};

type AdminTicketRow = {
  id: string;
  rowId: string;
  employee: string;
  initials: string;
  avatarColor: string;
  dept: string;
  subject: string;
  category: string;
  priority: Priority;
  status: TicketStatus;
  assignedTo: string;
  created: string;
};

function mapAskMeRowToDashboardRow(row: AskMeAdminTicketRow): AdminTicketRow {
  return {
    id: row.ticketNumber,
    rowId: row.rowId,
    employee: row.employee,
    initials: row.initials,
    avatarColor: row.avatarColor,
    dept: row.dept,
    subject: row.subject,
    category: row.category,
    priority: row.priority,
    status: row.status,
    assignedTo: row.assignedAgent,
    created: row.createdDate,
  };
}

export default function AskMeDashboardPage() {
  const pathname = usePathname();
  const isEmployeePortal = isEmployeeAskMePortal(pathname);
  const ticketsHref = resolveAskMeHref("/Admin/AskMe/tickets", pathname);
  const kbHref = resolveAskMeHref("/Admin/AskMe/knowledge-base", pathname);

  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [adminTickets, setAdminTickets] = useState<AdminTicketRow[] | null>(null);
  const [employeeTickets, setEmployeeTickets] = useState<AdminTicketRow[] | null>(null);
  // Fetch live dashboard data for admin/agent and employee scopes.
  useEffect(() => {
    let cancelled = false;
    if (isEmployeePortal) {
      void fetch("/api/ask-me/tickets?scope=mine", { cache: "no-store" })
        .then((r) =>
          r.ok ? (r.json() as Promise<{ tickets: AskMeAdminTicketRow[] }>) : null,
        )
        .then((res) => {
          if (cancelled) return;
          const rows = (res?.tickets ?? []).map(mapAskMeRowToDashboardRow);
          setEmployeeTickets(rows);
        })
        .catch(() => {
          if (!cancelled) setEmployeeTickets([]);
        });
      return () => {
        cancelled = true;
      };
    }
    void Promise.all([
      fetch("/api/admin/support-tickets/stats", { cache: "no-store" }).then((r) =>
        r.ok ? (r.json() as Promise<AdminStats>) : null,
      ),
      fetch("/api/admin/support-tickets?limit=8", { cache: "no-store" }).then((r) =>
        r.ok ? (r.json() as Promise<{ items: AdminTicketRow[] }>) : null,
      ),
    ])
      .then(([stats, list]) => {
        if (cancelled) return;
        if (stats) setAdminStats(stats);
        setAdminTickets(list?.items ?? []);
      })
      .catch(() => {
        if (!cancelled) setAdminTickets([]);
      });
    return () => {
      cancelled = true;
    };
  }, [isEmployeePortal]);

  // Build admin stat cards from live data when available, show unavailable values until the API responds.
  const liveStatCards = adminStats
    ? STAT_CARDS.map((c, i) => {
        const valueOverride =
          i === 0 ? String(adminStats.total)
            : i === 1 ? String(adminStats.open)
            : i === 2 ? String(adminStats.closed)
            : i === 3 ? adminStats.avgResolutionLabel
            : c.value;
        return { ...c, value: valueOverride };
      })
    : STAT_CARDS.map(card => ({...card,value:"Unavailable"}));

  const tableRows: AdminTicketRow[] = isEmployeePortal
    ? (employeeTickets ?? [])
    : (adminTickets ?? []);
  const employeeStatCards = (() => {
    const total = tableRows.length;
    const open = tableRows.filter((t) => t.status !== "Resolved" && t.status !== "Closed").length;
    const resolved = tableRows.filter((t) => t.status === "Resolved" || t.status === "Closed").length;
    return EMPLOYEE_STAT_CARDS.map((card, index) => {
      const value = index === 0 ? String(open) : index === 1 ? String(resolved) : total > 0 ? "Live" : "—";
      return { ...card, value };
    });
  })();
  const statCards = isEmployeePortal ? employeeStatCards : liveStatCards;
  const liveQuickStats = adminStats
    ? [
        { label: "Escalated",       value: adminStats.escalated },
        { label: "In Progress",     value: adminStats.inProgress },
        { label: "Unassigned",      value: adminStats.unassigned },
        { label: "Critical Priority", value: adminStats.critical },
      ]
    : QUICK_STATS.map(card => ({...card,value:"Unavailable"}));
  const liveDeptData = adminStats?.departmentDistribution ?? [];

  const formatCategory = (v: string) => {
    const value = v.toLowerCase();
    if (value === "it") return "IT";
    if (value === "hr") return "HR";
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  return (
    <>
      <div className="ph">
        <div>
          <h1>{isEmployeePortal ? "Ask Me" : "Helpdesk Dashboard"}</h1>
          {isEmployeePortal ? <p>Submit requests to HR or IT and track their status here.</p> : null}
        </div>
        <div className="actions">
          {!isEmployeePortal ? (
            <>
              <button type="button" className="btn"><HvIcon name="search" />Manage Categories</button>
              <button type="button" className="btn"><HvIcon name="users" />Assign Agents</button>
              <button type="button" className="btn"><HvIcon name="alert" />View Escalations</button>
            </>
          ) : null}
          <Link href={resolveAskMeHref("/Admin/AskMe/tickets/new", pathname)} className="btn primary">
            <HvIcon name="plus" />Create Ticket
          </Link>
        </div>
      </div>

      <div className="kpis">
        {statCards.map((c) => (
          <div key={c.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${c.tone}`.trim()}><HvIcon name={c.icon} /></span>{c.label}</div>
            <div className="k-val"><StatValue value={c.value} /></div>
            <div className="k-sub">{c.sub}</div>
          </div>
        ))}
      </div>

      {isEmployeePortal ? (
        <section className="card">
          <div className="ch" style={{ marginBottom: 0 }}>
            <span className="sq"><HvIcon name="help" /></span>
            <div>
              <h3>Knowledge base</h3>
              <small style={{ fontSize: 12, color: "var(--muted)" }}>
                Browse articles for common questions before opening a ticket.
              </small>
            </div>
            <div className="r"><Link href={kbHref} className="btn">Browse articles</Link></div>
          </div>
        </section>
      ) : (
        <div className="grid g12">
          <section className="card s8">
            <div className="ch"><h3>Department-wise Ticket Distribution</h3></div>
            <DeptChart data={liveDeptData} />
          </section>
          <section className="card s4">
            <div className="ch"><h3>Quick Stats</h3></div>
            <div className="qs">
              {liveQuickStats.map((s) => (
                <div key={s.label}><b><StatValue value={s.value} /></b><small>{s.label}</small></div>
              ))}
            </div>
            <button type="button" className="btn sm" style={{ marginTop: 14, width: "100%", justifyContent: "center" }}>
              View Detailed Reports
            </button>
          </section>
        </div>
      )}

      <section className="card flush">
        <div className="ch">
          <h3>{isEmployeePortal ? "My tickets" : "Recent Tickets"}</h3>
          <div className="r">
            <Link href={ticketsHref} className="more">{isEmployeePortal ? "View all my tickets →" : "View All Tickets →"}</Link>
          </div>
        </div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Ticket ID</th>
                {!isEmployeePortal ? <th>Employee</th> : null}
                <th>Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                {!isEmployeePortal ? <th>Assigned To</th> : null}
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={isEmployeePortal ? 6 : 8}>
                    <div className="empty"><HvIcon name="inbox" />No recent tickets found.</div>
                  </td>
                </tr>
              ) : (
                tableRows.map((t) => (
                  <tr key={t.id}>
                    <td><b>{t.id}</b></td>
                    {!isEmployeePortal ? (
                      <td>
                        <div className="who">
                          <Avatar name={t.employee} initials={t.initials} size="xs" />
                          <div><b>{t.employee}</b><small>{t.dept}</small></div>
                        </div>
                      </td>
                    ) : null}
                    <td>{t.subject}</td>
                    <td>{formatCategory(t.category)}</td>
                    <td><PriorityChip value={t.priority} /></td>
                    <td><StatusChip value={t.status} /></td>
                    {!isEmployeePortal ? (
                      <td>{t.assignedTo === "Unassigned" ? <i style={{ color: "var(--muted)" }}>Unassigned</i> : t.assignedTo}</td>
                    ) : null}
                    <td>{t.created}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

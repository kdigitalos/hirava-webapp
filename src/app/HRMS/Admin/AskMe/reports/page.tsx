"use client";

// Helpdesk reports - prototype new screens/ask-me.html language: ph with filters + export actions, kpis strip,
// agent table in `card flush` + `tw`, category breakdown as animated `.track` bars.
import { useEffect, useMemo, useState } from "react";

import { kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, useGrow } from "@/features/hv/primitives";

/* ─── Types ──────────────────────────────────────────────── */
type ReportType = "Ticket Summary Report" | "Agent Performance Report" | "Category Breakdown Report";
type Period     = "This Month" | "Last Month" | "Last 3 Months" | "This Year";

type AgentRow = {
  name: string;
  department: string;
  assigned: number;
  resolved: number;
  pending: number;
};
type CategoryRow = { label: string; tickets: number; total: number };
type ReportsResponse = {
  summary: {
    totalTickets: number;
    resolvedTickets: number;
    avgResolutionHours: number;
    activeAgents: number;
  };
  agentPerformance: AgentRow[];
  categoryBreakdown: CategoryRow[];
};

/* ─── Helpers ────────────────────────────────────────────── */
function resolutionRate(a: AgentRow) {
  if (a.assigned === 0) return 0;
  return Math.round((a.resolved / a.assigned) * 100);
}

function ProgressBar({ pct }: { pct: number }) {
  const width = useGrow(Math.min(pct, 100));
  return (
    <div className="track">
      <i style={{ width: `${width}%` }} />
    </div>
  );
}

const REPORT_TYPES: ReportType[] = [
  "Ticket Summary Report",
  "Agent Performance Report",
  "Category Breakdown Report",
];
const PERIODS: Period[] = ["This Month", "Last Month", "Last 3 Months", "This Year"];

/* ─── Page ───────────────────────────────────────────────── */
export default function AskMeReportsPage() {
  const [reportType, setReportType] = useState<ReportType>("Ticket Summary Report");
  const [period, setPeriod]         = useState<Period>("This Month");
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState<null | "excel" | "pdf">(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ period });
    void fetch(`/api/ask-me/reports?${params.toString()}`, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("failed");
        return res.json() as Promise<ReportsResponse>;
      })
      .then((json) => {
        if (cancelled) return;
        setData(json);
        setError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setData(null);
        setError("Could not load report data.");
      });
    return () => {
      cancelled = true;
    };
  }, [period]);

  const agents = data?.agentPerformance ?? [];
  const categories = data?.categoryBreakdown ?? [];
  const stats = useMemo(
    () => [
      { label: "Total Tickets", value: String(data?.summary.totalTickets ?? 0), icon: "inbox", tone: "" },
      { label: "Resolved", value: String(data?.summary.resolvedTickets ?? 0), icon: "check", tone: "ic-green" },
      { label: "Avg Resolution", value: `${(data?.summary.avgResolutionHours ?? 0).toFixed(1)}h`, icon: "clock", tone: "ic-blue" },
      { label: "Active Agents", value: String(data?.summary.activeAgents ?? 0), icon: "users", tone: "ic-amber" },
    ],
    [data],
  );

  async function exportReport(format: "excel" | "pdf") {
    setExporting(format);
    try {
      const params = new URLSearchParams({ period, format });
      const res = await fetch(`/api/ask-me/reports/export?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Export failed");
      }
      const blob = await res.blob();
      const ext = format === "pdf" ? "pdf" : "xlsx";
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = `ask-me-report-${period.toLowerCase().replace(/\s+/g, "-")}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
    } catch {
      window.alert("Could not export report. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <>
      <div className="ph">
        <div>
          <h1>Reports</h1>
          <p>Export and analyze helpdesk performance</p>
        </div>
        <div className="actions">
          <select
            className="input"
            aria-label="Report type"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
          >
            {REPORT_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select
            className="input"
            aria-label="Period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as Period)}
          >
            {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          <button type="button" className="btn" onClick={() => void exportReport("excel")} disabled={exporting !== null}>
            <HvIcon name="download" />
            {exporting === "excel" ? "Exporting..." : "Export to Excel"}
          </button>
          <button type="button" className="btn primary" onClick={() => void exportReport("pdf")} disabled={exporting !== null}>
            <HvIcon name="download" />
            {exporting === "pdf" ? "Exporting..." : "Export to PDF"}
          </button>
        </div>
      </div>

      {error ? <div className="info amber"><HvIcon name="alert" />{error}</div> : null}
      {data === null && !error ? <div className="empty"><HvIcon name="clock" />Loading reports...</div> : null}

      <div className="kpis">
        {stats.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val">{k.value}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="ch"><h3>Agent Performance</h3></div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                {["Agent Name", "Department", "Assigned", "Resolved", "Pending", "Resolution Rate"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {agents.length === 0 ? (
                <tr><td colSpan={6}><div className="empty"><HvIcon name="users" />No agent activity for this period.</div></td></tr>
              ) : agents.map((agent) => {
                const rate = resolutionRate(agent);
                return (
                  <tr key={agent.name}>
                    <td><div className="who"><Avatar name={agent.name} size="xs" /><b>{agent.name}</b></div></td>
                    <td>{agent.department}</td>
                    <td className={kit.num}>{agent.assigned}</td>
                    <td className={kit.num}><b style={{ color: "var(--green)" }}>{agent.resolved}</b></td>
                    <td className={kit.num}><b style={{ color: "var(--amber)" }}>{agent.pending}</b></td>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <div style={{ width: 128 }}>
                          <ProgressBar pct={rate} />
                        </div>
                        <span className={kit.num} style={{ minWidth: 40, textAlign: "right" }}>{rate}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="ch"><h3>Ticket Category Breakdown</h3></div>
        {categories.length === 0 ? <div className="empty"><HvIcon name="layers" />No tickets for this period.</div> : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "16px 28px" }}>
            {categories.map((cat) => {
              const pct = Math.round((cat.tickets / cat.total) * 100);
              return (
                <div key={cat.label}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6, fontSize: 12.5 }}>
                    <span style={{ fontWeight: 600 }}>{cat.label}</span>
                    <span className={kit.num} style={{ color: "var(--muted)" }}>
                      {cat.tickets} tickets ({pct}.0%)
                    </span>
                  </div>
                  <ProgressBar pct={pct} />
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

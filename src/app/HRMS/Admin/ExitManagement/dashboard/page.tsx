"use client";

// Exit dashboard. Markup and classes follow the approved prototype (new screens/exit.html);
// data, links, export and the initiate-exit flow are unchanged from the original page.
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import type {
  ExitDashboardResponse,
  RecentExitRequest,
  RecentExitStatus,
} from "@/contracts/api/admin/exit-dashboard";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, CountUp, Ring } from "@/features/hv/primitives";

import { InitiateExitModal } from "../_components/initiate-exit-modal";
import { ClearanceTasks } from "@/features/offboarding/Clearance";
import x from "../_components/exit.module.css";

type Period = "Month" | "Quarter" | "Year";
const PERIODS: Period[] = ["Month", "Quarter", "Year"];

const PERIOD_PARAM: Record<Period, "month" | "quarter" | "year"> = {
  Month: "month",
  Quarter: "quarter",
  Year: "year",
};

const STAT_ORDER: (keyof ExitDashboardResponse["stats"])[] = [
  "totalExits",
  "upcomingExits",
  "pendingApprovals",
  "clearancePending",
  "fnfPending",
];

const STAT_LABEL: Record<keyof ExitDashboardResponse["stats"], string> = {
  totalExits: "Total Exits",
  upcomingExits: "Upcoming Exits",
  pendingApprovals: "Pending Approvals",
  clearancePending: "Clearance Pending",
  fnfPending: "F&F Pending",
};

// Icon and tone per KPI, as in the prototype.
const STAT_ICON: Record<keyof ExitDashboardResponse["stats"], { icon: string; tone: string }> = {
  totalExits: { icon: "door", tone: "" },
  upcomingExits: { icon: "cal", tone: "ic-blue" },
  pendingApprovals: { icon: "clock", tone: "ic-amber" },
  clearancePending: { icon: "check", tone: "ic-teal" },
  fnfPending: { icon: "wallet", tone: "ic-red" },
};

function PieChart({
  reasons,
  exits,
}: {
  reasons: ExitDashboardResponse["reasons"];
  exits: number;
}) {
  const total = reasons.reduce((acc, d) => acc + d.pct, 0);
  if (reasons.length === 0 || total === 0) {
    return <div className="empty"><HvIcon name="chart" />No exit reason data in this period.</div>;
  }
  const segments: [number, string][] = reasons.map((d) => [(d.pct / total) * 100, d.color]);
  return (
    <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
      <Ring size={140} stroke={20} segments={segments}>
        <b><CountUp value={exits} /></b>
        <small>{exits === 1 ? "exit" : "exits"}</small>
      </Ring>
      <div className="legend" style={{ minWidth: 180 }}>
        {reasons.map((s) => (
          <div key={s.label + s.pct + s.color}>
            <i style={{ background: s.color }} />
            <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
            <b>{s.pct}%</b>
          </div>
        ))}
      </div>
    </div>
  );
}

const QUICK_ACTIONS: { label: string; icon: string; href?: string; opensInitiate?: boolean }[] = [
  { label: "Initiate New Exit", icon: "door", opensInitiate: true },
  { label: "Start Clearance", icon: "check", href: "/Admin/ExitManagement/exit-employees" },
  { label: "Process F&F", icon: "wallet", href: "/Admin/ExitManagement/full-final-settlement" },
  { label: "Generate Report", icon: "download" },
];

export default function ExitManagementDashboardPage() {
  const [period, setPeriod] = useState<Period>("Month");
  const [initiateExitOpen, setInitiateExitOpen] = useState(false);
  const [data, setData] = useState<ExitDashboardResponse | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async (p: Period) => {
    const q = PERIOD_PARAM[p];
    try {
      const res = await fetch(`/api/admin/exit-dashboard?period=${q}`, { cache: "no-store" });
      if (!res.ok) {
        if (res.status === 403) {
          setLoadError("You don’t have access to this dashboard.");
        } else if (res.status === 503) {
          setLoadError("Database is not configured (DATABASE_URL).");
        } else {
          setLoadError("Could not load exit dashboard.");
        }
        setData(null);
        return;
      }
      const j = (await res.json()) as ExitDashboardResponse;
      setData(j);
      setLoadError(null);
    } catch {
      setLoadError("Could not load exit dashboard.");
      setData(null);
    }
  }, []);

  useEffect(() => {
    void load(period);
  }, [period, load]);

  const exportReport = useCallback(() => {
    if (!data) return;
    const name = `exit-dashboard-${data.period.kind}-${data.period.startIso.slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  }, [data]);

  return (
    <div className="hv" data-page="exit">
      <div className="ph">
        <div>
          <h1>Exit Dashboard</h1>
          <p>Overview of employee exits and clearances</p>
        </div>
        <div className="actions" style={{ alignItems: "center" }}>
          <div role="group" aria-label="Period" className={`tabs ${x.pills}`}>
            {PERIODS.map((p) => (
              <button key={p} type="button" aria-pressed={period === p} className={period === p ? "on" : ""} onClick={() => setPeriod(p)}>
                {p}
              </button>
            ))}
          </div>
          <button type="button" className="btn" onClick={exportReport} disabled={!data}>
            <HvIcon name="download" />Export Report
          </button>
          <button type="button" className="btn primary" onClick={() => setInitiateExitOpen(true)}>
            <HvIcon name="door" />Initiate Exit
          </button>
        </div>
      </div>

      {loadError && <div className="info amber"><HvIcon name="alert" />{loadError}</div>}

      <div className="kpis">
        {STAT_ORDER.map((key) => {
          const v = data?.stats[key];
          const st = STAT_ICON[key];
          return (
            <div key={key} className="card kpi lift">
              <div className="k-top"><span className={`k-ico ${st.tone}`}><HvIcon name={st.icon} /></span>{STAT_LABEL[key]}</div>
              <div className="k-val">{v === undefined ? "—" : <CountUp value={v} />}</div>
            </div>
          );
        })}
      </div>

      <div className={`qa ${x.qaRow}`} aria-label="Quick Actions">
        {QUICK_ACTIONS.map((a) => {
          const content = (
            <>
              <span className="sq"><HvIcon name={a.icon} /></span>
              {a.label}
              <span className="arr"><HvIcon name="chev" /></span>
            </>
          );
          if (a.opensInitiate) {
            return <button key={a.label} type="button" onClick={() => setInitiateExitOpen(true)}>{content}</button>;
          }
          if (a.href) {
            return <Link key={a.label} href={a.href}>{content}</Link>;
          }
          return <button key={a.label} type="button" onClick={exportReport} disabled={!data}>{content}</button>;
        })}
      </div>

      <div className="grid g12">
        <section className={`card s6 ${x.stretch}`}>
          <div className="ch"><h3>Exit Reasons Analysis</h3><p>Based on the primary reason on each exit in this period</p></div>
          <div className={x.fill}>
            {data ? <PieChart reasons={data.reasons} exits={data.stats.totalExits} /> : null}
          </div>
        </section>

        <RecentExitRequests requests={data?.recentRequests ?? null} loading={!data && !loadError} />
      </div>

      <ClearanceTasks />

      <InitiateExitModal
        open={initiateExitOpen}
        onClose={() => setInitiateExitOpen(false)}
        onSubmitted={() => load(period)}
      />
    </div>
  );
}

function formatExitDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

const RECENT_CHIP: Record<RecentExitStatus, string> = {
  "Pending Approval": "chip amber",
  "Clearance In Progress": "chip blue",
  "F&F Pending": "chip red",
};

function RecentExitRequests({
  requests,
  loading,
}: {
  requests: RecentExitRequest[] | null;
  loading: boolean;
}) {
  return (
    <section className="card s6">
      <div className="ch">
        <h3>Recent Exit Requests</h3>
        <div className="r"><Link className="more" href="/Admin/ExitManagement/exit-employees">View All</Link></div>
      </div>
      {loading ? (
        <div className="empty"><HvIcon name="clock" />Loading recent exit requests…</div>
      ) : !requests || requests.length === 0 ? (
        <div className="empty"><HvIcon name="door" />No active exit requests yet.</div>
      ) : (
        <div className="list">
          {requests.map((r) => (
            <div key={r.id} className="li">
              <Avatar name={r.name} initials={r.initials} />
              <div className="t">
                <b>{r.name}</b>
                <small>{r.department} • Exit Date: {formatExitDate(r.exitDateIso)}</small>
              </div>
              <span className={RECENT_CHIP[r.status]}>{r.status}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

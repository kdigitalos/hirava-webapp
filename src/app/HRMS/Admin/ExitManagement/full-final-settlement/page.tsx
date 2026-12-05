"use client";

// Full & Final Settlement. Prototype language from new screens/exit.html (ph, info, kpis, card pair, card flush + tw table, pager);
// data, totals, chart series, row actions and modals are unchanged.
import { useCallback, useEffect, useMemo, useState } from "react";

import { usePagination } from "@/app/components/shell-table-pagination";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar as HvAvatar, CountUp } from "@/features/hv/primitives";

import { HvPager } from "../_components/hv-pager";
import x from "../_components/exit.module.css";
import { FnfSettlementRowActions } from "./_components/fnf-settlement-row-actions";
import { ProcessSettlementModal } from "./_components/process-settlement-modal";
import { ViewSettlementModal } from "./_components/view-settlement-modal";
import type { FnfSettlementListRow } from "./_lib/fnf-settlement-client-types";

function payablePaise(row: { companyPayoutPaise: number | null; netAmountPaise: number }): number {
  return row.companyPayoutPaise != null ? row.companyPayoutPaise : row.netAmountPaise;
}

function recoveryPaise(row: { employeeRecoveryPaise: number | null }): number {
  return row.employeeRecoveryPaise ?? 0;
}

function formatInrFromPaise(paise: number): string {
  const rupees = Math.round(paise) / 100;
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
    }).format(rupees);
  } catch {
    return `₹${rupees.toFixed(0)}`;
  }
}

function currentMonthPrefixUtc(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

function buildChartSeries(rows: FnfSettlementListRow[]) {
  const now = new Date();
  const months: { key: string; label: string; payout: number; recovery: number }[] = [];
  for (let i = 2; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push({
      key: `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`,
      label: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
      payout: 0,
      recovery: 0,
    });
  }
  for (const r of rows) {
    const ym = r.exitDateIso.slice(0, 7);
    const bucket = months.find((m) => m.key === ym);
    if (!bucket) continue;
    bucket.payout += payablePaise(r);
    bucket.recovery += recoveryPaise(r);
  }
  return months.map(({ key, label, payout, recovery }) => ({
    id: key,
    month: label,
    payout,
    recovery,
  }));
}

// Prototype chip colours per settlement status.
const STATUS_STYLES: Record<string, string> = {
  "Under Review": "chip blue",
  Approved: "chip amber",
  Draft: "chip grey",
  Completed: "chip green",
  Overdue: "chip red",
};

const CHART_H = 220;

function formatY(v: number) {
  if (v === 0) return "0";
  return (v / 1000).toFixed(0) + "k";
}

function BarChart({ data }: { data: { id: string; month: string; payout: number; recovery: number }[] }) {
  const maxVal = Math.max(1, ...data.flatMap((d) => [d.payout, d.recovery]));
  const yTickFractions = [0, 0.25, 0.5, 0.75, 1] as const;
  const barW = 52;
  const groupGap = 90;
  const startX = 70;
  const chartW = startX + data.length * (barW * 2 + groupGap) + 30;

  return (
    <svg viewBox={`0 0 ${chartW} ${CHART_H + 60}`} style={{ width: "100%", height: "auto" }}>
      <defs>
        <linearGradient id="fnf-pay" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--ac-light,#a78bfa)" /><stop offset="1" stopColor="var(--ac,#7c3aed)" /></linearGradient>
        <linearGradient id="fnf-rec" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#fcd34d" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
      </defs>
      {yTickFractions.map((f, i) => {
        const tick = Math.round(maxVal * f);
        const y = CHART_H - (tick / maxVal) * CHART_H + 10;
        return (
          <g key={`y-grid-${i}`}>
            <line x1={startX - 10} y1={y} x2={chartW - 10} y2={y} stroke="#F1EEF8" strokeWidth="1" />
            <text x={startX - 14} y={y + 4} textAnchor="end" fontSize="11" fill="#98a2b3">
              {formatY(tick)}
            </text>
          </g>
        );
      })}

      {data.map((d, i) => {
        const groupX = startX + i * (barW * 2 + groupGap);
        const payH = (d.payout / maxVal) * CHART_H;
        const recH = (d.recovery / maxVal) * CHART_H;
        const baseY = CHART_H + 10;

        return (
          <g key={d.id}>
            <rect x={groupX} y={baseY - payH} width={barW} height={payH} fill="url(#fnf-pay)" rx="8" />
            <rect x={groupX + barW + 6} y={baseY - recH} width={barW} height={recH} fill="url(#fnf-rec)" rx="8" />
            <text x={groupX + barW + 3} y={baseY + 18} textAnchor="middle" fontSize="12" fontWeight="600" fill="#788195">
              {d.month}
            </text>
          </g>
        );
      })}

      <line x1={startX - 10} y1={CHART_H + 10} x2={chartW - 10} y2={CHART_H + 10} stroke="#E2E3ED" strokeWidth="1.5" />

      <g transform={`translate(${chartW / 2 - 90}, ${CHART_H + 36})`}>
        <rect x="0" y="0" width="12" height="12" fill="var(--ac,#7c3aed)" rx="3" />
        <text x="16" y="10" fontSize="11" fill="#525a70">
          Company Payout
        </text>
        <rect x="110" y="0" width="12" height="12" fill="#F59E0B" rx="3" />
        <text x="126" y="10" fontSize="11" fill="#525a70">
          Employee Recovery
        </text>
      </g>
    </svg>
  );
}

function Avatar({ row }: { row: FnfSettlementListRow }) {
  if (row.avatarPhoto) {
    return (
      <img
        src={row.avatarPhoto}
        alt={row.name}
        style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover", flex: "none" }}
        onError={(e) => {
          (e.currentTarget as HTMLImageElement).style.display = "none";
        }}
      />
    );
  }
  return <HvAvatar name={row.name} initials={row.initials} />;
}

export default function ExitManagementFullFinalSettlementPage() {
  const [settlements, setSettlements] = useState<FnfSettlementListRow[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [processOpen, setProcessOpen] = useState(false);
  const [viewRow, setViewRow] = useState<FnfSettlementListRow | null>(null);

  const fetchSettlements = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/fnf-settlements", { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Failed to load (${res.status})`);
      }
      const j = (await res.json()) as { settlements: FnfSettlementListRow[] };
      setSettlements(j.settlements ?? []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load settlements");
      setSettlements([]);
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void fetchSettlements();
  }, [fetchSettlements]);

  const ym = currentMonthPrefixUtc();
  const thisMonthRows = useMemo(
    () => settlements.filter((r) => r.exitDateIso.startsWith(ym)),
    [settlements, ym],
  );

  const totalPayableThisMonth = useMemo(
    () => thisMonthRows.reduce((s, r) => s + payablePaise(r), 0),
    [thisMonthRows],
  );
  const totalRecoveryThisMonth = useMemo(
    () => thisMonthRows.reduce((s, r) => s + recoveryPaise(r), 0),
    [thisMonthRows],
  );

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let completed = 0;
    let overdue = 0;
    for (const r of settlements) {
      if (r.status === "DRAFT" || r.status === "UNDER_REVIEW") pending += 1;
      else if (r.status === "APPROVED") approved += 1;
      else if (r.status === "COMPLETED") completed += 1;
      else if (r.status === "OVERDUE") overdue += 1;
    }
    return [
      { label: "Pending F&F Cases", value: pending, icon: "file", tone: "ic-amber" },
      { label: "Approved Settlements", value: approved, icon: "check", tone: "" },
      { label: "Settlements Completed", value: completed, icon: "wallet", tone: "ic-green" },
      { label: "Overdue Settlements", value: overdue, icon: "alert", tone: "ic-red" },
    ];
  }, [settlements]);

  const chartData = useMemo(() => buildChartSeries(settlements), [settlements]);

  const pager = usePagination(settlements, 10);

  function openCreate() {
    setProcessOpen(true);
  }

  return (
    <div className="hv" data-page="exit">
      <ProcessSettlementModal
        open={processOpen}
        editId={null}
        onClose={() => setProcessOpen(false)}
        onSaved={() => fetchSettlements()}
      />
      <ViewSettlementModal row={viewRow} onClose={() => setViewRow(null)} />

      <div className="ph">
        <div>
          <h1>Full &amp; Final Settlement</h1>
          <p>Manage and process employee exit settlements</p>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => openCreate()}>
            <HvIcon name="plus" />
            Process Settlement
          </button>
        </div>
      </div>

      <div className="info">
        <HvIcon name="file" />
        <div>
          <b style={{ display: "block" }}>Full &amp; Final Settlement Workflow</b>
          Click &ldquo;View&rdquo; on any settlement to see details. For &ldquo;Under Review&rdquo; settlements, use &ldquo;Finance&rdquo; to approve
          finance verification. For &ldquo;Approved&rdquo; settlements, use &ldquo;Approve&rdquo; to mark payment complete.
        </div>
      </div>

      {loadError ? <div className="info amber"><HvIcon name="alert" />{loadError}</div> : null}

      <div className="kpis">
        {stats.map((s) => (
          <div key={s.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${s.tone}`}><HvIcon name={s.icon} /></span>{s.label}</div>
            <div className="k-val"><CountUp value={s.value} /></div>
          </div>
        ))}
      </div>

      <div className="grid g12">
        <section className={`card s5 ${x.stretch}`}>
          <div className="ch"><h3>Total Payable vs Recovered (This Month)</h3><div className="r"><HvIcon name="trend" /></div></div>
          <div className="mini" style={{ flex: 1, gridTemplateColumns: "1fr", alignContent: "stretch" }}>
            <div style={{ background: "var(--green-bg)", borderColor: "#a7f3d0", display: "flex", flexDirection: "column", justifyContent: "center", padding: "14px 18px" }}>
              <small style={{ color: "var(--green)" }}>Total Payable</small>
              <b style={{ fontSize: 26, color: "#047857" }}>{formatInrFromPaise(totalPayableThisMonth)}</b>
            </div>
            <div style={{ background: "var(--amber-bg)", borderColor: "#fde68a", display: "flex", flexDirection: "column", justifyContent: "center", padding: "14px 18px" }}>
              <small style={{ color: "var(--amber)" }}>Total Recovered</small>
              <b style={{ fontSize: 26, color: "#9a3412" }}>{formatInrFromPaise(totalRecoveryThisMonth)}</b>
            </div>
          </div>
        </section>

        <section className={`card s7 ${x.stretch}`}>
          <div className="ch"><h3>Company Payout vs Employee Recoveries</h3></div>
          <div className={x.fill}>
            <BarChart data={chartData} />
          </div>
        </section>
      </div>

      <section className="card flush">
        <div className="ch">
          <h3>Recent Settlements</h3>
          <div className="r">
            <span className="chip">
              {settlements.length} {settlements.length === 1 ? "settlement" : "settlements"}
            </span>
          </div>
        </div>
        <div className="tw">
          <table style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Exit Date</th>
                <th>Department</th>
                <th>Net Amount</th>
                <th>Status</th>
                <th style={{ textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loadingList ? (
                <tr>
                  <td colSpan={6}><div className="empty"><HvIcon name="clock" />Loading settlements…</div></td>
                </tr>
              ) : settlements.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty"><HvIcon name="wallet" />No settlements yet. Click &ldquo;Process Settlement&rdquo; to create one.</div>
                  </td>
                </tr>
              ) : (
                pager.pageItems.map((s) => (
                  <tr key={s.id}>
                    <td>
                      <div className="who">
                        <Avatar row={s} />
                        <div>
                          <b>{s.name}</b>
                          <small>{s.empId}</small>
                        </div>
                      </div>
                    </td>
                    <td>{s.exitDateDisplay}</td>
                    <td>{s.department}</td>
                    <td><b>{s.netAmountDisplay}</b></td>
                    <td>
                      <span className={STATUS_STYLES[s.statusLabel] ?? "chip grey"}>{s.statusLabel}</span>
                    </td>
                    <td>
                      <FnfSettlementRowActions
                        row={s}
                        onView={setViewRow}
                        onUpdated={() => fetchSettlements()}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {settlements.length > 0 ? (
          <HvPager
            page={pager.page}
            pageCount={pager.pageCount}
            total={pager.total}
            rangeStart={pager.rangeStart}
            rangeEnd={pager.rangeEnd}
            onPageChange={pager.setPage}
            itemLabel="settlement"
          />
        ) : null}
      </section>
    </div>
  );
}

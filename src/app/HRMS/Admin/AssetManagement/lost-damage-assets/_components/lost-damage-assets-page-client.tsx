"use client";

// Lost / Damage Assets. Same design language as the approved prototype (new screens/assets.html):
// page header, KPI strip, pill tabs, table card. Data, API calls and modals are unchanged.
import { useCallback, useEffect, useState } from "react";

import type { LostDamageCaseStatus, LostDamageIncidentType, LostDamagePriority } from "@/generated/prisma/enums";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { IncidentDetailModal } from "./incident-detail-modal";
import { LostDamagePolicyTab } from "./lost-damage-policy-tab";
import { ReportIncidentModal } from "./report-incident-modal";

type Tab = "incidents" | "policy";

type Stats = {
  activeIncidents: number;
  pendingApproval: number;
  totalCostMtdFormatted: string;
  resolvedThisMonth: number;
};

type ListRow = {
  id: string;
  incidentNumber: string;
  assetTag: string;
  assetName: string;
  incidentType: LostDamageIncidentType;
  employeeName: string;
  incidentDate: string;
  reportedAt: string;
  estimatedCost: string | null;
  estimatedCostFormatted: string | null;
  priority: LostDamagePriority;
  status: LostDamageCaseStatus;
};

function formatDdMmYyyy(iso: string): string {
  const part = iso.slice(0, 10);
  const [y, m, d] = part.split("-");
  if (!y || !m || !d) return iso;
  return `${d}-${m}-${y}`;
}

function typeChip(t: LostDamageIncidentType) {
  return t === "LOST" ? "chip blue" : "chip amber";
}

function typeLabel(t: LostDamageIncidentType) {
  return t === "LOST" ? "Lost" : "Damaged";
}

function priorityChip(p: LostDamagePriority) {
  if (p === "HIGH") return "chip red dot";
  if (p === "MEDIUM") return "chip amber dot";
  return "chip blue dot";
}

function priorityLabel(p: LostDamagePriority) {
  return p.charAt(0) + p.slice(1).toLowerCase();
}

function statusChip(s: LostDamageCaseStatus) {
  if (s === "UNDER_REVIEW") return "chip amber dot";
  if (s === "APPROVED") return "chip green dot";
  if (s === "RESOLVED") return "chip dot";
  return "chip red dot";
}

function statusLabel(s: LostDamageCaseStatus) {
  switch (s) {
    case "UNDER_REVIEW":
      return "Under Review";
    case "APPROVED":
      return "Approved";
    case "RESOLVED":
      return "Resolved";
    case "REJECTED":
      return "Rejected";
    default:
      return s;
  }
}

export function LostDamageAssetsPageClient() {
  const [tab, setTab] = useState<Tab>("incidents");
  const [stats, setStats] = useState<Stats | null>(null);
  const [items, setItems] = useState<ListRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [reportOpen, setReportOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/lost-damage-incidents", { cache: "no-store", credentials: "include" });
      if (!res.ok) {
        setStats(null);
        setItems([]);
        return;
      }
      const body = (await res.json()) as { stats: Stats; items: ListRow[] };
      setStats(body.stats);
      setItems(body.items);
    } catch {
      setStats(null);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const tabStyle = { background: "#fff", boxShadow: "0 2px 6px #33265b14" };

  return (
    <div className="hv" data-page="assets">
      <div className="col">
        <div className="ph">
          <div>
            <h1>Lost / Damage Assets</h1>
            <p>Track incident reports, insurance claims, and write-offs.</p>
          </div>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => setReportOpen(true)}>+ Report Incident</button>
          </div>
        </div>

        <div className="kpis">
          <div className="card kpi lift">
            <div className="k-top"><span className="k-ico ic-red"><HvIcon name="alert" /></span>Active Incidents</div>
            <div className="k-val">{loading ? "—" : <CountUp value={stats?.activeIncidents ?? 0} />}</div>
          </div>
          <div className="card kpi lift">
            <div className="k-top"><span className="k-ico ic-amber"><HvIcon name="clock" /></span>Pending Approval</div>
            <div className="k-val">{loading ? "—" : <CountUp value={stats?.pendingApproval ?? 0} />}</div>
          </div>
          <div className="card kpi lift">
            <div className="k-top"><span className="k-ico ic-blue"><HvIcon name="cal" /></span>Total Cost (MTD)</div>
            <div className="k-val">{loading ? "—" : stats?.totalCostMtdFormatted ?? "₹0"}</div>
          </div>
          <div className="card kpi lift">
            <div className="k-top">
              <span className="k-ico ic-green"><HvIcon name="check" /></span>Resolved This Month
              <button type="button" className="ibtn" style={{ marginLeft: "auto" }} onClick={() => void load()} aria-label="Refresh"><HvIcon name="refresh" /></button>
            </div>
            <div className="k-val">{loading ? "—" : <CountUp value={stats?.resolvedThisMonth ?? 0} />}</div>
          </div>
        </div>

        <div className="tabs" role="tablist" aria-label="Lost / damage views">
          <button type="button" role="tab" aria-selected={tab === "incidents"} className={tab === "incidents" ? "on" : ""} style={tab === "incidents" ? tabStyle : undefined} onClick={() => setTab("incidents")}>
            <HvIcon name="alert" size={14} />Incident Reports
          </button>
          <button type="button" role="tab" aria-selected={tab === "policy"} className={tab === "policy" ? "on" : ""} style={tab === "policy" ? tabStyle : undefined} onClick={() => setTab("policy")}>
            <HvIcon name="shield" size={14} />Policy Guidelines
          </button>
        </div>

        {tab === "policy" ? <LostDamagePolicyTab /> : null}

        {tab === "incidents" ? (
          <section className="card flush">
            <div className="ch">
              <h3>Lost &amp; Damaged Assets</h3>
              <p>Track and manage incident reports and claims.</p>
            </div>
            <div className="tw" style={{ marginTop: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th>Incident ID</th>
                    <th>Asset</th>
                    <th>Type</th>
                    <th>Reported By</th>
                    <th>Reported Date</th>
                    <th>Est. Cost</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={9}><div className="empty"><HvIcon name="clock" />Loading…</div></td></tr>
                  ) : items.length === 0 ? (
                    <tr><td colSpan={9}><div className="empty"><HvIcon name="alert" />No incidents yet. Use &quot;+ Report Incident&quot; to add one.</div></td></tr>
                  ) : (
                    items.map((r) => (
                      <tr key={r.id}>
                        <td><b>{r.incidentNumber}</b></td>
                        <td style={{ maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis" }}>{r.assetName}</td>
                        <td><span className={typeChip(r.incidentType)}>{typeLabel(r.incidentType)}</span></td>
                        <td>{r.employeeName}</td>
                        <td>{formatDdMmYyyy(r.incidentDate)}</td>
                        <td><b>{r.estimatedCostFormatted ?? "—"}</b></td>
                        <td><span className={priorityChip(r.priority)}>{priorityLabel(r.priority)}</span></td>
                        <td><span className={statusChip(r.status)}>{statusLabel(r.status)}</span></td>
                        <td>
                          <button type="button" className="btn sm" onClick={() => setDetailId(r.id)}>
                            <HvIcon name="eye" />View Detail
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>

      <ReportIncidentModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        onCreated={() => void load()}
      />

      <IncidentDetailModal
        incidentId={detailId}
        open={detailId != null}
        onClose={() => setDetailId(null)}
        onUpdated={() => void load()}
      />
    </div>
  );
}

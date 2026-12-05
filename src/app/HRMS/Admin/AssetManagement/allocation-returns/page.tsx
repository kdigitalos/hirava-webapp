"use client";

// Allocation & Returns. Markup and classes follow the approved prototype (new screens/assets.html, "alloc" panel);
// data, API calls, selection and the allocate / request-return / review / receipt flows are unchanged.
import { useCallback, useEffect, useState } from "react";

import type { AllocationTimelineEvent, AllocationTimelineItemDto } from "@/contracts/api/asset-assignments/timeline";
import type { AssetReturnRequestRowDto } from "@/contracts/api/asset-return-requests";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { AllocateAssetModal } from "./_components/allocate-asset-modal";
import { RequestReturnModal } from "./_components/request-return-modal";

type Tab = "active" | "returns" | "timeline";

type ActiveAssignmentRow = {
  id: string;
  assignedAt: string;
  asset: { assetTag: string; name: string; model: string | null };
  employee: { firstName: string; lastName: string; department: { name: string } | null };
};

function TimelineIcon({ event }: { event: AllocationTimelineEvent }) {
  if (event === "Asset Allocated") return <span className="sq ic-green"><HvIcon name="userplus" /></span>;
  if (event === "Return Approved") return <span className="sq"><HvIcon name="check" /></span>;
  if (event === "Return Requested") return <span className="sq ic-blue"><HvIcon name="clock" /></span>;
  if (event === "Asset Returned") return <span className="sq ic-amber"><HvIcon name="refresh" /></span>;
  if (event === "Return Rejected") return <span className="sq ic-red"><HvIcon name="x" /></span>;
  return <span className="sq" style={{ background: "#f2f4f7", color: "#64748b" }}><HvIcon name="alert" /></span>;
}

function returnStatusChip(status: AssetReturnRequestRowDto["status"]): string {
  if (status === "Approved") return "chip green dot";
  if (status === "Rejected") return "chip red dot";
  return "chip amber dot";
}

export default function AllocationReturnsPage() {
  const [tab, setTab] = useState<Tab>("active");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [allocateOpen, setAllocateOpen] = useState(false);
  const [activeAllocations, setActiveAllocations] = useState<ActiveAssignmentRow[]>([]);
  const [allocLoading, setAllocLoading] = useState(true);
  const [returnRequests, setReturnRequests] = useState<AssetReturnRequestRowDto[]>([]);
  const [returnLoading, setReturnLoading] = useState(true);
  const [returnModal, setReturnModal] = useState<{
    assignmentId: string;
    assetTag: string;
    assetName: string;
    employeeName: string;
  } | null>(null);
  const [timeline, setTimeline] = useState<AllocationTimelineItemDto[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  async function reviewReturn(id: string, status: "APPROVED" | "REJECTED") {
    setActionBusy(id); setActionError(null);
    try {
      const res = await fetch("/api/asset-return-requests", {method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({id,status})});
      if(!res.ok) throw new Error((await res.json()).error || "Review failed");
      await Promise.all([loadReturns(),loadTimeline()]);
    } catch(e) {setActionError(e instanceof Error ? e.message : "Review failed");}
    finally {setActionBusy(null);}
  }
  async function confirmReceipt(id: string) {
    if(!window.confirm("Confirm HR has physically received this asset?")) return;
    setActionBusy(id); setActionError(null);
    try {
      const res=await fetch(`/api/asset-assignments/${encodeURIComponent(id)}`,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({returnedAt:new Date().toISOString()})});
      if(!res.ok) throw new Error((await res.json()).error || "Receipt failed");
      await Promise.all([loadActive(),loadTimeline()]);
    } catch(e) {setActionError(e instanceof Error ? e.message : "Receipt failed");}
    finally {setActionBusy(null);}
  }


  const loadActive = useCallback(async () => {
    setAllocLoading(true);
    try {
      const res = await fetch("/api/asset-assignments?activeOnly=1", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setActionError("Could not load active allocations. Please retry.");
        return;
      }
      setActiveAllocations((await res.json()) as ActiveAssignmentRow[]);
    } catch {
      setActiveAllocations([]);
    } finally {
      setAllocLoading(false);
    }
  }, []);

  const loadReturns = useCallback(async () => {
    setReturnLoading(true);
    try {
      const res = await fetch("/api/asset-return-requests", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setActionError("Could not load return requests. Please retry.");
        return;
      }
      setReturnRequests((await res.json()) as AssetReturnRequestRowDto[]);
    } catch {
      setReturnRequests([]);
    } finally {
      setReturnLoading(false);
    }
  }, []);

  const loadTimeline = useCallback(async () => {
    setTimelineLoading(true);
    try {
      const res = await fetch("/api/asset-assignments/timeline", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setTimeline([]);
        return;
      }
      setTimeline((await res.json()) as AllocationTimelineItemDto[]);
    } catch {
      setTimeline([]);
    } finally {
      setTimelineLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadActive();
    void loadReturns();
  }, [loadActive, loadReturns]);

  useEffect(() => {
    if (tab === "timeline") void loadTimeline();
  }, [tab, loadTimeline]);

  const rowIdsForTab = (): string[] => {
    if (tab === "active") {
      return activeAllocations.map((r) => r.id);
    }
    if (tab === "returns") {
      return returnRequests.map((r) => r.id);
    }
    return [];
  };
  const rowIds = rowIdsForTab();
  const allChecked = rowIds.length > 0 && rowIds.every((id) => selected.has(id));

  function toggleAll() {
    const ids = rowIdsForTab();
    if (allChecked) {
      setSelected((p) => {
        const n = new Set(p);
        ids.forEach((id) => n.delete(id));
        return n;
      });
    } else {
      setSelected((p) => {
        const n = new Set(p);
        ids.forEach((id) => n.add(id));
        return n;
      });
    }
  }
  function toggleOne(id: string) {
    setSelected((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  const thisMonthCount = activeAllocations.filter((r) => {
    const d = new Date(r.assignedAt);
    const n = new Date();
    return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth();
  }).length;

  const pendingReturnsCount = returnRequests.filter((r) => r.status === "Pending Approval").length;

  const TAB_ITEMS: { key: Tab; label: string; icon: string }[] = [
    { key: "active", label: "Active Allocations", icon: "check" },
    { key: "returns", label: "Return Requests", icon: "refresh" },
    { key: "timeline", label: "Activity Timeline", icon: "clock" },
  ];

  const STATS: { label: string; value: number | null; icon: string; tone: string }[] = [
    { label: "Active Allocations", value: allocLoading ? null : activeAllocations.length, icon: "package", tone: "" },
    { label: "Pending Returns", value: returnLoading ? null : pendingReturnsCount, icon: "refresh", tone: "ic-amber" },
    { label: "This Month", value: allocLoading ? null : thisMonthCount, icon: "cal", tone: "ic-blue" },
    { label: "Avg. Duration", value: null, icon: "clock", tone: "ic-teal" },
  ];

  const busyStyle = actionBusy !== null ? { opacity: 0.5 } : undefined;

  return (
    <div className="hv" data-page="assets">
      <div className="col">
        <AllocateAssetModal
          open={allocateOpen}
          onClose={() => setAllocateOpen(false)}
          onAllocated={() => {
            void loadActive();
            void loadReturns();
            void loadTimeline();
          }}
        />
        {returnModal ? (
          <RequestReturnModal
            open
            assignmentId={returnModal.assignmentId}
            assetTag={returnModal.assetTag}
            assetName={returnModal.assetName}
            employeeName={returnModal.employeeName}
            onClose={() => setReturnModal(null)}
            onSubmitted={async () => {
              setSelected(new Set());
              await loadReturns();
              await loadActive();
              void loadTimeline();
              setTab("returns");
            }}
          />
        ) : null}

        <div className="ph">
          <div><h1>Allocation &amp; Returns</h1></div>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => setAllocateOpen(true)}>+ Allocate Asset</button>
          </div>
        </div>

        {actionError && <div role="alert" className="info red"><HvIcon name="alert" />{actionError}</div>}

        <div className="kpis">
          {STATS.map((s) => (
            <div key={s.label} className="card kpi lift">
              <div className="k-top"><span className={`k-ico ${s.tone}`.trim()}><HvIcon name={s.icon} /></span>{s.label}</div>
              <div className="k-val">{s.value == null ? "—" : <CountUp value={s.value} />}</div>
            </div>
          ))}
        </div>

        <section className="card flush">
          <div className="toolbar">
            <div role="tablist" aria-label="Allocation views" className="tabs">
              {TAB_ITEMS.map(({ key, label, icon }) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? "on" : ""}
                  style={tab === key ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined}
                  onClick={() => { setTab(key); setSelected(new Set()); }}
                >
                  <HvIcon name={icon} size={14} />{label}
                </button>
              ))}
            </div>
          </div>

          {tab === "active" && (
            <>
              <div className="tw">
                <table style={{ minWidth: 860 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}><input type="checkbox" className="chk" checked={allChecked} onChange={toggleAll} aria-label="Select all" /></th>
                      {["Asset ID", "Asset Name", "Employee", "Department", "Allocated Date", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {allocLoading ? (
                      <tr><td colSpan={8}><div className="empty"><HvIcon name="clock" />Loading allocations…</div></td></tr>
                    ) : activeAllocations.length === 0 ? (
                      <tr><td colSpan={8}><div className="empty"><HvIcon name="package" /><span>No active allocations. Use <strong>+ Allocate Asset</strong> to assign an asset to an employee.</span></div></td></tr>
                    ) : (
                      activeAllocations.map((row) => {
                        const displayName = row.asset.model ? `${row.asset.name} (${row.asset.model})` : row.asset.name;
                        const dateStr = row.assignedAt?.slice(0, 10) ?? "—";
                        return (
                          <tr key={row.id} style={selected.has(row.id) ? { background: "color-mix(in srgb,var(--ac-soft,#f4efff) 60%,transparent)" } : undefined}>
                            <td><input type="checkbox" className="chk" checked={selected.has(row.id)} onChange={() => toggleOne(row.id)} aria-label={`Select ${row.asset.assetTag}`} /></td>
                            <td><b style={{ color: "var(--purple)" }}>{row.asset.assetTag}</b></td>
                            <td>{displayName}</td>
                            <td>{[row.employee.firstName, row.employee.lastName].filter(Boolean).join(" ")}</td>
                            <td>{row.employee.department?.name ?? "—"}</td>
                            <td>{dateStr}</td>
                            <td><span className="chip green dot">Active</span></td>
                            <td>
                              <div className="act">
                                <button
                                  type="button"
                                  className="btn sm"
                                  onClick={() =>
                                    setReturnModal({
                                      assignmentId: row.id,
                                      assetTag: row.asset.assetTag,
                                      assetName: row.asset.name,
                                      employeeName: [row.employee.firstName, row.employee.lastName].filter(Boolean).join(" ").trim(),
                                    })
                                  }
                                >
                                  <HvIcon name="refresh" />Request Return
                                </button>
                                <button type="button" className="btn sm" disabled={actionBusy !== null} style={busyStyle} onClick={() => void confirmReceipt(row.id)}>Confirm receipt</button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
              <div className="pager">
                <span>
                  Showing {activeAllocations.length} active allocations
                  {selected.size > 0 && <b style={{ color: "var(--purple)" }}> · {selected.size} selected</b>}
                </span>
              </div>
            </>
          )}

          {tab === "returns" && (
            <>
              <div className="tw">
                <table style={{ minWidth: 960 }}>
                  <thead>
                    <tr>
                      <th style={{ width: 40 }}><input type="checkbox" className="chk" checked={allChecked} onChange={toggleAll} aria-label="Select all" /></th>
                      {["Asset ID", "Asset Name", "Employee", "Request Date", "Expected Return", "Reason", "Status", "Actions"].map((h) => <th key={h}>{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {returnLoading ? (
                      <tr><td colSpan={9}><div className="empty"><HvIcon name="clock" />Loading return requests…</div></td></tr>
                    ) : returnRequests.length === 0 ? (
                      <tr><td colSpan={9}><div className="empty"><HvIcon name="refresh" /><span>No return requests yet. Use <strong>Request Return</strong> on an active allocation to add one.</span></div></td></tr>
                    ) : (
                      returnRequests.map((row) => (
                        <tr key={row.id} style={selected.has(row.id) ? { background: "color-mix(in srgb,var(--ac-soft,#f4efff) 60%,transparent)" } : undefined}>
                          <td><input type="checkbox" className="chk" checked={selected.has(row.id)} onChange={() => toggleOne(row.id)} aria-label={`Select ${row.assetId}`} /></td>
                          <td><b style={{ color: "var(--purple)" }}>{row.assetId}</b></td>
                          <td>{row.assetName}</td>
                          <td>{row.employee}</td>
                          <td>{row.requestDate}</td>
                          <td>{row.expectedReturn}</td>
                          <td style={{ whiteSpace: "normal" }}>{row.reason}</td>
                          <td><span className={returnStatusChip(row.status)}>{row.status}</span></td>
                          <td>
                            {row.status === "Pending Approval" ? (
                              <div className="act">
                                <button type="button" className="btn sm ok" disabled={actionBusy !== null} style={busyStyle} onClick={() => void reviewReturn(row.id, "APPROVED")}>Approve</button>
                                <button type="button" className="btn sm no" disabled={actionBusy !== null} style={busyStyle} onClick={() => void reviewReturn(row.id, "REJECTED")}>Reject</button>
                              </div>
                            ) : <span style={{ fontSize: 12, color: "var(--muted)" }}>Reviewed</span>}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              <div className="pager">
                <span>
                  Showing {returnRequests.length} return requests
                  {selected.size > 0 && <b style={{ color: "var(--purple)" }}> · {selected.size} selected</b>}
                </span>
              </div>
            </>
          )}

          {tab === "timeline" && (
            <div style={{ padding: "4px 20px 18px" }}>
              <div className="ch"><h3>Activity Timeline</h3><p>Complete history of allocation and return activities</p></div>
              {timelineLoading ? (
                <div className="empty"><HvIcon name="clock" />Loading activity…</div>
              ) : timeline.length === 0 ? (
                <div className="empty"><HvIcon name="clock" />No activity yet. After you allocate an asset, switch to this tab — the newest events appear at the top.</div>
              ) : (
                <div className="list">
                  {timeline.map((item) => (
                    <div key={item.id} className="li">
                      <TimelineIcon event={item.event} />
                      <div className="t"><b>{item.event}</b><small>{item.detail}</small></div>
                      <span className="m">{item.date}<br />{item.time}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

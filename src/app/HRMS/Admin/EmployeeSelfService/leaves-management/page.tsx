"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { HvDialog, HvTabs, kit } from "@/features/hr-operations/hv-kit";
import { toast } from "@/lib/toast";

import { AttendanceLogsTab } from "./_components/attendance-logs-tab";
import { LeaveMonthCalendar } from "./_components/leave-month-calendar";
import s from "./leaves.module.css";
import {
  type LeaveHistoryRow,
  type LeaveHistoryStatus,
} from "./leave-history-data";
import {
  dayCount,
  formatAppliedOn,
  formatLeavePeriod,
  leaveKindFromName,
  type LeaveBalanceApi,
  type LeaveRequestApi,
  type LeaveRequestsResponse,
  type LeaveTypeApi,
} from "./_lib/leave-api";

type TabId = "leave" | "attendance";

/** Prototype icon + tone per leave kind (HvIcon has no heart / smile / home glyphs). */
const leaveKindIcon: Record<ReturnType<typeof leaveKindFromName>, { icon: string; tone: string; bar: string }> = {
  annual: { icon: "cal", tone: "ic-blue", bar: s.barAnnual },
  sick: { icon: "alert", tone: "ic-red", bar: s.barSick },
  personal: { icon: "star", tone: "", bar: "" },
  public: { icon: "building", tone: "ic-green", bar: s.barPublic },
};

const leaveHistoryStatusChip: Record<LeaveHistoryStatus, string> = {
  Rejected: "chip red dot",
  Cancelled: "chip grey dot",
  Pending: "chip amber dot",
  Approved: "chip green dot",
};

function LeaveTypeLabel({ kind, label }: { kind: LeaveHistoryRow["leaveKind"]; label: string }) {
  return (
    <span className={s.type}>
      <span className={`${s.dot} ${s[kind]}`} aria-hidden />
      {label}
    </span>
  );
}

function LeaveViewDetailDialog({
  row,
  onClose,
}: {
  row: LeaveHistoryRow;
  onClose: () => void;
}) {
  return (
    <HvDialog
      page="self-service"
      icon="file"
      title="Leave request details"
      titleId="leave-view-detail-title"
      sub={<>Request <b>#{row.id}</b> · View only</>}
      onClose={onClose}
      onSubmit={(e) => {
        e.preventDefault();
        onClose();
      }}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Close</button>
          <button type="submit" className="btn primary">Done</button>
        </>
      }
    >
      <div className="form">
        <div className="f">
          <label htmlFor="leave-view-applied">Applied on</label>
          <input id="leave-view-applied" readOnly tabIndex={-1} value={row.appliedOn} className={`input ${s.ro} ${kit.num}`} aria-label="Applied on" />
        </div>
        <div className="f">
          <label htmlFor="leave-view-period">Leave period</label>
          <input id="leave-view-period" readOnly tabIndex={-1} value={row.leavePeriod} className={`input ${s.ro} ${kit.num}`} aria-label="Leave period" />
        </div>
        <div className="f">
          <label>Leave type</label>
          <div className={`input ${s.roField}`} role="textbox" aria-readonly aria-label="Leave type">
            <LeaveTypeLabel kind={row.leaveKind} label={row.leaveLabel} />
          </div>
        </div>
        <div className="f">
          <label htmlFor="leave-view-duration">Duration</label>
          <input id="leave-view-duration" readOnly tabIndex={-1} value={row.duration} className={`input ${s.ro}`} aria-label="Duration" />
        </div>
        <div className="f full">
          <label htmlFor="leave-view-reason">Reason</label>
          <textarea id="leave-view-reason" readOnly tabIndex={-1} value={row.reason} rows={4} className={s.ro} style={{ resize: "none" }} aria-label="Reason" />
        </div>
        <div className="f full">
          <label>Status</label>
          <div className={`input ${s.roField}`}>
            <span className={leaveHistoryStatusChip[row.status]}>{row.status}</span>
          </div>
        </div>
      </div>
    </HvDialog>
  );
}

export default function EmployeeSelfServiceLeavesManagementPage() {
  const [tab, setTab] = useState<TabId>("leave");
  const [leaveHistoryRows, setLeaveHistoryRows] = useState<LeaveHistoryRow[]>([]);
  const [rawRequests, setRawRequests] = useState<LeaveRequestApi[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceApi[]>([]);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewDetailLeaveId, setViewDetailLeaveId] = useState<string | null>(null);
  const [editLeaveId, setEditLeaveId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    leaveTypeId: string;
    startDate: string;
    endDate: string;
    reason: string;
  } | null>(null);
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [calYear, setCalYear] = useState(() => new Date().getFullYear());
  const [calMonth, setCalMonth] = useState(() => new Date().getMonth());

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [formLeaveTypeId, setFormLeaveTypeId] = useState("");
  const [formFromDate, setFormFromDate] = useState(today);
  const [formToDate, setFormToDate] = useState(today);
  const [formHalfDay, setFormHalfDay] = useState(false);
  const [formReason, setFormReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [balRes, typeRes, reqRes] = await Promise.all([
        fetch("/api/leave-balances?scope=self"),
        fetch("/api/leave-types"),
        fetch("/api/leave-requests?scope=self"),
      ]);
      if (!balRes.ok || !typeRes.ok || !reqRes.ok) throw new Error("Could not load leave data. Please retry.");
      if (balRes.ok) {
        const b = (await balRes.json()) as LeaveBalanceApi[];
        setBalances(Array.isArray(b) ? b : []);
      }
      if (typeRes.ok) {
        const t = (await typeRes.json()) as LeaveTypeApi[];
        setLeaveTypes(Array.isArray(t) ? t : []);
        if (Array.isArray(t) && t.length > 0) {
          setFormLeaveTypeId((current) => current || t[0]!.id);
        }
      }
      if (reqRes.ok) {
        const r = (await reqRes.json()) as LeaveRequestsResponse;
        setRawRequests(r.requests ?? []);
        const mapped: LeaveHistoryRow[] = (r.requests ?? []).map((row) => {
          const typeName = row.leaveType?.name ?? "Leave";
          const kind = leaveKindFromName(typeName);
          const days = dayCount(row.startDate, row.endDate);
          const status: LeaveHistoryStatus =
            row.status === "APPROVED" ? "Approved" : row.status === "REJECTED" ? "Rejected" : row.status === "CANCELLED" ? "Cancelled" : "Pending";
          return {
            id: row.id,
            appliedOn: formatAppliedOn(row.createdAt),
            leavePeriod: formatLeavePeriod(row.startDate, row.endDate),
            leaveKind: kind,
            leaveLabel: typeName,
            duration: `${days} Day${days === 1 ? "" : "s"}`,
            reason: row.reason ?? "",
            status,
          };
        });
        setLeaveHistoryRows(mapped);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load leave data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const balanceCards = useMemo(() => {
    return balances.filter(b => b.year === new Date().getFullYear()).map((b) => {
      const total = b.leaveType.daysPerYear ?? 0;
      const remaining = Number(b.balanceDays) || 0;
      const used = Math.max(0, total > 0 ? Math.round(total - remaining) : 0);
      return {
        key: b.id,
        label: b.leaveType.name,
        used,
        total: total || Math.round(remaining + used),
        kind: leaveKindFromName(b.leaveType.name),
      };
    });
  }, [balances]);

  const submitApplication = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!formLeaveTypeId) {
        toast.error("Select a leave type");
        return;
      }
      if (!formFromDate || !formToDate) {
        toast.error("Pick both From and To dates");
        return;
      }
      if (formToDate < formFromDate) {
        toast.error("To Date must be on or after From Date");
        return;
      }
      setSubmitting(true);
      try {
        const res = await fetch("/api/leave-requests", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            leaveTypeId: formLeaveTypeId,
            startDate: formFromDate,
            endDate: formToDate,
            reason: formReason.trim() || null,
          }),
        });
        if (!res.ok) {
          const t = await res.text();
          throw new Error(t || `Submit failed (${res.status})`);
        }
        toast.success("Leave application submitted");
        setFormReason("");
        setFormHalfDay(false);
        await reload();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not submit leave");
      } finally {
        setSubmitting(false);
      }
    },
    [formLeaveTypeId, formFromDate, formToDate, formReason, reload],
  );

  const formDurationLabel = useMemo(() => {
    if (!formFromDate || !formToDate || formToDate < formFromDate) return "—";
    const days = dayCount(formFromDate, formToDate);
    if (formHalfDay && days === 1) return "0.5 Day";
    return `${days} Day${days === 1 ? "" : "s"}`;
  }, [formFromDate, formToDate, formHalfDay]);

  const calendarMarkers = useMemo(
    () => rawRequests.filter(r => r.status === "APPROVED").flatMap(r => {
      const start = new Date(r.startDate), end = new Date(r.endDate);
      const first = new Date(Date.UTC(calYear, calMonth, 1));
      const last = new Date(Date.UTC(calYear, calMonth + 1, 0));
      const markers = [];
      for (let time = Math.max(start.getTime(), first.getTime()); time <= Math.min(end.getTime(), last.getTime()); time += 86400000) {
        markers.push({ day: new Date(time).getUTCDate(), kind: leaveKindFromName(r.leaveType?.name ?? "Leave") });
      }
      return markers;
    }),
    [calYear, calMonth, rawRequests],
  );

  const goPrevMonth = useCallback(() => {
    setCalMonth((m) => {
      if (m === 0) {
        setCalYear((y) => y - 1);
        return 11;
      }
      return m - 1;
    });
  }, []);

  const goNextMonth = useCallback(() => {
    setCalMonth((m) => {
      if (m === 11) {
        setCalYear((y) => y + 1);
        return 0;
      }
      return m + 1;
    });
  }, []);

  const deleteLeaveRequest = useCallback(
    async (id: string) => {
      if (!window.confirm("Withdraw this pending leave request? Its history will be retained.")) return;
      try {
        const res = await fetch(`/api/leave-requests/${encodeURIComponent(id)}`, { method: "DELETE" });
        if (!res.ok && res.status !== 204) {
          const t = await res.text();
          throw new Error(t || `Delete failed (${res.status})`);
        }
        setViewDetailLeaveId((openId) => (openId === id ? null : openId));
        setEditLeaveId((openId) => (openId === id ? null : openId));
        toast.success("Leave request withdrawn");
        await reload();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not withdraw request");
      }
    },
    [reload],
  );

  const openEdit = useCallback(
    (id: string) => {
      const raw = rawRequests.find((r) => r.id === id);
      if (!raw) return;
      setEditDraft({
        leaveTypeId: raw.leaveTypeId,
        startDate: raw.startDate.slice(0, 10),
        endDate: raw.endDate.slice(0, 10),
        reason: raw.reason ?? "",
      });
      setEditLeaveId(id);
    },
    [rawRequests],
  );

  const submitEdit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!editLeaveId || !editDraft) return;
      if (!editDraft.leaveTypeId) {
        toast.error("Select a leave type");
        return;
      }
      if (editDraft.endDate < editDraft.startDate) {
        toast.error("To Date must be on or after From Date");
        return;
      }
      setEditSubmitting(true);
      try {
        const res = await fetch(`/api/leave-requests/${encodeURIComponent(editLeaveId)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            startDate: editDraft.startDate,
            endDate: editDraft.endDate,
            reason: editDraft.reason.trim() || null,
          }),
        });
        if (!res.ok) {
          const t = await res.text();
          throw new Error(t || `Update failed (${res.status})`);
        }
        toast.success("Leave request updated");
        setEditLeaveId(null);
        setEditDraft(null);
        await reload();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not update request");
      } finally {
        setEditSubmitting(false);
      }
    },
    [editLeaveId, editDraft, reload],
  );

  const viewDetailRow = useMemo(
    () => (viewDetailLeaveId ? leaveHistoryRows.find((r) => r.id === viewDetailLeaveId) : undefined),
    [leaveHistoryRows, viewDetailLeaveId],
  );

  useEffect(() => {
    if (!viewDetailLeaveId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setViewDetailLeaveId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewDetailLeaveId]);

  useEffect(() => {
    if (!viewDetailLeaveId) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [viewDetailLeaveId]);

  useEffect(() => {
    if (!editLeaveId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setEditLeaveId(null);
        setEditDraft(null);
      }
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [editLeaveId]);

  const closeEdit = () => {
    if (editSubmitting) return;
    setEditLeaveId(null);
    setEditDraft(null);
  };

  return (
    <>
      <div className="ph">
        <div>
          <h1>Leave &amp; Attendance Management</h1>
          <p>Manage your leave applications and track attendance records</p>
        </div>
        <div className="actions">
          <HvTabs
            label="Leave and attendance sections"
            value={tab}
            onChange={setTab}
            items={[["leave", "Leave Management"], ["attendance", "Attendance Logs"]] as const}
          />
        </div>
      </div>

      {tab === "leave" ? (
        <>
          {loading && balanceCards.length === 0 ? (
            <div className="empty"><HvIcon name="clock" />Loading leave balances…</div>
          ) : balanceCards.length === 0 ? (
            <div className="empty"><HvIcon name="cal" />No leave balances configured yet. Ask HR to set up balances for this year.</div>
          ) : (
            <div className="kpis">
              {balanceCards.map((lb) => {
                const pct = lb.total > 0 ? Math.min(100, (lb.used / lb.total) * 100) : 0;
                const look = leaveKindIcon[lb.kind];
                return (
                  <div key={lb.key} className="card kpi lift">
                    <div className="k-top">
                      <span className={`k-ico ${look.tone}`.trim()}><HvIcon name={look.icon} /></span>
                      {lb.label}
                    </div>
                    <div className={`k-val ${kit.num}`}>{lb.used}/{lb.total}<span className={s.unit}>Days</span></div>
                    <div className={`track ${s.balanceTrack}`}><i className={look.bar} style={{ width: `${pct}%` }} /></div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="grid g12">
            <section id="apply-leave" className={`card s7 ${s.fill}`} style={{ scrollMarginTop: 112 }}>
              <div className="ch">
                <span className="sq"><HvIcon name="cal" /></span>
                <h3>Apply for Leave</h3>
              </div>

              <form className="form" onSubmit={submitApplication}>
                <div className="f">
                  <label htmlFor="apply-leave-type">Leave Type</label>
                  <select
                    id="apply-leave-type"
                    className="input"
                    value={formLeaveTypeId}
                    onChange={(e) => setFormLeaveTypeId(e.target.value)}
                    aria-label="Leave type"
                  >
                    {leaveTypes.length === 0 ? (
                      <option value="">No leave types configured</option>
                    ) : (
                      <>
                        <option value="" disabled>
                          Select leave type
                        </option>
                        {leaveTypes.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                </div>
                <div className="f">
                  <label htmlFor="apply-leave-duration">Duration</label>
                  <div className="in-ico">
                    <HvIcon name="cal" />
                    <input
                      id="apply-leave-duration"
                      type="text"
                      readOnly
                      value={formDurationLabel}
                      className={`input ${s.ro}`}
                      style={{ width: "100%" }}
                      aria-label="Duration range"
                    />
                  </div>
                </div>

                <div className="f">
                  <label htmlFor="apply-leave-from">From Date</label>
                  <input
                    id="apply-leave-from"
                    type="date"
                    value={formFromDate}
                    onChange={(e) => {
                      const v = e.target.value;
                      setFormFromDate(v);
                      if (formToDate && v > formToDate) setFormToDate(v);
                    }}
                    className="input"
                    aria-label="From date"
                  />
                </div>
                <div className="f">
                  <label htmlFor="apply-leave-to">To Date</label>
                  <input
                    id="apply-leave-to"
                    type="date"
                    value={formToDate}
                    min={formFromDate || undefined}
                    onChange={(e) => setFormToDate(e.target.value)}
                    className="input"
                    aria-label="To date"
                  />
                </div>

                <fieldset className="f full" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend style={{ fontSize: 12, fontWeight: 600, color: "#344054", marginBottom: 6 }}>Duration</legend>
                  <div className={s.radios}>
                    <label>
                      <input
                        type="radio"
                        name="day-duration"
                        checked={!formHalfDay}
                        onChange={() => setFormHalfDay(false)}
                      />
                      <span>Full Day</span>
                    </label>
                    <label>
                      <input
                        type="radio"
                        name="day-duration"
                        disabled
                        title="Half-day leave requires a configured duration policy"
                        checked={formHalfDay}
                        onChange={() => setFormHalfDay(true)}
                      />
                      <span>Half Day (not configured)</span>
                    </label>
                  </div>
                </fieldset>

                <div className="f full">
                  <label htmlFor="apply-leave-reason">Reason</label>
                  <textarea
                    id="apply-leave-reason"
                    rows={4}
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    placeholder="Please provide a reason for your leave request..."
                    aria-label="Reason for leave"
                  />
                </div>

                <div className={s.submitRow}>
                  <button
                    type="submit"
                    disabled={submitting || leaveTypes.length === 0}
                    className="btn primary"
                  >
                    <HvIcon name="send" />
                    {submitting ? "Submitting…" : "Submit Application"}
                  </button>
                </div>
              </form>
            </section>

            <LeaveMonthCalendar
              className="s5"
              year={calYear}
              monthIndex={calMonth}
              onPrev={goPrevMonth}
              onNext={goNextMonth}
              markers={calendarMarkers}
            />
          </div>

          <section className="card flush" aria-labelledby="leave-history-heading">
            <div className="ch">
              <h3 id="leave-history-heading">Leave History</h3>
            </div>
            <div className="tw" style={{ marginTop: 14 }}>
              <table>
                <thead>
                  <tr>
                    <th scope="col">Applied on</th>
                    <th scope="col">Leave Period</th>
                    <th scope="col">Leave type</th>
                    <th scope="col">Duration</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading && leaveHistoryRows.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty"><HvIcon name="clock" />Loading leave history…</div></td></tr>
                  ) : leaveHistoryRows.length === 0 ? (
                    <tr><td colSpan={7}><div className="empty"><HvIcon name="cal" />You haven&apos;t submitted any leave requests yet.</div></td></tr>
                  ) : (
                    leaveHistoryRows.map((row) => (
                      <tr key={row.id}>
                        <td className={kit.num}>{row.appliedOn}</td>
                        <td className={kit.num}>{row.leavePeriod}</td>
                        <td><LeaveTypeLabel kind={row.leaveKind} label={row.leaveLabel} /></td>
                        <td>{row.duration}</td>
                        <td className={kit.wrap}>{row.reason}</td>
                        <td><span className={leaveHistoryStatusChip[row.status]}>{row.status}</span></td>
                        <td>
                          <div className={s.acts}>
                            <button
                              type="button"
                              className="ibtn"
                              aria-label={`View details for leave ${row.id}`}
                              onClick={() => setViewDetailLeaveId(row.id)}
                              title="View"
                            >
                              <HvIcon name="eye" />
                            </button>
                            <button
                              type="button"
                              className="ibtn"
                              disabled={row.status !== "Pending"}
                              aria-label={`Edit leave ${row.id}`}
                              onClick={() => openEdit(row.id)}
                              title="Edit"
                            >
                              <HvIcon name="edit" />
                            </button>
                            <button
                              type="button"
                              className={`ibtn ${s.danger}`}
                              disabled={row.status !== "Pending"}
                              aria-label={`Withdraw leave ${row.id}`}
                              onClick={() => deleteLeaveRequest(row.id)}
                              title="Withdraw pending request"
                            >
                              <HvIcon name="trash" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <AttendanceLogsTab />
      )}

      {viewDetailRow ? (
        <LeaveViewDetailDialog row={viewDetailRow} onClose={() => setViewDetailLeaveId(null)} />
      ) : null}

      {editLeaveId && editDraft ? (
        <HvDialog
          page="self-service"
          icon="edit"
          title="Edit leave request"
          titleId="leave-edit-title"
          sub={<>Request <b>#{editLeaveId}</b></>}
          onClose={closeEdit}
          onSubmit={submitEdit}
          footer={
            <>
              <button type="button" className="btn" onClick={closeEdit} disabled={editSubmitting}>
                Cancel
              </button>
              <button type="submit" className="btn primary" disabled={editSubmitting}>
                {editSubmitting ? "Saving…" : "Save changes"}
              </button>
            </>
          }
        >
          <div className="form">
            <div className="f full">
              <label htmlFor="leave-edit-type">Leave type</label>
              <select
                id="leave-edit-type"
                className="input"
                value={editDraft.leaveTypeId}
                onChange={(e) =>
                  setEditDraft((d) => (d ? { ...d, leaveTypeId: e.target.value } : d))
                }
              >
                {leaveTypes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="f">
              <label htmlFor="leave-edit-from">From Date</label>
              <input
                id="leave-edit-from"
                type="date"
                className="input"
                value={editDraft.startDate}
                onChange={(e) =>
                  setEditDraft((d) =>
                    d ? { ...d, startDate: e.target.value, endDate: d.endDate < e.target.value ? e.target.value : d.endDate } : d,
                  )
                }
              />
            </div>
            <div className="f">
              <label htmlFor="leave-edit-to">To Date</label>
              <input
                id="leave-edit-to"
                type="date"
                className="input"
                value={editDraft.endDate}
                min={editDraft.startDate || undefined}
                onChange={(e) =>
                  setEditDraft((d) => (d ? { ...d, endDate: e.target.value } : d))
                }
              />
            </div>
            <div className="f full">
              <label htmlFor="leave-edit-reason">Reason</label>
              <textarea
                id="leave-edit-reason"
                rows={4}
                value={editDraft.reason}
                onChange={(e) =>
                  setEditDraft((d) => (d ? { ...d, reason: e.target.value } : d))
                }
              />
            </div>
          </div>
        </HvDialog>
      ) : null}
    </>
  );
}

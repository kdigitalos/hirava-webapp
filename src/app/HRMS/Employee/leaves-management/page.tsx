"use client";

// Employee Leave & Attendance. Markup follows the approved prototype language (new screens/self-service.html
// shell + attendance.html tables/chips); data, API calls, tabs and the apply/cancel flows are unchanged.
import { useCallback, useEffect, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";
import { HvDialog, HvTabs, kit } from "@/features/hr-operations/hv-kit";
import { MyCorrections } from "@/features/hr-operations/HrOperationsWorkspace";
import { MyShiftsAndOvertime } from "@/features/shifts/Shifts";
import s from "@/app/Admin/EmployeeSelfService/leaves-management/leaves.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────

type ShiftType = "Morning" | "Evening" | "Night";
type AttendanceStatus = "No attendance recorded" | "Present" | "Absent" | "Late" | "Half Day";
type LeaveStatusEnum = "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";

type LeaveTypeDto = {
  id: string;
  name: string;
  daysPerYear: number | null;
  colorHex: string | null;
};

type LeaveBalanceDto = {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  balanceDays: number;
  leaveType: LeaveTypeDto;
};

type LeaveRequestDto = {
  id: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  status: LeaveStatusEnum;
  reason: string | null;
  createdAt: string;
  leaveType: { id: string; name: string; colorHex: string | null };
};

type LeaveListResponse = { requests: LeaveRequestDto[]; pendingTotal: number };

type ShiftRow = {
  id: string;
  date: string;
  day: string;
  shiftType: ShiftType;
  checkIn: string;
  checkOut: string;
  location: string;
};

type AttendanceRow = {
  id: string;
  date: string;
  day: string;
  checkIn: string;
  checkOut: string;
  status: AttendanceStatus;
};


// ── Helpers ───────────────────────────────────────────────────────────────────

const SHIFT_CHIP: Record<ShiftType, string> = {
  Morning: "chip amber",
  Evening: "chip blue",
  Night:   "chip",
};

const STATUS_CHIP: Record<AttendanceStatus, string> = {
  "No attendance recorded": "chip grey dot",
  Present:  "chip green dot",
  Absent:   "chip red dot",
  Late:     "chip amber dot",
  "Half Day": "chip blue dot",
};

const LEAVE_CHIP: Record<LeaveStatusEnum, string> = {
  APPROVED:  "chip green dot",
  PENDING:   "chip amber dot",
  REJECTED:  "chip red dot",
  CANCELLED: "chip grey dot",
};

const LEAVE_STATUS_LABEL: Record<LeaveStatusEnum, string> = {
  APPROVED:  "Approved",
  PENDING:   "Pending",
  REJECTED:  "Rejected",
  CANCELLED: "Cancelled",
};

function daysBetweenIso(startIso: string, endIso: string): number {
  const a = new Date(startIso.slice(0, 10));
  const b = new Date(endIso.slice(0, 10));
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  return Math.max(1, Math.round((b.getTime() - a.getTime()) / 86_400_000) + 1);
}

function formatShortDate(iso: string): string {
  const d = new Date(iso.slice(0, 10));
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yr = String(d.getFullYear()).slice(-2);
  return `${day}-${mo}-${yr}`;
}

function formatAppliedOn(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const day = d.getDate();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const yr = String(d.getFullYear()).slice(-2);
  let hr = d.getHours();
  const min = String(d.getMinutes()).padStart(2, "0");
  const ampm = hr >= 12 ? "PM" : "AM";
  hr = hr % 12;
  if (hr === 0) hr = 12;
  return `${day}-${mo}-${yr}, ${hr}.${min} ${ampm}`;
}

/** Balance bar gradients (prototype .track colours), cycled per leave type. */
const BALANCE_COLORS = [
  "linear-gradient(90deg,var(--ac-light,#a78bfa),var(--ac,#7c3aed))",
  "linear-gradient(90deg,#6ee7b7,#059669)",
  "linear-gradient(90deg,#fdba74,#f97316)",
  "linear-gradient(90deg,#a5b4fc,#4f46e5)",
  "linear-gradient(90deg,#7dd3fc,#0284c7)",
  "linear-gradient(90deg,#f9a8d4,#db2777)",
];

type Tab = "Overview" | "Leave Management" | "Attendance Logs" | "Shift Management";
const TABS: Tab[] = ["Overview", "Leave Management", "Attendance Logs", "Shift Management"];

// ── Sub-components ────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, tone }: { icon: string; label: string; value: number | string; tone?: string }) {
  return (
    <div className="card kpi lift">
      <div className="k-top"><span className={`k-ico ${tone ?? ""}`.trim()}><HvIcon name={icon} /></span>{label}</div>
      <div className={`k-val ${kit.num}`}>{value}</div>
    </div>
  );
}

function EmptyRow({ cols, icon, children }: { cols: number; icon: string; children: React.ReactNode }) {
  return <tr><td colSpan={cols}><div className="empty"><HvIcon name={icon} />{children}</div></td></tr>;
}

// ── Overview Tab ──────────────────────────────────────────────────────────────

type OverviewData = {
  stats: { totalWorkingDays: number; daysPresent: number; leavesTaken: number; lateOrEarly: number };
  upcomingShifts: ShiftRow[];
  recentAttendance: AttendanceRow[];
};

function OverviewTab() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/leave-attendance/overview", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as OverviewData | { error?: string } | null;
        if (!res.ok || !json || "error" in json) {
          throw new Error((json as { error?: string } | null)?.error || `Failed (${res.status})`);
        }
        if (!cancelled) setData(json as OverviewData);
      })
      .catch((e) => {
        if (!cancelled) toast.error(e instanceof Error ? e.message : "Could not load overview");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = data?.stats ?? { totalWorkingDays: 0, daysPresent: 0, leavesTaken: 0, lateOrEarly: 0 };
  const shifts = data?.upcomingShifts ?? [];
  const attendance = data?.recentAttendance ?? [];
  const dash = (v: number) => (loading ? "—" : v);

  return (
    <>
      <div className="kpis">
        <StatCard icon="cal"   label="Total Working Days"           value={dash(stats.totalWorkingDays)} />
        <StatCard icon="check" label="Days Present"                 value={dash(stats.daysPresent)} tone="ic-green" />
        <StatCard icon="users" label="Leaves Taken"                 value={dash(stats.leavesTaken)} tone="ic-blue" />
        <StatCard icon="clock" label="Late Arrivals / Early Leaves" value={dash(stats.lateOrEarly)} tone="ic-amber" />
      </div>

      <section className="card flush">
        <div className="ch"><h3>Upcoming Shifts</h3></div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Shift Type</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Location</th>
              </tr>
            </thead>
            <tbody>
              {shifts.length === 0 ? (
                <EmptyRow cols={6} icon="clock">{loading ? "Loading shifts…" : "No upcoming shifts scheduled."}</EmptyRow>
              ) : (
                shifts.map((row) => (
                  <tr key={row.id}>
                    <td><b>{row.date}</b></td>
                    <td>{row.day}</td>
                    <td><span className={SHIFT_CHIP[row.shiftType] ?? "chip"}>{row.shiftType}</span></td>
                    <td>{row.checkIn}</td>
                    <td>{row.checkOut}</td>
                    <td><span className={s.type} style={{ color: "var(--muted)" }}><HvIcon name="pin" />{row.location}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card flush">
        <div className="ch"><h3>Quick Attendance Log (Past 5 Days)</h3></div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Day</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {attendance.length === 0 ? (
                <EmptyRow cols={5} icon="cal">{loading ? "Loading…" : "No attendance records yet."}</EmptyRow>
              ) : (
                attendance.map((row) => (
                  <tr key={row.id}>
                    <td><b>{row.date}</b></td>
                    <td>{row.day}</td>
                    <td>{row.checkIn}</td>
                    <td>{row.checkOut}</td>
                    <td><span className={STATUS_CHIP[row.status]}>{row.status}</span></td>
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

// ── Leave Management Tab ──────────────────────────────────────────────────────

type LeaveSummary = {
  leaveTypeId: string;
  label: string;
  total: number;
  used: number;
  remaining: number;
  color: string;
};

function buildLeaveSummaries(
  leaveTypes: LeaveTypeDto[],
  balances: LeaveBalanceDto[],
  requests: LeaveRequestDto[],
): LeaveSummary[] {
  const year = new Date().getFullYear();
  const balanceByType = new Map<string, number>();
  for (const b of balances) {
    if (b.year === year) balanceByType.set(b.leaveTypeId, b.balanceDays);
  }
  const usedByType = new Map<string, number>();
  for (const r of requests) {
    if (r.status !== "APPROVED") continue;
    const start = new Date(r.startDate.slice(0, 10));
    if (start.getFullYear() !== year) continue;
    const days = daysBetweenIso(r.startDate, r.endDate);
    usedByType.set(r.leaveTypeId, (usedByType.get(r.leaveTypeId) ?? 0) + days);
  }
  return leaveTypes.map((lt, idx) => {
    const entitlement = lt.daysPerYear ?? 0;
    const balance = balanceByType.get(lt.id);
    // The stored balance already has approved leave taken off (working days only, so holidays and
    // weekly offs are not charged). Use it as the remaining days instead of subtracting again.
    const remaining = balance ?? Math.max(0, entitlement - (usedByType.get(lt.id) ?? 0));
    const used = balance === undefined ? usedByType.get(lt.id) ?? 0 : Math.max(0, entitlement - balance);
    return {
      leaveTypeId: lt.id,
      label: lt.name,
      total: remaining + used,
      used,
      remaining,
      color: BALANCE_COLORS[idx % BALANCE_COLORS.length],
    };
  });
}

function LeaveManagementTab({
  onApplyLeave,
  leaveTypes,
  balances,
  requests,
  loading,
  onChanged,
}: {
  onApplyLeave: () => void;
  leaveTypes: LeaveTypeDto[];
  balances: LeaveBalanceDto[];
  requests: LeaveRequestDto[];
  loading: boolean;
  onChanged: () => void;
}) {
  const summaries = buildLeaveSummaries(leaveTypes, balances, requests);
  const [cancelling, setCancelling] = useState<string | null>(null);
  async function cancelLeave(id: string) {
    if (!window.confirm("Cancel this leave request?")) return;
    setCancelling(id);
    try {
      const res = await fetch(`/api/leave-requests/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "include" });
      const json = (await res.json().catch(() => null)) as { error?: string; detail?: string } | null;
      if (!res.ok) throw new Error(json?.detail || json?.error || "The leave request could not be cancelled.");
      toast.success("Leave request cancelled");
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "The leave request could not be cancelled.");
    } finally {
      setCancelling(null);
    }
  }

  return (
    <>
      {loading && summaries.length === 0 ? (
        <div className="kpis">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card kpi skel" style={{ height: 112 }} />
          ))}
        </div>
      ) : summaries.length === 0 ? (
        <div className="empty"><HvIcon name="cal" />No leave types configured.</div>
      ) : (
        <div className="kpis">
          {summaries.map((lb) => {
            const pct = lb.total > 0 ? (lb.remaining / lb.total) * 100 : 0;
            return (
              <div key={lb.leaveTypeId} className="card kpi lift">
                <div className="k-top"><span className="k-ico"><HvIcon name="cal" /></span>{lb.label}</div>
                <div className={`k-val ${kit.num}`}>{lb.remaining}<span className={s.unit}>/{lb.total} days</span></div>
                <div className={`track ${s.balanceTrack}`}><i style={{ width: `${pct}%`, background: lb.color }} /></div>
                <div className="k-sub">{lb.used} used · {lb.remaining} remaining</div>
              </div>
            );
          })}
        </div>
      )}

      <section className="card flush">
        <div className="ch">
          <h3>Leave History</h3>
          <div className="r">
            <button type="button" onClick={onApplyLeave} className="btn primary sm">
              + Apply Leave
            </button>
          </div>
        </div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th>Applied on</th>
                <th>Leave Period</th>
                <th>Leave type</th>
                <th>Duration</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && requests.length === 0 ? (
                <EmptyRow cols={7} icon="clock">Loading leave history…</EmptyRow>
              ) : requests.length === 0 ? (
                <EmptyRow cols={7} icon="cal"><span>No leave requests yet. Use <strong>+ Apply Leave</strong> to submit one.</span></EmptyRow>
              ) : (
                requests.map((row) => {
                  const days = daysBetweenIso(row.startDate, row.endDate);
                  return (
                    <tr key={row.id}>
                      <td className={kit.num}>{formatAppliedOn(row.createdAt)}</td>
                      <td className={kit.num}>
                        {formatShortDate(row.startDate)} to {formatShortDate(row.endDate)}
                      </td>
                      <td>
                        <span className={s.type}>
                          <span
                            className={s.dot}
                            style={{ backgroundColor: row.leaveType?.colorHex ?? "#94a3b8" }}
                            aria-hidden
                          />
                          <b>{row.leaveType?.name ?? "—"}</b>
                        </span>
                      </td>
                      <td>{days} {days === 1 ? "Day" : "Days"}</td>
                      <td className={kit.wrap}>{row.reason ?? "—"}</td>
                      <td><span className={LEAVE_CHIP[row.status]}>{LEAVE_STATUS_LABEL[row.status]}</span></td>
                      <td>
                        {row.status === "PENDING" ? (
                          <button
                            type="button"
                            disabled={cancelling === row.id}
                            onClick={() => void cancelLeave(row.id)}
                            className="btn sm no"
                          >
                            {cancelling === row.id ? "Cancelling…" : "Cancel"}
                          </button>
                        ) : (
                          <span className={kit.muted}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

// ── Attendance Logs Tab ───────────────────────────────────────────────────────

function AttendanceLogsTab() {
  const [logs, setLogs] = useState<AttendanceRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/leave-attendance/logs?days=30", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        const json = (await res.json().catch(() => null)) as { logs?: AttendanceRow[]; error?: string } | null;
        if (!res.ok) throw new Error(json?.error || `Failed (${res.status})`);
        if (!cancelled) setLogs(json?.logs ?? []);
      })
      .catch((e) => {
        if (!cancelled) toast.error(e instanceof Error ? e.message : "Could not load attendance logs");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="card flush">
      <div className="ch"><h3>Attendance Logs</h3></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Day</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <EmptyRow cols={5} icon="cal">{loading ? "Loading attendance…" : "No attendance records in the last 30 days."}</EmptyRow>
            ) : (
              logs.map((row) => (
                <tr key={row.id}>
                  <td><b>{row.date}</b></td>
                  <td>{row.day}</td>
                  <td>{row.checkIn}</td>
                  <td>{row.checkOut}</td>
                  <td><span className={STATUS_CHIP[row.status]}>{row.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Apply Leave Modal ─────────────────────────────────────────────────────────

function ApplyLeaveModal({
  onClose,
  onSubmitted,
  leaveTypes,
  typesLoading = false,
}: {
  onClose: () => void;
  onSubmitted: () => void;
  leaveTypes: LeaveTypeDto[];
  typesLoading?: boolean;
}) {
  const [leaveTypeId, setLeaveTypeId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate]     = useState("");
  const [reason, setReason]     = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!leaveTypeId || !fromDate || !toDate) {
      toast.error("Leave type and dates are required");
      return;
    }
    if (new Date(toDate) < new Date(fromDate)) {
      toast.error("End date cannot be earlier than start date");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/leave-requests", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leaveTypeId,
          startDate: fromDate,
          endDate: toDate,
          reason: reason.trim() || null,
        }),
      });
      if (!res.ok) {
        const text = await res.text();
        let msg = `Failed (${res.status})`;
        try {
          const parsed = JSON.parse(text) as { error?: string };
          if (parsed.error) msg = parsed.error;
        } catch {
          if (text) msg = text.slice(0, 200);
        }
        throw new Error(msg);
      }
      toast.success("Leave request submitted");
      setSubmitted(true);
      onSubmitted();
      setTimeout(onClose, 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Submit failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <HvDialog
      page="self-service"
      icon="cal"
      title="Apply for Leave"
      titleId="apply-leave-title"
      onClose={onClose}
      onSubmit={submitted ? undefined : handleSubmit}
      footer={submitted ? undefined : (
        <>
          <button type="button" onClick={onClose} disabled={submitting} className="btn">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn primary">
            {submitting ? "Submitting…" : "Submit Request"}
          </button>
        </>
      )}
    >
      {submitted ? (
        <div className="info green" role="status">
          <HvIcon name="check" />
          <div><b>Leave Request Submitted!</b><br />Your leave application is pending approval.</div>
        </div>
      ) : (
        <div className="form">
          <div className="f full">
            <label htmlFor="apply-leave-type">Leave Type</label>
            <select
              id="apply-leave-type"
              className="input"
              value={leaveTypeId}
              onChange={(e) => setLeaveTypeId(e.target.value)}
              required
              disabled={submitting || leaveTypes.length === 0}
            >
              <option value="">{leaveTypes.length > 0 ? "Select leave type" : typesLoading ? "Loading leave types…" : "No leave types yet — ask HR to set them up"}</option>
              {leaveTypes.map((lt) => (
                <option key={lt.id} value={lt.id}>
                  {lt.name}
                </option>
              ))}
            </select>
          </div>
          <div className="f">
            <label htmlFor="apply-leave-from">From Date</label>
            <input
              id="apply-leave-from"
              className="input"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              required
            />
          </div>
          <div className="f">
            <label htmlFor="apply-leave-to">To Date</label>
            <input
              id="apply-leave-to"
              className="input"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              required
            />
          </div>
          <div className="f full">
            <label htmlFor="apply-leave-reason">Reason</label>
            <textarea
              id="apply-leave-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              required
              rows={3}
              placeholder="Enter reason for leave..."
              style={{ resize: "none" }}
            />
          </div>
        </div>
      )}
    </HvDialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function LeaveAttendancePage() {
  const [activeTab, setActiveTab]       = useState<Tab>("Overview");
  const [applyLeaveOpen, setApplyLeaveOpen] = useState(false);
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeDto[]>([]);
  const [balances, setBalances] = useState<LeaveBalanceDto[]>([]);
  const [requests, setRequests] = useState<LeaveRequestDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLeaveData = useCallback(async () => {
    setLoading(true);
    try {
      const [typesRes, balancesRes, requestsRes] = await Promise.all([
        fetch("/api/leave-types", { credentials: "include", cache: "no-store" }),
        fetch("/api/leave-balances", { credentials: "include", cache: "no-store" }),
        fetch("/api/leave-requests?status=ALL", { credentials: "include", cache: "no-store" }),
      ]);
      if (typesRes.ok) {
        setLeaveTypes((await typesRes.json()) as LeaveTypeDto[]);
      }
      if (balancesRes.ok) {
        setBalances((await balancesRes.json()) as LeaveBalanceDto[]);
      }
      if (requestsRes.ok) {
        const data = (await requestsRes.json()) as LeaveListResponse;
        setRequests(data.requests ?? []);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load leave data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaveData();
  }, [loadLeaveData]);

  return (
    <div className="hv" data-page="self-service">
      <div className="ph">
        <div>
          <h1>Leave &amp; Attendance</h1>
          <p>Manage your leaves, attendance logs, and shifts.</p>
        </div>
        <div className="actions">
          <button type="button" onClick={() => setApplyLeaveOpen(true)} className="btn primary">
            <HvIcon name="plus" />
            Apply Leave
          </button>
        </div>
      </div>

      <HvTabs
        label="Leave and attendance sections"
        value={activeTab}
        onChange={setActiveTab}
        items={TABS.map((tab) => [tab, tab] as const)}
      />

      {activeTab === "Overview"          && <OverviewTab />}
      {activeTab === "Leave Management"  && (
        <LeaveManagementTab
          onApplyLeave={() => setApplyLeaveOpen(true)}
          leaveTypes={leaveTypes}
          balances={balances}
          requests={requests}
          loading={loading}
          onChanged={() => void loadLeaveData()}
        />
      )}
      {activeTab === "Attendance Logs"   && <AttendanceLogsTab />}
      {activeTab === "Shift Management"  && <MyShiftsAndOvertime showEmpty />}

      {applyLeaveOpen && (
        <ApplyLeaveModal
          onClose={() => setApplyLeaveOpen(false)}
          onSubmitted={() => void loadLeaveData()}
          leaveTypes={leaveTypes}
          typesLoading={loading}
        />
      )}
      <MyCorrections />
    </div>
  );
}

"use client";

// Leave approval queue. Markup follows the approved prototype (new screens/attendance.html, "queue" panel);
// filters, API calls, the two-step approval toasts and the row action menu are unchanged.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, PhotoAvatar, kit } from "@/features/hr-operations/hv-kit";

type LeaveRequestRow = {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
  employee: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  };
  leaveType: { id: string; name: string; colorHex: string | null };
  /** Set when the reporting manager approved and HR makes the final decision (two-step approval rule). */
  managerApproval?: { approvedAt: string; note: string | null } | null;
};

type ListResponse = { requests: LeaveRequestRow[]; pendingTotal: number };

function formatDdMmYy(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso.slice(0, 10);
  return `${m[3]}-${m[2]}-${m[1].slice(2)}`;
}

function statusBadgeClass(status: string): string {
  const s = status.toUpperCase();
  if (s === "PENDING") return "amber";
  if (s === "APPROVED") return "green";
  if (s === "REJECTED") return "red";
  return "grey";
}

function statusLabel(status: string): string {
  const s = status.toUpperCase();
  if (s === "PENDING") return "Pending";
  if (s === "APPROVED") return "Approved";
  if (s === "REJECTED") return "Rejected";
  if (s === "CANCELLED") return "Cancelled";
  return s.charAt(0) + s.slice(1).toLowerCase();
}

function daysBetween(startIso: string, endIso: string): number {
  const a = new Date(startIso.slice(0, 10));
  const b = new Date(endIso.slice(0, 10));
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return 0;
  const ms = b.getTime() - a.getTime();
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

const ALL_STATUS_LABEL = "All Status";
const ALL_TYPES_LABEL = "All Types";

const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Cancelled", value: "CANCELLED" },
];

/** Toolbar filter: a native select in the prototype's `.input` style; same options and callback as before. */
function FilterDropdown({
  label,
  selectedLabel,
  options,
  onSelect,
}: {
  label: string;
  selectedLabel: string;
  options: string[];
  onSelect: (v: string) => void;
}) {
  return (
    <select className="input" aria-label={label} value={selectedLabel} onChange={(e) => onSelect(e.target.value)}>
      <option value={label}>{label}</option>
      {selectedLabel !== label && !options.includes(selectedLabel) ? <option value={selectedLabel}>{selectedLabel}</option> : null}
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export function ApprovalQueueClient({ scope = "all" }: { scope?: "all" | "team" }) {
  const [statusLabelSel, setStatusLabelSel] = useState<string>(ALL_STATUS_LABEL);
  const [typeLabelSel, setTypeLabelSel] = useState<string>(ALL_TYPES_LABEL);
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [rows, setRows] = useState<LeaveRequestRow[]>([]);
  const [pendingTotal, setPendingTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [actingId, setActingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedQ(q.trim()), 300);
    return () => window.clearTimeout(t);
  }, [q]);

  useEffect(() => {
    if (!openMenuId) return;
    function onDocClick(e: MouseEvent) {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-row-menu]")) setOpenMenuId(null);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [openMenuId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams();
      p.set("status", "ALL");
      if (scope === "team") p.set("scope", "team");
      if (debouncedQ) p.set("q", debouncedQ);
      const res = await fetch(`/api/leave-requests?${p}`, { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || `Failed (${res.status})`);
      }
      const data = (await res.json()) as ListResponse;
      setRows(data.requests);
      setPendingTotal(data.pendingTotal);
    } catch (e) {
      setRows([]);
      setPendingTotal(0);
      toast.error(e instanceof Error ? e.message : "Could not load leave requests");
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, scope]);

  useEffect(() => {
    void load();
  }, [load]);

  const setStatus = useCallback(
    async (id: string, status: "APPROVED" | "REJECTED") => {
      setActingId(id);
      try {
        const res = await fetch(`/api/leave-requests/${id}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status }),
        });
        const body = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(typeof body?.detail === "string" ? body.detail : typeof body?.error === "string" ? body.error : `Update failed (${res.status})`);
        }
        toast.success(status === "REJECTED" ? "Leave rejected" : body?.status === "PENDING" ? "Approved. HR makes the final approval." : "Leave approved");
        await load();
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Update failed");
      } finally {
        setActingId(null);
      }
    },
    [load],
  );

  const leaveTypeOptions = useMemo(() => {
    const set = new Set<string>();
    for (const r of rows) {
      if (r.leaveType?.name) set.add(r.leaveType.name);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [rows]);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      const statusMatch =
        statusLabelSel === ALL_STATUS_LABEL ||
        statusLabel(r.status) === statusLabelSel;
      const typeMatch =
        typeLabelSel === ALL_TYPES_LABEL || r.leaveType.name === typeLabelSel;
      return statusMatch && typeMatch;
    });
  }, [rows, statusLabelSel, typeLabelSel]);

  return (
    <div className="hv" data-page="attendance">
      <div className="ph">
        <div>
          <h1>{scope === "team" ? "Team Leave Approvals" : "Leave Requests"}</h1>
          <p>
            <b>{pendingTotal}</b> Requests pending your Approval
          </p>
        </div>
        <div className="actions">
          <Link
            href={scope === "team" ? "/HRMS/Employee/leaves-management" : "/HRMS/Admin/AttendanceLeave/policy-configuration"}
            className="btn"
          >
            <HvIcon name="chev" className={kit.flip} /> Back
          </Link>
        </div>
      </div>
      <div className="info">
        <HvIcon name="help" />
        <span>{scope === "team" ? "You can decide pending requests for your direct reports. " : ""}Approving a request deducts the days from the employee’s leave balance; cancelling approved leave adds them back.</span>
      </div>

      <section className="card flush" style={{ overflow: "visible" }}>
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: 260 }}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search by employee name or id"
              aria-label="Search by employee name or id"
            />
          </div>
          <FilterDropdown
            label={ALL_STATUS_LABEL}
            selectedLabel={statusLabelSel}
            options={STATUS_OPTIONS.map((o) => o.label)}
            onSelect={setStatusLabelSel}
          />
          <FilterDropdown
            label={ALL_TYPES_LABEL}
            selectedLabel={typeLabelSel}
            options={leaveTypeOptions}
            onSelect={setTypeLabelSel}
          />
        </div>
        <div className={`tw ${kit.twOpen}`}>
          <table className="lq" style={{ minWidth: 880 }}>
            <thead>
              <tr>
                {["Employee Name", "Leave type", "Dates", "Duration", "Reason", "Status", "Actions"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7}>
                    <Empty icon="clock">Loading…</Empty>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <Empty>No leave requests match this view.</Empty>
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => {
                  const name = `${r.employee.firstName} ${r.employee.lastName}`.trim() || "—";
                  const pending = r.status.toUpperCase() === "PENDING";
                  const busy = actingId === r.id;
                  const dotColor = r.leaveType.colorHex || "var(--ac,#7c3aed)";
                  const dur = daysBetween(r.startDate, r.endDate);
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="who">
                          <PhotoAvatar name={name} />
                          <b>{name}</b>
                        </div>
                      </td>
                      <td>
                        <span className={kit.type}>
                          <span className={kit.sw} style={{ backgroundColor: dotColor }} aria-hidden />
                          {r.leaveType.name}
                        </span>
                      </td>
                      <td className={kit.num}>
                        {formatDdMmYy(r.startDate)} to {formatDdMmYy(r.endDate)}
                      </td>
                      <td className={kit.num}>
                        {dur} {dur === 1 ? "Day" : "Days"}
                      </td>
                      <td>
                        <span className={kit.clamp}>{r.reason?.trim() || "—"}</span>
                      </td>
                      <td>
                        <span className={kit.row}>
                          <span className={`chip dot ${statusBadgeClass(r.status)}`}>{statusLabel(r.status)}</span>
                          {pending && r.managerApproval && <span className="chip blue">Manager approved · with HR</span>}
                        </span>
                      </td>
                      <td>
                        {pending ? (
                          <div className={`menu${openMenuId === r.id ? " open" : ""}`} data-row-menu>
                            <button
                              type="button"
                              className="ibtn"
                              aria-haspopup="menu"
                              aria-expanded={openMenuId === r.id}
                              aria-label={`More actions for ${name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                setOpenMenuId((id) => (id === r.id ? null : r.id));
                              }}
                            >
                              <HvIcon name="more" />
                            </button>
                            {openMenuId === r.id && (
                              <div role="menu" className="pop">
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={busy}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void setStatus(r.id, "APPROVED");
                                  }}
                                >
                                  <HvIcon name="check" />
                                  {busy ? "Approving…" : "Approve"}
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  disabled={busy}
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    void setStatus(r.id, "REJECTED");
                                  }}
                                >
                                  <HvIcon name="x" />
                                  {busy ? "Rejecting…" : "Reject"}
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className={kit.muted}>No actions</span>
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
    </div>
  );
}

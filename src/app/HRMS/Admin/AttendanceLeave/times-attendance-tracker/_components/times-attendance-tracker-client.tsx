"use client";

// Time & Attendance tracker. Markup follows the approved prototype (new screens/attendance.html,
// "tracker" panel); data, filters, API calls and the view/edit flows are unchanged.
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import type { AttendanceTrackerRow, AttendanceTrackerStats } from "@/types/attendance-tracker";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp, useGrow } from "@/features/hv/primitives";
import { Empty, HvDialog, PhotoAvatar, kit } from "@/features/hr-operations/hv-kit";

type TrackerPayload = {
  workDate: string;
  stats: AttendanceTrackerStats;
  rows: AttendanceTrackerRow[];
  departments: { id: string; name: string }[];
};

function todayUtcYmd(): string {
  const n = new Date();
  const y = n.getUTCFullYear();
  const m = String(n.getUTCMonth() + 1).padStart(2, "0");
  const d = String(n.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  if (!m) return ymd;
  const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dt);
}

/** Counts up when the stat is a plain number (as data-count in the prototype); otherwise shows the text. */
function StatValue({ value }: { value: string }) {
  const n = Number(value);
  return /^\d+$/.test(value.trim()) && Number.isFinite(n) ? <CountUp value={n} /> : <>{value}</>;
}

function HoursTrack({ percent }: { percent: number }) {
  const w = useGrow(percent);
  return <span className="track"><i style={{ width: `${w}%` }} /></span>;
}

/** Width of the hours bar: share of a 10-hour day (API sends e.g. "9.1h"). */
function hoursPct(total: string | null): number {
  if (!total) return 0;
  const n = Number.parseFloat(total);
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(100, (n / 10) * 100));
}

function statusBadgeClass(status: AttendanceTrackerRow["status"]): string {
  switch (status) {
    case "PRESENT":
      return "green";
    case "ABSENT":
      return "red";
    case "LATE":
      return "amber";
    case "ON_LEAVE":
      return "blue";
    default:
      return "grey";
  }
}

function statusLabel(status: AttendanceTrackerRow["status"]): string {
  switch (status) {
    case "ON_LEAVE":
      return "On leave";
    default:
      return status.charAt(0) + status.slice(1).toLowerCase();
  }
}

function toDateTimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromDateTimeLocalToIso(v: string): string | null {
  const t = v.trim();
  if (!t) return null;
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

export function TimesAttendanceTrackerClient() {
  const titleId = useId();
  const [workDate, setWorkDate] = useState(todayUtcYmd);
  const [q, setQ] = useState("");
  const [qDebounced, setQDebounced] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TrackerPayload | null>(null);
  const [viewRow, setViewRow] = useState<AttendanceTrackerRow | null>(null);
  const [editRow, setEditRow] = useState<AttendanceTrackerRow | null>(null);
  const [checkInLocal, setCheckInLocal] = useState("");
  const [checkOutLocal, setCheckOutLocal] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setQDebounced(q.trim()), 320);
    return () => window.clearTimeout(t);
  }, [q]);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("workDate", workDate);
    p.set("take", "500");
    if (departmentId) p.set("departmentId", departmentId);
    if (status && status !== "all") p.set("status", status);
    if (qDebounced) p.set("q", qDebounced);
    return p.toString();
  }, [workDate, departmentId, status, qDebounced]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/attendance-tracker?${queryString}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setData(null);
        toast.error("Failed to load attendance");
        return;
      }
      setData((await res.json()) as TrackerPayload);
    } catch {
      setData(null);
      toast.error("Failed to load attendance");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  const openEdit = async (row: AttendanceTrackerRow) => {
    setEditRow(row);
    if (row.recordId) {
      try {
        const res = await fetch(`/api/attendance-records/${row.recordId}`, {
          credentials: "include",
          cache: "no-store",
        });
        if (res.ok) {
          const raw = (await res.json()) as { checkIn: string | null; checkOut: string | null };
          setCheckInLocal(toDateTimeLocalValue(raw.checkIn));
          setCheckOutLocal(toDateTimeLocalValue(raw.checkOut));
          return;
        }
      } catch {
        /* fall through */
      }
    }
    setCheckInLocal("");
    setCheckOutLocal("");
  };

  const saveEdit = async () => {
    if (!editRow || !data) return;
    const ci = fromDateTimeLocalToIso(checkInLocal);
    const co = fromDateTimeLocalToIso(checkOutLocal);
    setSavingEdit(true);
    try {
      if (editRow.recordId) {
        const res = await fetch(`/api/attendance-records/${editRow.recordId}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ checkIn: ci, checkOut: co }),
        });
        if (!res.ok) {
          toast.error("Could not save attendance");
          return;
        }
      } else {
        const res = await fetch("/api/attendance-tracker", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            employeeId: editRow.employeeId,
            workDate: data.workDate,
            checkIn: ci,
            checkOut: co,
          }),
        });
        if (!res.ok) {
          const err = (await res.json().catch(() => null)) as { error?: string } | null;
          toast.error(err?.error ?? "Could not save attendance");
          return;
        }
      }
      toast.success("Attendance updated");
      setEditRow(null);
      await load();
    } finally {
      setSavingEdit(false);
    }
  };

  const reportsHref = `/Admin/AttendanceLeave/times-attendance-tracker/reports?startDate=${encodeURIComponent(workDate)}&endDate=${encodeURIComponent(workDate)}`;

  const kpis: { label: string; icon: string; tone: string; value: string | undefined }[] = [
    { label: "Present Today", icon: "check", tone: "ic-green", value: data?.stats ? data.stats.presentToday : undefined },
    { label: "On Leave", icon: "cal", tone: "ic-blue", value: data?.stats ? String(data.stats.onLeave) : undefined },
    { label: "Late Arrivals", icon: "clock", tone: "ic-amber", value: data?.stats ? String(data.stats.lateArrivals) : undefined },
    { label: "Absent", icon: "x", tone: "ic-red", value: data?.stats ? String(data.stats.absent) : undefined },
  ];

  return (
    <div className="hv" data-page="attendance">
      <div className="ph">
        <div>
          <h1>Time &amp; Attendance Tracker</h1>
          <p>Monitor employee attendance, track hours, and generate reports</p>
        </div>
        <div className="actions">
          <Link href={reportsHref} className="btn">
            <HvIcon name="chart" />
            Reports
          </Link>
        </div>
      </div>

      <div className="kpis">
        {kpis.map((kp) => (
          <div key={kp.label} className="card kpi lift">
            <div className="k-top">
              <span className={`k-ico ${kp.tone}`}><HvIcon name={kp.icon} /></span>
              {data?.stats ? kp.label : "—"}
            </div>
            <div className="k-val">{kp.value === undefined ? "—" : <StatValue value={kp.value} />}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="ch">
          <h3>Daily Attendance Overview</h3>
          {data ? <div className="r"><span className="chip">{formatDisplayDate(data.workDate)}</span></div> : null}
        </div>
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: 240 }}
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search Employees..."
              aria-label="Search employees"
            />
          </div>
          <input
            className="input"
            type="date"
            value={workDate}
            onChange={(e) => setWorkDate(e.target.value)}
            aria-label="Work date"
          />
          <select
            className="input"
            value={departmentId}
            onChange={(e) => setDepartmentId(e.target.value)}
            aria-label="Department"
          >
            <option value="">All Departments</option>
            {(data?.departments ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
          <select
            className="input"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Status"
          >
            <option value="all">All Status</option>
            <option value="present">Present</option>
            <option value="absent">Absent</option>
            <option value="late">Late</option>
            <option value="on_leave">On leave</option>
          </select>
        </div>

        <div className="tw">
          <table style={{ minWidth: 880 }}>
            <thead>
              <tr>
                {["Employee Name", "Department", "Check in", "Check out", "Total Hours", "Status", "Actions"].map(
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
              ) : !data?.rows.length ? (
                <tr>
                  <td colSpan={7}>
                    <Empty>No rows for this filter.</Empty>
                  </td>
                </tr>
              ) : (
                data.rows.map((row) => (
                  <tr key={row.employeeId}>
                    <td>
                      <div className="who">
                        <PhotoAvatar name={row.employeeName} url={row.avatarUrl} />
                        <b>{row.employeeName}</b>
                      </div>
                    </td>
                    <td>{row.department}</td>
                    <td className={kit.num}>{row.checkIn ?? "—"}</td>
                    <td className={kit.num}>{row.checkOut ?? "—"}</td>
                    <td>
                      <div className="hrs">
                        <HoursTrack percent={hoursPct(row.totalHours)} />
                        <span className={kit.num}>{row.totalHours ?? "—"}</span>
                      </div>
                    </td>
                    <td>
                      <span className={`chip dot ${statusBadgeClass(row.status)}`}>{statusLabel(row.status)}</span>
                    </td>
                    <td>
                      <div className="act">
                        <button
                          type="button"
                          onClick={() => setViewRow(row)}
                          className="ibtn"
                          aria-label={`View ${row.employeeName}`}
                          title="View"
                        >
                          <HvIcon name="eye" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void openEdit(row)}
                          className="ibtn"
                          aria-label={`Edit ${row.employeeName}`}
                          title="Edit"
                        >
                          <HvIcon name="edit" />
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

      {viewRow ? (
        <HvDialog
          page="attendance"
          titleId={titleId}
          avatar={<PhotoAvatar name={viewRow.employeeName} url={viewRow.avatarUrl} size="" />}
          title={viewRow.employeeName}
          onClose={() => setViewRow(null)}
          footer={<button type="button" onClick={() => setViewRow(null)} className="btn">Close</button>}
        >
          <div className="mini">
            <div>
              <b>{viewRow.department}</b>
              <small>Department</small>
            </div>
            <div>
              <b>{data ? formatDisplayDate(data.workDate) : "—"}</b>
              <small>Date</small>
            </div>
            <div>
              <b className={kit.num}>{viewRow.checkIn ?? "—"}</b>
              <small>Check in</small>
            </div>
            <div>
              <b className={kit.num}>{viewRow.checkOut ?? "—"}</b>
              <small>Check out</small>
            </div>
            <div>
              <b className={kit.num}>{viewRow.totalHours ?? "—"}</b>
              <small>Total hours</small>
            </div>
            <div>
              <b><span className={`chip dot ${statusBadgeClass(viewRow.status)}`}>{statusLabel(viewRow.status)}</span></b>
              <small>Status</small>
            </div>
          </div>
        </HvDialog>
      ) : null}

      {editRow ? (
        <HvDialog
          page="attendance"
          titleId="edit-att-title"
          icon="edit"
          title={<>Edit attendance — {editRow.employeeName}</>}
          sub={data ? `Work date (UTC calendar day): ${data.workDate}` : null}
          onClose={savingEdit ? undefined : () => setEditRow(null)}
          footer={<>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => setEditRow(null)}
              className="btn"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => void saveEdit()}
              className="btn primary"
            >
              {savingEdit ? "Saving…" : "Save"}
            </button>
          </>}
        >
          <div className="form">
            <div className="f">
              <label htmlFor="att-edit-in">Check in</label>
              <input
                id="att-edit-in"
                className="input"
                type="datetime-local"
                value={checkInLocal}
                onChange={(e) => setCheckInLocal(e.target.value)}
              />
            </div>
            <div className="f">
              <label htmlFor="att-edit-out">Check out</label>
              <input
                id="att-edit-out"
                className="input"
                type="datetime-local"
                value={checkOutLocal}
                onChange={(e) => setCheckOutLocal(e.target.value)}
              />
            </div>
          </div>
        </HvDialog>
      ) : null}
    </div>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { HvTabs, kit } from "@/features/hr-operations/hv-kit";

import {
  recordToRow,
  type AttendanceRecordApi,
  type AttendanceRowUi,
  type AttendanceUiStatus,
} from "../_lib/attendance-api";
import type { LeaveRequestApi, LeaveRequestsResponse } from "../_lib/leave-api";

type ViewMode = "day" | "month";

const statusChipClass: Record<AttendanceUiStatus, string> = {
  Present: "chip green dot",
  Late: "chip amber dot",
  Absent: "chip red dot",
  "On Leave": "chip blue dot",
};

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function formatHoursLabel(decimal: number): string {
  if (decimal <= 0) return "0";
  const total = Math.round(decimal * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (m === 0) return `${h}`;
  return `${h}h ${m}m`;
}

function leaveDaysInRange(
  leave: LeaveRequestApi,
  fromIso: string,
  toIso: string,
): number {
  if (leave.status !== "APPROVED") return 0;
  const start = leave.startDate.slice(0, 10);
  const end = leave.endDate.slice(0, 10);
  const lo = start > fromIso ? start : fromIso;
  const hi = end < toIso ? end : toIso;
  if (lo > hi) return 0;
  const a = new Date(`${lo}T00:00:00Z`).getTime();
  const b = new Date(`${hi}T00:00:00Z`).getTime();
  return Math.max(1, Math.round((b - a) / 86_400_000) + 1);
}

function daysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

function parseYearMonth(value: string): { year: number; monthIndex: number } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const monthIndex = Number(m[2]) - 1;
  if (!Number.isFinite(year) || monthIndex < 0 || monthIndex > 11) return null;
  return { year, monthIndex };
}

function buildMonthRange(value: string): { fromIso: string; toIso: string } | null {
  const ym = parseYearMonth(value);
  if (!ym) return null;
  const last = daysInMonth(ym.year, ym.monthIndex);
  const fromIso = `${ym.year}-${pad(ym.monthIndex + 1)}-01`;
  const toIso = `${ym.year}-${pad(ym.monthIndex + 1)}-${pad(last)}`;
  return { fromIso, toIso };
}

export function AttendanceLogsTab() {
  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }, []);
  const currentMonth = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  }, []);

  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [selectedDay, setSelectedDay] = useState<string>(today);
  const [selectedMonth, setSelectedMonth] = useState<string>(currentMonth);

  const [records, setRecords] = useState<AttendanceRecordApi[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequestApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const [recRes, leaveRes] = await Promise.all([
        fetch("/api/attendance-records?scope=self"),
        fetch("/api/leave-requests?scope=self"),
      ]);
      if (!recRes.ok) {
        const t = await recRes.text();
        throw new Error(t || `Attendance failed (${recRes.status})`);
      }
      const recRows = (await recRes.json()) as AttendanceRecordApi[];
      setRecords(Array.isArray(recRows) ? recRows : []);
      if (leaveRes.ok) {
        const j = (await leaveRes.json()) as LeaveRequestsResponse;
        setLeaveRequests(Array.isArray(j?.requests) ? j.requests : []);
      } else {
        setLeaveRequests([]);
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load attendance");
      setRecords([]);
      setLeaveRequests([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const periodLabel = useMemo(() => {
    if (viewMode === "day") {
      const d = new Date(`${selectedDay}T00:00:00`);
      if (Number.isNaN(d.getTime())) return selectedDay;
      return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }
    const ym = parseYearMonth(selectedMonth);
    if (!ym) return selectedMonth;
    const d = new Date(ym.year, ym.monthIndex, 1);
    return d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }, [viewMode, selectedDay, selectedMonth]);

  const { rangeFromIso, rangeToIso } = useMemo(() => {
    if (viewMode === "day") {
      return { rangeFromIso: selectedDay, rangeToIso: selectedDay };
    }
    const range = buildMonthRange(selectedMonth);
    if (!range) return { rangeFromIso: today, rangeToIso: today };
    return { rangeFromIso: range.fromIso, rangeToIso: range.toIso };
  }, [viewMode, selectedDay, selectedMonth, today]);

  const filteredRows: AttendanceRowUi[] = useMemo(() => {
    return records
      .map(recordToRow)
      .filter((r) => r.workDateIso >= rangeFromIso && r.workDateIso <= rangeToIso)
      .sort((a, b) => b.workDateIso.localeCompare(a.workDateIso));
  }, [records, rangeFromIso, rangeToIso]);

  const stats = useMemo(() => {
    let presentDays = 0;
    let lateArrivals = 0;
    let totalHours = 0;
    for (const r of filteredRows) {
      if (r.status === "Present") presentDays += 1;
      if (r.status === "Late") {
        presentDays += 1;
        lateArrivals += 1;
      }
      totalHours += r.hoursDecimal;
    }
    let leaveDays = 0;
    for (const l of leaveRequests) {
      leaveDays += leaveDaysInRange(l, rangeFromIso, rangeToIso);
    }
    return {
      presentDays,
      lateArrivals,
      leaveDays,
      totalHours,
    };
  }, [filteredRows, leaveRequests, rangeFromIso, rangeToIso]);

  const kpis = [
    { label: "Present Days", icon: "check", tone: "ic-green", value: String(stats.presentDays), sub: viewMode === "day" ? "Selected day" : "This month" },
    { label: "Late Arrivals", icon: "clock", tone: "ic-amber", value: String(stats.lateArrivals), sub: "After 9:30 AM" },
    { label: "Leave Days", icon: "cal", tone: "ic-blue", value: String(stats.leaveDays), sub: "Approved Leaves" },
    { label: "Total Hours", icon: "chart", tone: "", value: formatHoursLabel(stats.totalHours), sub: "Working Hours" },
  ];

  return (
    <>
      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val">{k.value}</div>
            <div className="k-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <section className="card flush" aria-labelledby="attendance-history-heading">
        <div className="ch">
          <h3 id="attendance-history-heading">Attendance History</h3>
          <p>{periodLabel}</p>
          <div className="r">
            <HvTabs
              label="Attendance period"
              value={viewMode}
              onChange={setViewMode}
              items={[["day", "Daily"], ["month", "Monthly"]] as const}
            />
            {viewMode === "day" ? (
              <input
                type="date"
                value={selectedDay}
                onChange={(e) => setSelectedDay(e.target.value)}
                className="input"
                aria-label="Select date"
              />
            ) : (
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="input"
                aria-label="Select month"
              />
            )}
          </div>
        </div>

        {err ? (
          <div className="info amber" role="alert" style={{ margin: "14px 20px 0" }}>
            <HvIcon name="alert" />{err}
          </div>
        ) : null}

        <div className="tw" style={{ marginTop: 14 }}>
          <table>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Check In</th>
                <th scope="col">Check Out</th>
                <th scope="col">Total Hours</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && filteredRows.length === 0 ? (
                <tr><td colSpan={5}><div className="empty"><HvIcon name="clock" />Loading attendance…</div></td></tr>
              ) : filteredRows.length === 0 ? (
                <tr><td colSpan={5}><div className="empty"><HvIcon name="cal" />No attendance records for {periodLabel}.</div></td></tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td className={kit.num}>{row.date}</td>
                    <td>{row.checkIn}</td>
                    <td>{row.checkOut}</td>
                    <td className={kit.num}>{row.totalHours}</td>
                    <td><span className={statusChipClass[row.status]}>{row.status}</span></td>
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

export type { AttendanceUiStatus };

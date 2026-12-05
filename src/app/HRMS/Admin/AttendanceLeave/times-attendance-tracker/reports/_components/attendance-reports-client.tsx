"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import type { AttendanceTrackerReportPayload } from "@/types/attendance-tracker-report";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { Empty, kit } from "@/features/hr-operations/hv-kit";
import rs from "./attendance-reports.module.css";

const PRESENT = "#4ADE80";
const LATE = "#FBBF24";
const ABSENT = "#EF4444";
const LEAVE_BLUE = "#3B82F6";

function defaultMonthRangeUtc(): { startDate: string; endDate: string } {
  const n = new Date();
  const y = n.getUTCFullYear();
  const m0 = n.getUTCMonth();
  const pad = (v: number) => String(v).padStart(2, "0");
  const startDate = `${y}-${pad(m0 + 1)}-01`;
  const last = new Date(Date.UTC(y, m0 + 1, 0));
  const endDate = `${y}-${pad(m0 + 1)}-${pad(last.getUTCDate())}`;
  return { startDate, endDate };
}

function formatRangeHeading(startDate: string, endDate: string): string {
  const parse = (s: string) => {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
    if (!m) return null;
    return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  };
  const a = parse(startDate);
  const b = parse(endDate);
  if (!a || !b) return `${startDate} – ${endDate}`;
  const f = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  const y = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "UTC" });
  return `${f.format(a)} – ${f.format(b)}, ${y.format(b)}`;
}

export function AttendanceReportsClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const fromUrl = useMemo(() => {
    const s = sp.get("startDate")?.trim().slice(0, 10);
    const e = sp.get("endDate")?.trim().slice(0, 10);
    if (s && e && /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(e) && s <= e) {
      return { startDate: s, endDate: e };
    }
    return null;
  }, [sp]);
  const fallback = useMemo(() => defaultMonthRangeUtc(), []);
  const [startDate, setStartDate] = useState(fromUrl?.startDate ?? fallback.startDate);
  const [endDate, setEndDate] = useState(fromUrl?.endDate ?? fallback.endDate);

  useEffect(() => {
    if (fromUrl) {
      setStartDate(fromUrl.startDate);
      setEndDate(fromUrl.endDate);
    }
  }, [fromUrl?.startDate, fromUrl?.endDate]);
  const [departmentId, setDepartmentId] = useState("");
  const [data, setData] = useState<AttendanceTrackerReportPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    p.set("startDate", startDate);
    p.set("endDate", endDate);
    if (departmentId) p.set("departmentId", departmentId);
    return p.toString();
  }, [startDate, endDate, departmentId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/attendance-tracker/reports?${queryString}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        setData(null);
        toast.error("Could not load report");
        return;
      }
      const json = (await res.json()) as AttendanceTrackerReportPayload;
      setData(json);
    } catch {
      setData(null);
      toast.error("Could not load report");
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  const openPdf = () => {
    window.location.assign(`/api/attendance-tracker/reports/pdf?${queryString}`);
  };

  const trendChartData = useMemo(() => {
    if (!data?.trend.length) return [];
    return data.trend.map((row) => ({
      ...row,
      label: row.date.slice(5),
    }));
  }, [data]);

  const donutData = useMemo(() => {
    if (!data) return [];
    return [
      { name: "Present", value: data.distribution.presentPct, color: PRESENT },
      { name: "Late", value: data.distribution.latePct, color: LATE },
      { name: "Leave early", value: data.distribution.leaveEarlyPct, color: LEAVE_BLUE },
      { name: "Absent", value: data.distribution.absentPct, color: ABSENT },
    ].filter((d) => d.value > 0);
  }, [data]);

  const delta = data?.kpis.averageAttendanceDeltaPct ?? 0;
  const deltaPositive = delta >= 0;

  return (
    <div className="hv" data-page="attendance">
      <div className="ph">
        <div>
          <h1>Time &amp; Attendance Tracker</h1>
          <p>Monitor employee attendance, track hours, and generate reports.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            onClick={() => router.push("/Admin/AttendanceLeave/times-attendance-tracker")}
            className="btn"
          >
            <HvIcon name="chev" className={rs.back} />
            Back
          </button>
          <button
            type="button"
            onClick={openPdf}
            className="btn primary"
          >
            <HvIcon name="chart" />
            Reports
          </button>
        </div>
      </div>

      <div className="kpis">
        <div className="card kpi lift">
          <div className="k-top">
            <span className="k-ico ic-blue"><HvIcon name="users" /></span>
            Total Employees
          </div>
          <div className="k-val">{loading ? "—" : data?.kpis.totalEmployeesFraction ?? "—"}</div>
          <div className="k-sub">{data?.kpis.totalEmployeesLabel ?? "Active Employees"}</div>
        </div>

        <div className="card kpi lift">
          <div className="k-top">
            <span className="k-ico ic-green"><HvIcon name="check" /></span>
            Average Attendance
          </div>
          <div className="k-val">{loading ? "—" : data ? <CountUp value={data.kpis.averageAttendancePct} decimals={Number.isInteger(data.kpis.averageAttendancePct) ? 0 : 1} suffix="%" /> : "—"}</div>
          <div className={`k-sub ${rs.delta} ${deltaPositive ? rs.up : rs.down}`}>
            <HvIcon name="arrowup" className={deltaPositive ? undefined : rs.flip} size={13} />
            {deltaPositive ? "+" : ""}
            {delta}% from last period
          </div>
        </div>

        <div className="card kpi lift">
          <div className="k-top">
            <span className="k-ico ic-amber"><HvIcon name="clock" /></span>
            Total Overtime
          </div>
          <div className="k-val">{loading ? "—" : data ? `${data.kpis.totalOvertimeHours}h` : "—"}</div>
          <div className="k-sub">This period</div>
        </div>
      </div>

      <section className="card flush">
        <div className="toolbar">
          <span className={rs.range}>
            <HvIcon name="cal" />
            <span className={rs.sr}>Date range</span>
            {formatRangeHeading(startDate, endDate)}
          </span>
          <input
            className="input"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
          />
          <span className={kit.muted}>–</span>
          <input
            className="input"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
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
          <div className={kit.right}>
            <button
              type="button"
              onClick={openPdf}
              className="btn"
            >
              <HvIcon name="download" />
              PDF Report
            </button>
          </div>
        </div>
      </section>

      <div className="grid g12">
        <section className="card s6">
          <div className="ch">
            <h3>Monthly Attendance Trend</h3>
          </div>
          {trendChartData.length ? (
            <div className={rs.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eeeaf6" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="#98a2b3" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} stroke="#98a2b3" />
                  <Tooltip
                    formatter={(value) => {
                      if (typeof value === "number" && !Number.isNaN(value)) return `${value}%`;
                      if (value == null) return "";
                      const n = Number(value);
                      return Number.isFinite(n) ? `${n}%` : String(value);
                    }}
                    labelFormatter={(_, p) => (p?.[0]?.payload?.date as string) ?? ""}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="presentPct" name="Present" stroke={PRESENT} strokeWidth={2} dot />
                  <Line type="monotone" dataKey="latePct" name="Late" stroke={LATE} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="absentPct" name="Absent + leave" stroke={ABSENT} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty icon="chart">No data for this range.</Empty>
          )}
        </section>

        <section className="card s6">
          <div className="ch">
            <h3>Attendance Status Distribution</h3>
          </div>
          {donutData.length ? (
            <div className={rs.chart}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={68}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, value }) => `${name} ${value}%`}
                  >
                    {donutData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#fff" strokeWidth={1} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => {
                      if (typeof value === "number" && !Number.isNaN(value)) return `${value}%`;
                      if (value == null) return "";
                      const n = Number(value);
                      return Number.isFinite(n) ? `${n}%` : String(value);
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <Empty icon="chart">No distribution data.</Empty>
          )}
        </section>
      </div>
    </div>
  );
}

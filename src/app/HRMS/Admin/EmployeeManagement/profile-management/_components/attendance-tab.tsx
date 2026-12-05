"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { useGrow } from "@/features/hv/primitives";

import pm from "./profile.module.css";
import { ProfileSummaryCard } from "./profile-summary";

import type { AttendancePeriod, AttendanceResponse } from "../_lib/attendance-types";
import { apiRowToProfileCard, buildBasicInfoFormFromApi, type ApiEmployeeProfileRow } from "../_lib/profile-from-api";

function Track({ percent }: { percent: number }) {
  const w = useGrow(Math.min(100, Math.max(0, percent)));
  return (
    <div className="track">
      <i style={{ width: `${w}%` }} />
    </div>
  );
}

export function AttendanceTab({
  employeeId,
  employeeRow,
  onEditPersonalDetails,
}: {
  employeeId: string;
  employeeRow: ApiEmployeeProfileRow;
  onEditPersonalDetails: () => void;
}) {
  const header = apiRowToProfileCard(employeeRow);
  const basic = useMemo(() => buildBasicInfoFormFromApi(employeeRow), [employeeRow]);

  const [period, setPeriod] = useState<AttendancePeriod>("yearly");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [data, setData] = useState<AttendanceResponse | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const q = new URLSearchParams({ period });
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/attendance?${q}`);
      if (!res.ok) {
        if (res.status === 404) {
          setErr("Employee not found.");
          setData(null);
          return;
        }
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const j = (await res.json()) as AttendanceResponse;
      setData(j);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load attendance");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId, period]);

  useEffect(() => {
    void load();
  }, [load]);

  const overview = data?.overview;
  const rate = overview?.attendanceRatePercent ?? 0;

  return (
    <>
      <ProfileSummaryCard emp={header} basic={basic} onEdit={onEditPersonalDetails} />

      {loading && !data ? (
        <div className="empty" role="status"><HvIcon name="clock" />Loading attendance…</div>
      ) : err ? (
        <div className="info" role="alert">
          <HvIcon name="alert" />
          {err}
        </div>
      ) : data ? (
        <>
          <section className="card">
            <div className="ch">
              <h3>Attendance Overview</h3>
              <p>{data.periodLabel}</p>
              <div className="r">
                <select
                  className="input"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as AttendancePeriod)}
                  style={{ height: 34, fontSize: 12, fontWeight: 600 }}
                  aria-label="Attendance period"
                >
                  <option value="yearly">Yearly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
            </div>

            <div className={pm.rate}>
              <div>
                <div className={pm.rateV}>
                  <b>{rate}%</b>
                  <small>Attendance rate</small>
                </div>
                <Track percent={rate} />
              </div>

              <div className="mini">
                <div>
                  <b style={{ color: "var(--green)" }}>{overview?.presentDays ?? 0}</b>
                  <small>Present Days</small>
                </div>
                <div>
                  <b style={{ color: "var(--red)" }}>{overview?.absentDays ?? 0}</b>
                  <small>Absent Days</small>
                </div>
                <div>
                  <b style={{ color: "var(--amber)" }}>{overview?.onLeaveDays ?? 0}</b>
                  <small>On Leave</small>
                </div>
                <div>
                  <b style={{ color: "var(--purple)" }}>{overview?.workingDaysInPeriod ?? 0}</b>
                  <small>Working Days</small>
                </div>
              </div>
            </div>

            <div className="sect" style={{ margin: "18px 0 12px" }}>Recent Activity</div>
            <div className="mini">
              <div>
                <small>Last Check-in</small>
                <b style={{ fontSize: 14 }}>{data.recentActivity.lastCheckIn ?? "—"}</b>
              </div>
              <div>
                <small>Last Check-out</small>
                <b style={{ fontSize: 14 }}>{data.recentActivity.lastCheckOut ?? "—"}</b>
              </div>
              <div>
                <small>Recent Leave</small>
                <b style={{ fontSize: 14 }}>{data.recentActivity.recentLeave ?? "—"}</b>
              </div>
            </div>
          </section>

          <section className="card">
            <div className="ch">
              <h3>Leave Summary</h3>
            </div>
            {data.leaveSummary.length === 0 ? (
              <div className="empty"><HvIcon name="cal" />No leave balances configured for this year.</div>
            ) : (
              <div className={pm.leaves}>
                {data.leaveSummary.map((lb) => {
                  const pct = lb.total > 0 ? Math.min(100, Math.round((lb.used / lb.total) * 100)) : 0;
                  return (
                    <div key={lb.label}>
                      <div className={pm.pl}>
                        <b>{lb.label}</b>
                        <span>
                          {lb.used}/{lb.total} days
                        </span>
                      </div>
                      <Track percent={pct} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      ) : null}
    </>
  );
}

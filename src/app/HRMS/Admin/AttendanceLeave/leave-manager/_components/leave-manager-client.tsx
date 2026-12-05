"use client";

// Leave manager (overview + calendar + who's on leave). No prototype page of its own: styled in the
// language of new screens/attendance.html. Data and API calls are unchanged.
import { useCallback, useEffect, useMemo, useState } from "react";

import type {
  LeaveManagerCalendarDay,
  LeaveManagerOnLeaveRow,
  LeaveManagerPayload,
} from "@/server/leave-manager/build-payload";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { Empty, PhotoAvatar, kit } from "@/features/hr-operations/hv-kit";
import lm from "./leave-manager.module.css";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function KpiCard({
  label,
  value,
  sub,
  icon,
  tone,
}: {
  label: string;
  value: number | null;
  sub: string;
  icon: string;
  tone: string;
}) {
  return (
    <div className="card kpi lift">
      <div className="k-top">
        <span className={`k-ico ${tone}`}><HvIcon name={icon} /></span>
        {label}
      </div>
      <div className="k-val">{value === null ? "—" : <CountUp value={value} decimals={Number.isInteger(value) ? 0 : 1} />}</div>
      <div className="k-sub">{sub}</div>
    </div>
  );
}

function formatDdMmYy(ymd: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ymd);
  if (!m) return ymd;
  return `${m[3]}-${m[2]}-${m[1].slice(2)}`;
}

export function LeaveManagerClient() {
  const now = useMemo(() => new Date(), []);
  const initialY = now.getUTCFullYear();
  const initialM = now.getUTCMonth() + 1;
  const [year, setYear] = useState(initialY);
  const [month1, setMonth1] = useState(initialM);
  const [data, setData] = useState<LeaveManagerPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const p = new URLSearchParams({ year: String(year), month: String(month1) });
      const res = await fetch(`/api/leave-manager?${p}`, { credentials: "include", cache: "no-store" });
      if (!res.ok) {
        setData(null);
        return;
      }
      setData((await res.json()) as LeaveManagerPayload);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [year, month1]);

  useEffect(() => {
    void load();
  }, [load]);

  const shiftMonth = (delta: number) => {
    const d = new Date(Date.UTC(year, month1 - 1 + delta, 1));
    setYear(d.getUTCFullYear());
    setMonth1(d.getUTCMonth() + 1);
  };

  const summary = data?.summary;
  const delta = summary?.daysTakenDeltaFromLastMonth ?? 0;
  const deltaStr =
    delta === 0 ? "Same as last month" : `${delta > 0 ? "+" : ""}${delta} from last month`;

  return (
    <div className="hv" data-page="attendance">
      <div className="ph">
        <div>
          <h1>Leave Overview</h1>
          <p>Track your leave balance and upcoming time off.</p>
        </div>
      </div>

      <div className="kpis">
        {summary ? (
          <>
            <KpiCard
              label="Days Taken"
              value={summary.daysTaken}
              sub={deltaStr}
              icon="cal"
              tone=""
            />
            <KpiCard
              label="Days Remaining"
              value={Math.round(summary.daysRemaining)}
              sub={summary.daysRemainingLabel}
              icon="clock"
              tone="ic-blue"
            />
            <KpiCard
              label="Upcoming Leaves"
              value={summary.upcomingLeavesCount}
              sub={
                summary.nextLeaveLabel
                  ? `Next : ${summary.nextLeaveLabel}`
                  : "No upcoming leaves"
              }
              icon="send"
              tone="ic-teal"
            />
            <KpiCard
              label="Pending Requests"
              value={summary.pendingRequestsCount}
              sub={
                summary.pendingRequestsCount === 1
                  ? "1 Awaiting Approval"
                  : `${summary.pendingRequestsCount} Awaiting Approval`
              }
              icon="alert"
              tone="ic-amber"
            />
          </>
        ) : (
          [1, 2, 3, 4].map((i) => (
            <KpiCard key={i} label="—" value={null} sub={loading ? "Loading…" : "—"} icon="cal" tone="" />
          ))
        )}
      </div>

      <section className="card">
        <div className="ch">
          <h3>Leave Calendar</h3>
          <div className="r">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="ibtn"
              aria-label="Previous month"
            >
              <HvIcon name="chev" className={lm.flip} />
            </button>
            <span className={lm.month}>
              {data?.calendarTitle ?? "—"}
            </span>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="ibtn"
              aria-label="Next month"
            >
              <HvIcon name="chev" />
            </button>
          </div>
          {(data?.legend ?? []).length ? (
            <p className={lm.legend} aria-label="Leave types">
              <b>Leave types</b>
              {(data?.legend ?? []).map((item) => (
                <span key={item.key} className="chip grey">
                  <span className={lm.sw} style={{ backgroundColor: item.colorHex }} />
                  {item.name}
                </span>
              ))}
            </p>
          ) : null}
        </div>

        <div className={`tw ${lm.calWrap}`}>
          <table className={lm.cal}>
            <thead>
              <tr>
                {WEEKDAYS.map((d) => (
                  <th key={d}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(data?.calendarWeeks ?? []).map((week, wi) => (
                <tr key={wi}>
                  {week.map((cell: LeaveManagerCalendarDay) => (
                    <td key={cell.date} className={cell.inMonth ? undefined : lm.out}>
                      <div className={`${lm.day} ${cell.isToday ? lm.today : ""}`}>
                        <span className={lm.dn}>
                          {cell.dayOfMonth ?? ""}
                        </span>
                        <div className={lm.evs}>
                          {cell.events.slice(0, 4).map((ev, i) => (
                            <span
                              key={`${cell.date}-${i}-${ev.label}`}
                              className={lm.ev}
                              style={{ backgroundColor: ev.colorHex }}
                              title={`${ev.leaveTypeName}: ${ev.label}`}
                            />
                          ))}
                          {cell.events.length > 4 ? (
                            <span className={lm.moreEv}>+{cell.events.length - 4}</span>
                          ) : null}
                        </div>
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card flush">
        <div className="ch">
          <h3>Who&apos;s on Leave today</h3>
        </div>
        <div className="tw" style={{ marginTop: 14 }}>
          <table style={{ minWidth: 720 }}>
            <thead>
              <tr>
                {["Employee Name", "Leave type", "Dates", "Duration", "Reason"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5}>
                    <Empty icon="clock">Loading…</Empty>
                  </td>
                </tr>
              ) : !data?.onLeaveToday.length ? (
                <tr>
                  <td colSpan={5}>
                    <Empty icon="cal">No approved leave today.</Empty>
                  </td>
                </tr>
              ) : (
                data.onLeaveToday.map((row: LeaveManagerOnLeaveRow) => (
                  <tr key={row.employeeId + row.startDate}>
                    <td>
                      <div className="who">
                        <PhotoAvatar name={row.employeeName} url={row.avatarUrl} />
                        <b>{row.employeeName}</b>
                      </div>
                    </td>
                    <td>
                      <span className={lm.type}>
                        <span className={lm.sw} style={{ backgroundColor: row.colorHex }} />
                        {row.leaveTypeName}
                      </span>
                    </td>
                    <td className={kit.num}>
                      {formatDdMmYy(row.startDate)} to {formatDdMmYy(row.endDate)}
                    </td>
                    <td className={kit.num}>{row.durationDays} Days</td>
                    <td className={kit.wrap}>{row.reason ?? "—"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

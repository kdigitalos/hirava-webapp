"use client";

import { useMemo } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import s from "../leaves.module.css";
import {
  leaveCalendarLegend,
  type CalendarLeaveMarker,
  type LeaveHistoryLeaveKind,
} from "../leave-history-data";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function buildMonthCells(year: number, monthIndex: number): (number | null)[] {
  const first = new Date(year, monthIndex, 1);
  const last = new Date(year, monthIndex + 1, 0);
  const daysInMonth = last.getDate();
  const startWeekday = first.getDay();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startWeekday; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  return cells;
}

function markersByDayMap(markers: CalendarLeaveMarker[]) {
  const m = new Map<number, LeaveHistoryLeaveKind[]>();
  for (const { day, kind } of markers) {
    const list = m.get(day) ?? [];
    list.push(kind);
    m.set(day, list);
  }
  return m;
}

export type LeaveMonthCalendarProps = {
  year: number;
  monthIndex: number;
  onPrev: () => void;
  onNext: () => void;
  /** Leave markers for this month (coloured bars under dates). */
  markers?: CalendarLeaveMarker[];
  className?: string;
};

export function LeaveMonthCalendar({
  year,
  monthIndex,
  onPrev,
  onNext,
  markers = [],
  className,
}: LeaveMonthCalendarProps) {
  const cells = useMemo(() => buildMonthCells(year, monthIndex), [year, monthIndex]);
  const byDay = useMemo(() => markersByDayMap(markers), [markers]);
  const title = `${MONTH_NAMES[monthIndex]}, ${year}`;

  return (
    <section className={`card ${s.cal} ${className ?? ""}`.trim()}>
      <div className="ch">
        <span className="sq"><HvIcon name="cal" /></span>
        <h3>{title}</h3>
        <div className="r">
          <button type="button" onClick={onPrev} className={`ibtn ${s.prev}`} aria-label="Previous month"><HvIcon name="chev" /></button>
          <button type="button" onClick={onNext} className="ibtn" aria-label="Next month"><HvIcon name="chev" /></button>
        </div>
      </div>

      <div className={s.week}>
        {WEEKDAYS.map((d) => (
          <div key={d}>{d}</div>
        ))}
      </div>

      <div className={s.days}>
        {cells.map((day, i) => {
          const kinds = day !== null ? (byDay.get(day) ?? []) : [];
          return (
            <div key={i} className={day === null ? `${s.day} ${s.blank}` : s.day}>
              {day !== null ? (
                <>
                  <span>{day}</span>
                  <div className={s.marks}>
                    {kinds.map((k, idx) => (
                      <span
                        key={`${day}-${k}-${idx}`}
                        className={s[k]}
                        title={leaveCalendarLegend.find((x) => x.kind === k)?.label}
                      />
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className={s.legendRow} role="list" aria-label="Leave type legend">
        <b>Legend</b>
        {leaveCalendarLegend.map((item) => (
          <span key={item.kind} className={s.type} role="listitem">
            <span className={`${s.dot} ${s[item.kind]}`} aria-hidden />
            {item.label}
          </span>
        ))}
      </div>
    </section>
  );
}

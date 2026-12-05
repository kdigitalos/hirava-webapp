"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { essBaseFromPathname, joinEssPath } from "@/lib/ess-base";
import { HvIcon } from "@/features/hv/HvIcon";
import { recordToRow, type AttendanceRowUi } from "../../../_lib/attendance-api";
export default function AttendanceRecordPage() {
  const { logId } = useParams<{ logId: string }>();
  const listHref = joinEssPath(essBaseFromPathname(usePathname()), "leaves-management");
  const [row, setRow] = useState<AttendanceRowUi | null>(null); const [error, setError] = useState("");
  useEffect(() => { let active = true;
    fetch(`/api/attendance-records/${encodeURIComponent(logId)}`, { cache: "no-store" }).then(async res => {
      const data = await res.json(); if (!res.ok) throw new Error(data.error || "Could not load attendance"); if (active) setRow(recordToRow(data));
    }).catch(e => { if (active) setError(e.message); }); return () => { active = false; };
  }, [logId]);
  return <div className="hv" data-page="self-service">
    <div className="ph">
      <div>
        <Link href={listHref} className="back">← Back to attendance</Link>
        <h1>Attendance record</h1>
        <p>Contact HR to review and correct this record. Self-service correction requests are not configured yet.</p>
      </div>
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {!row && !error && <div className="empty"><HvIcon name="clock" />Loading attendance...</div>}
    {row && <dl className="kpis">{([["Date", row.date, "cal"], ["Check in", row.checkIn, "clock"], ["Check out", row.checkOut, "logout"], ["Recorded hours", row.totalHours, "chart"]] as const).map(([label, value, icon]) => <div key={label} className="card kpi lift"><dt className="k-top"><span className="k-ico"><HvIcon name={icon} /></span>{label}</dt><dd className="k-val" style={{ fontSize: 20 }}>{value}</dd></div>)}</dl>}
  </div>;
}

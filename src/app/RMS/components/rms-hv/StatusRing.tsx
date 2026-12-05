"use client";

import { useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp, Ring } from "@/features/hv/primitives";

type Status = { name: string; value: number; color?: string };
const PALETTE = ["var(--ac,#7c3aed)", "#f97066", "var(--ac-end,#5164f3)", "var(--ac-light,#a78bfa)", "#cbd5e1", "#fbbf24", "var(--ac-lighter,#c4b5fd)"];

/**
 * Prototype ring + clickable legend. Same behaviour as the old pie chart: each legend entry hides/shows its status,
 * and loading / error / empty states show a one-line message.
 */
export default function StatusRing({ data, loading, error, unit }: { data: Status[]; loading?: boolean; error?: boolean; unit: string }) {
  const [hidden, setHidden] = useState<string[]>([]);
  const values = data.map((item, i) => ({ ...item, value: Number.isFinite(item.value) ? Math.max(0, item.value) : 0, color: item.color || PALETTE[i % PALETTE.length]! }));
  const total = values.reduce((s, v) => s + v.value, 0);
  const visibleTotal = values.reduce((s, v) => s + (hidden.includes(v.name) ? 0 : v.value), 0);
  const message = loading ? "Loading chart…" : error ? "Could not load chart data." : !total ? "No data for this period." : !visibleTotal ? "Select a status to show its data." : "";
  const segments: [number, string][] = visibleTotal ? values.filter((v) => !hidden.includes(v.name) && v.value > 0).map((v) => [(v.value / visibleTotal) * 100, v.color]) : [];
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
      {message
        ? <div className="empty" role="status" style={{ flex: "1 1 140px" }}><HvIcon name={error ? "alert" : "chart"} />{message}</div>
        : <Ring size={130} stroke={18} segments={segments}><b><CountUp value={visibleTotal} /></b><small>{unit}</small></Ring>}
      <div className="pie-legend legend" style={{ gap: 2, flex: "1 1 140px" }} aria-label="Chart statuses">
        {values.map((v) => (
          <button key={v.name} type="button" className={hidden.includes(v.name) ? "offl" : undefined} aria-pressed={!hidden.includes(v.name)} disabled={loading || error}
            onClick={() => setHidden((cur) => (cur.includes(v.name) ? cur.filter((n) => n !== v.name) : [...cur, v.name]))}>
            <i style={{ background: v.color }} />{v.name}<b>{v.value}</b>
          </button>
        ))}
      </div>
    </div>
  );
}

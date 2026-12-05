"use client";

import { useId } from "react";

/** Prototype area line chart (Job Statistics / Hiring Trends). Hover a point for its value. */
export default function LineChart({ values, labels, tip, height = 210 }: {
  values: number[];
  labels: string[];
  tip: (index: number) => string;
  height?: number;
}) {
  const id = useId().replace(/:/g, "");
  const W = 600, H = 180;
  const max = Math.max(1, ...values) * 1.15;
  const step = W / Math.max(1, values.length - 1);
  const pts = values.map((v, i) => [values.length === 1 ? W / 2 : i * step, H - 12 - (v / max) * (H - 30)] as const);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
  return (
    <>
      <svg className="line-chart" viewBox={`0 0 ${W} 190`} style={{ width: "100%", height }} role="img" aria-label={labels.map((l, i) => `${l}: ${values[i] ?? 0}`).join(", ")}>
        <defs><linearGradient id={`lg${id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--ac,#7c3aed)" stopOpacity=".22" /><stop offset="1" stopColor="var(--ac,#7c3aed)" stopOpacity="0" /></linearGradient></defs>
        <g stroke="#f1eef8">{[40, 80, 120, 160].map((y) => <line key={y} x1="0" x2={W} y1={y} y2={y} />)}</g>
        {pts.length > 0 && <path d={`${d} L${pts[pts.length - 1]![0]} 190 L${pts[0]![0]} 190Z`} fill={`url(#lg${id})`} />}
        {pts.length > 0 && <path className="ln" d={d} fill="none" stroke="var(--ac,#7c3aed)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="4" fill="#fff" stroke="var(--ac,#7c3aed)" strokeWidth="2" style={{ cursor: "pointer" }}><title>{tip(i)}</title></circle>)}
      </svg>
      <div className="months" style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, color: "var(--muted)", fontWeight: 600, gap: 4 }}>
        {/* Long ranges (e.g. daily points) keep every point but only label about twelve of them. */}
        {labels.map((l, i) => <span key={`${l}-${i}`}>{i % Math.ceil(labels.length / 12) === 0 ? l : ""}</span>)}
      </div>
    </>
  );
}

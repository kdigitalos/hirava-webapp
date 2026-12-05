"use client";

import { useGrow } from "@/features/hv/primitives";

import type { DesignationBar } from "./mock-data";

function Track({ percent }: { percent: number }) {
  const w = useGrow(Math.max(0, Math.min(100, percent)));
  return <div className="track"><i style={{ width: `${w}%` }} /></div>;
}

export function DesignationBars({ bars }: { bars: DesignationBar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <section className="card s6">
      <div className="ch">
        <h3>Designation Levels Overview</h3>
        <p>Employee distribution by seniority</p>
      </div>
      <div>
        {bars.map((bar) => (
          <div key={bar.label} className="hbar">
            <span>{bar.label}</span>
            <Track percent={(bar.value / max) * 100} />
            <b>{bar.value}</b>
          </div>
        ))}
      </div>
    </section>
  );
}

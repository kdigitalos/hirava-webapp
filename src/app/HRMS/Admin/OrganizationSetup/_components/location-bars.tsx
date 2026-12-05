"use client";

import { Bar } from "@/features/hv/primitives";

import type { LocationBar } from "./mock-data";

export function LocationBars({ bars }: { bars: LocationBar[] }) {
  const max = Math.max(1, ...bars.map((b) => b.value));

  return (
    <section className="card s6">
      <div className="ch">
        <h3>Location Distribution</h3>
        <p>Employees by office location</p>
      </div>
      <div className="bars">
        {bars.map((bar) => (
          <div key={bar.label} className="bc">
            <b style={{ fontSize: 12 }}>{bar.value}</b>
            <Bar percent={(bar.value / max) * 85} title={`${bar.label}: ${bar.value}`} />
            <small>{bar.label}</small>
          </div>
        ))}
      </div>
    </section>
  );
}

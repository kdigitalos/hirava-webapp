"use client";

import { Ring, RING_COLOURS } from "@/features/hv/primitives";

import type { DepartmentSlice } from "./mock-data";

export function DepartmentDonut({ slices }: { slices: DepartmentSlice[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  const colour = (i: number) => RING_COLOURS[i % RING_COLOURS.length]!;
  const segments: [number, string][] = slices.map((slice, i) => [(slice.value / total) * 100, colour(i)]);

  return (
    <section className="card s6">
      <div className="ch">
        <h3>Department Distribution</h3>
        <p>Employees by department</p>
      </div>
      <div style={{ display: "flex", gap: 22, alignItems: "center", flexWrap: "wrap" }}>
        <Ring size={168} stroke={26} segments={segments} />
        <div className="legend" style={{ minWidth: 180 }}>
          {slices.map((slice, i) => (
            <div key={slice.label}>
              <i style={{ background: colour(i) }} />
              {slice.label}
              <b>{slice.value}</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

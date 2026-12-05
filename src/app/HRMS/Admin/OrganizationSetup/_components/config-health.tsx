import { HvIcon } from "@/features/hv/HvIcon";

import type { HealthItem } from "./mock-data";

export function ConfigHealth({ items }: { items: HealthItem[] }) {
  return (
    <section className="card s6">
      <div className="ch"><h3>Organization Configuration Health</h3></div>
      <div className="list">
        {items.map((item) => (
          <div key={item.label} className="li">
            <span className={`sq ${item.status === "ok" ? "ic-green" : "ic-amber"}`} style={{ width: 32, height: 32, borderRadius: 10 }}>
              <HvIcon name={item.status === "ok" ? "check" : "alert"} />
            </span>
            <div className="t"><b style={{ fontWeight: 500, whiteSpace: "normal" }}>{item.label}</b></div>
            {item.highlight ? <span className="chip red">{item.highlight}</span> : null}
          </div>
        ))}
      </div>
    </section>
  );
}

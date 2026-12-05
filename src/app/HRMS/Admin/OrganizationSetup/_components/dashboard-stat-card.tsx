import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import type { Stat } from "./mock-data";

// Prototype KPI tile (`card kpi lift`); icon and tone chosen per stat key.
const STAT_ICON: Record<string, [icon: string, tone: string]> = {
  bu: ["building", "ic-blue"],
  dep: ["users", "ic-green"],
  loc: ["pin", "ic-amber"],
  dl: ["brief", "ic-red"],
  cc: ["wallet", "ic-teal"],
  asn: ["trend", ""],
};

/** Counts up plain numbers ("24", "94%"); anything else is shown as sent by the API. */
function StatValue({ value }: { value: string }) {
  const m = /^(\d+(?:\.(\d+))?)(%?)$/.exec(value.trim());
  if (!m) return <>{value}</>;
  return <CountUp value={Number(m[1])} decimals={m[2]?.length ?? 0} suffix={m[3]} />;
}

export function DashboardStatCard({ stat }: { stat: Stat }) {
  const [icon, tone] = STAT_ICON[stat.key] ?? ["building", ""];
  return (
    <div className="card kpi lift">
      <div className="k-top">
        <span className={`k-ico ${tone}`.trim()}><HvIcon name={icon} /></span>
        {stat.label}
      </div>
      <div className="k-val"><StatValue value={stat.value} /></div>
    </div>
  );
}

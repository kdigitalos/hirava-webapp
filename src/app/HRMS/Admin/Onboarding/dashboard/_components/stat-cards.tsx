import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { STAT_DEFS } from "./dashboard-mock-data";
import type { StatKey } from "./dashboard-types";

/** Prototype icon + tone per KPI (new screens/onboarding.html). */
const KPI_LOOK: Record<StatKey, { icon: string; tone: string }> = {
  activeGroups: { icon: "users", tone: "" },
  candidatesInProgress: { icon: "userplus", tone: "ic-blue" },
  openOffboardingCases: { icon: "door", tone: "ic-amber" },
  tasksOverdue: { icon: "alert", tone: "ic-red" },
  employeesInProbation: { icon: "shield", tone: "ic-teal" },
};

export function StatCards({ values }: { values: Record<StatKey, number> | null }) {
  return (
    <div className="kpis">
      {STAT_DEFS.map((s) => {
        const v = values?.[s.key];
        return (
          <div key={s.key} className="card kpi lift">
            <div className="k-top">
              <span className={`k-ico ${KPI_LOOK[s.key].tone}`.trim()}><HvIcon name={KPI_LOOK[s.key].icon} /></span>
              {s.label}
            </div>
            <div className="k-val" style={v == null ? { fontSize: 16 } : undefined}>
              {v == null ? "Not available" : <CountUp value={v} />}
            </div>
          </div>
        );
      })}
    </div>
  );
}

import { HvIcon } from "@/features/hv/HvIcon";

import s from "../../_components/onboarding.module.css";
import { FILTER_OPTIONS } from "./dashboard-mock-data";
import type { DashboardFilters } from "./dashboard-types";

export function FiltersBar({
  filters,
  onChange,
}: {
  filters: DashboardFilters;
  onChange: (next: DashboardFilters) => void;
}) {
  return (
    <section className="card flush" style={{ overflow: "visible" }}>
      <div className="toolbar">
        <span className="chip" style={{ padding: "7px 12px", gap: 6 }}><HvIcon name="filter" />Filters</span>
        {FILTER_OPTIONS.map((filter) => (
          <label key={filter.key} className={s.lbl}>
            <span>{filter.label}</span>
            <select
              className="input"
              value={filters[filter.key]}
              onChange={(e) => onChange({ ...filters, [filter.key]: e.target.value })}
            >
              {filter.options.map((opt) => (
                <option key={opt.value || "all"} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
    </section>
  );
}

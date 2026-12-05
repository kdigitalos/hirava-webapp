"use client";

import { useEffect, useState } from "react";

/** Real organization lists for dropdowns: departments, job titles, branches, active employees and onboarding templates. */
export type OrgOptions = { departments: string[]; roles: string[]; locations: string[]; managers: string[]; templates: string[]; loaded: boolean };

const empty: OrgOptions = { departments: [], roles: [], locations: [], managers: [], templates: [], loaded: false };

async function list(path: string): Promise<Record<string, unknown>[]> {
  try {
    const response = await fetch(path, { cache: "no-store", credentials: "include" });
    if (!response.ok) return [];
    const value = await response.json();
    if (Array.isArray(value)) return value;
    // Branches come wrapped with statistics.
    return Array.isArray(value?.branches) ? value.branches : [];
  } catch {
    return [];
  }
}

const names = (rows: Record<string, unknown>[], pick: (row: Record<string, unknown>) => unknown) =>
  [...new Set(rows.map(pick).filter((v): v is string => typeof v === "string" && v.trim().length > 0).map(v => v.trim()))].sort((a, b) => a.localeCompare(b));

export function useOrgOptions(): OrgOptions {
  const [options, setOptions] = useState<OrgOptions>(empty);
  useEffect(() => {
    let active = true;
    Promise.all([list("/api/departments"), list("/api/job-titles"), list("/api/branches"), list("/api/employees"), list("/api/onboarding-templates")])
      .then(([departments, roles, branches, employees, templates]) => {
        if (!active) return;
        setOptions({
          departments: names(departments, row => row.name),
          roles: names(roles, row => row.name),
          locations: names(branches.filter(row => row.isActive !== false), row => row.name),
          managers: names(employees.filter(row => row.status !== "TERMINATED"), row => `${row.firstName ?? ""} ${row.lastName ?? ""}`),
          templates: names(templates, row => row.name),
          loaded: true,
        });
      });
    return () => { active = false; };
  }, []);
  return options;
}

/** Options for a select, keeping a stored value that is no longer in the list so existing records still show it. */
export function withCurrent(values: string[], current: string | null | undefined): string[] {
  return current && !values.includes(current) ? [current, ...values] : values;
}

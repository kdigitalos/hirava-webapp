"use client";

import { useEffect, useState } from "react";

type Named = { name?: string; isActive?: boolean };

/** Sorted, unique names from an Organisation Setup list endpoint. */
function useOrgNames(path: string, pick: (body: unknown) => Named[] = body => (Array.isArray(body) ? body : [])): string[] {
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    fetch(path, { cache: "no-store" })
      .then(response => (response.ok ? response.json() : []))
      .then(body => {
        const rows = pick(body).filter(row => row.isActive !== false);
        if (active) setNames([...new Set(rows.map(row => row.name ?? "").filter(Boolean))].sort((a, b) => a.localeCompare(b)));
      })
      .catch(() => { if (active) setNames([]); });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path]);
  return names;
}

/** The company's own department names (Organisation Setup), for filters and pickers. */
export function useDepartmentNames(): string[] {
  return useOrgNames("/api/departments");
}

/** The company's job titles (designations). */
export function useJobTitleNames(): string[] {
  return useOrgNames("/api/job-titles");
}

/** The company's active branch names. */
export function useBranchNames(): string[] {
  return useOrgNames("/api/branches", body => (body as { branches?: Named[] })?.branches ?? []);
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

export function OnboardingGroupsFiltersForm({
  query,
  selectedStatus,
  selectedRole,
  roleOptions,
  statusOptions,
}: {
  query: string;
  selectedStatus: string;
  selectedRole: string;
  roleOptions: string[];
  statusOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [q, setQ] = useState(query);
  const [status, setStatus] = useState(selectedStatus);
  const [role, setRole] = useState(selectedRole);

  useEffect(() => setQ(query), [query]);
  useEffect(() => setStatus(selectedStatus), [selectedStatus]);
  useEffect(() => setRole(selectedRole), [selectedRole]);

  function applyFilters(nextQ: string, nextStatus: string, nextRole: string) {
    const params = new URLSearchParams();
    if (nextQ) params.set("q", nextQ);
    if (nextStatus) params.set("status", nextStatus);
    if (nextRole) params.set("role", nextRole);
    const qs = params.toString();
    const base = pathname || "/Admin/Onboarding/groups";
    router.push(qs ? `${base}?${qs}` : base, { scroll: false });
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    applyFilters(q.trim(), status, role);
  }

  function handleStatusChange(e: ChangeEvent<HTMLSelectElement>) {
    const next = e.currentTarget.value;
    setStatus(next);
    applyFilters(q.trim(), next, role);
  }

  function handleRoleChange(e: ChangeEvent<HTMLSelectElement>) {
    const next = e.currentTarget.value;
    setRole(next);
    applyFilters(q.trim(), status, next);
  }

  function handleClear() {
    setQ("");
    setStatus("");
    setRole("");
    const base = pathname || "/Admin/Onboarding/groups";
    router.push(base, { scroll: false });
  }

  const hasActiveFilter = Boolean(q.trim() || status || role);

  return (
    <form method="get" onSubmit={handleSubmit} className="toolbar">
      <div className="in-ico" style={{ flex: "1 1 220px", maxWidth: 320 }}>
        <HvIcon name="search" />
        <input
          name="q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search Groups.."
          className="input"
          style={{ width: "100%" }}
          aria-label="Search groups by name"
        />
      </div>
      <select name="status" className="input" aria-label="Filter by status" value={status} onChange={handleStatusChange}>
        {statusOptions.map((opt) => (
          <option key={opt.value || "all-status"} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <select name="role" className="input" aria-label="Filter by role" value={role} onChange={handleRoleChange}>
        <option value="">All Roles</option>
        {roleOptions.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>
      {hasActiveFilter ? (
        <button type="button" onClick={handleClear} className="btn sm">
          <HvIcon name="x" />
          Clear
        </button>
      ) : null}
      <button type="submit" className="sr-only">
        Apply search and filters
      </button>
    </form>
  );
}

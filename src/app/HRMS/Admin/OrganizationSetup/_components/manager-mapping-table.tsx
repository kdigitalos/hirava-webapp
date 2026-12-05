"use client";

import { useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { Empty, kit } from "@/features/hr-operations/hv-kit";

import type { ManagerMappingRow, ManagerOption } from "./manager-mapping-types";

type Props = {
  rows: ManagerMappingRow[];
  managers: ManagerOption[];
  loading: boolean;
  onAssign: (employeeId: string, managerId: string | null) => void | Promise<void>;
  bulkManagerId: string;
  onBulkManagerIdChange: (v: string) => void;
  onBulkApply: (selectedIds: string[]) => void | Promise<void>;
  bulkBusy: boolean;
};

export function ManagerMappingTable({
  rows,
  managers,
  loading,
  onAssign,
  bulkManagerId,
  onBulkManagerIdChange,
  onBulkApply,
  bulkBusy,
}: Props) {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState<string>("All Departments");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const departments = useMemo(() => {
    const unique = Array.from(new Set(rows.map((r) => r.department)));
    return ["All Departments", ...unique];
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchDept = department === "All Departments" || row.department === department;
      const matchSearch =
        !q ||
        row.name.toLowerCase().includes(q) ||
        (row.email ?? "").toLowerCase().includes(q) ||
        row.department.toLowerCase().includes(q) ||
        row.designation.toLowerCase().includes(q);
      return matchDept && matchSearch;
    });
  }, [rows, search, department]);

  const allVisibleChecked = filtered.length > 0 && filtered.every((r) => selected.has(r.id));

  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allVisibleChecked) {
        filtered.forEach((r) => next.delete(r.id));
      } else {
        filtered.forEach((r) => next.add(r.id));
      }
      return next;
    });
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <section className="card flush">
      <div className="toolbar">
        <div className="in-ico" style={{ flex: "1 1 260px", minWidth: 200 }}>
          <HvIcon name="search" />
          <input
            className="input"
            style={{ width: "100%" }}
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, department or designation…"
            aria-label="Search employees"
          />
        </div>
        <select className="input" value={department} onChange={(e) => setDepartment(e.target.value)} aria-label="Department">
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <span className={kit.right} />
        <label className={kit.muted} htmlFor="mm-bulk" style={{ fontWeight: 600 }}>Bulk assign</label>
        <select
          id="mm-bulk"
          className="input"
          style={{ maxWidth: 240 }}
          value={bulkManagerId}
          onChange={(e) => onBulkManagerIdChange(e.target.value)}
          disabled={bulkBusy}
        >
          <option value="">— Select action —</option>
          <option value="__clear__">Clear manager (unassign)</option>
          {managers.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="btn primary"
          disabled={bulkBusy || selected.size === 0 || bulkManagerId === ""}
          title={
            selected.size === 0
              ? "Tick one or more employee rows first"
              : bulkManagerId === ""
                ? "Choose a bulk action above"
                : undefined
          }
          onClick={() => {
            void onBulkApply([...selected]);
          }}
        >
          <HvIcon name="check" />
          {bulkBusy
            ? "Applying…"
            : `Apply to selected${selected.size > 0 ? ` (${selected.size})` : ""}`}
        </button>
      </div>

      {loading ? (
        <div style={{ padding: "0 20px 20px" }}><Empty icon="clock">Loading employees…</Empty></div>
      ) : (
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th style={{ width: 44 }}>
                  <input type="checkbox" className="chk" checked={allVisibleChecked} onChange={toggleAll} aria-label="Select all visible employees" />
                </th>
                <th>Employee Name</th>
                <th>Email</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Current Manager</th>
                <th>Assign Manager</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <input type="checkbox" className="chk" checked={selected.has(row.id)} onChange={() => toggleOne(row.id)} aria-label={`Select ${row.name}`} />
                  </td>
                  <td><div className="who"><Avatar name={row.name} size="xs" /><b>{row.name}</b></div></td>
                  <td>{row.email ?? "—"}</td>
                  <td><span className="tag">{row.department}</span></td>
                  <td>{row.designation}</td>
                  <td>
                    {row.currentManager ? row.currentManager : <span className="chip amber dot">Not Assigned</span>}
                  </td>
                  <td>
                    <select
                      className="input"
                      style={{ minWidth: 220, height: 34, fontSize: 12 }}
                      value={row.assignedManager ?? ""}
                      onChange={(e) => void onAssign(row.id, e.target.value || null)}
                      aria-label={`Assign manager for ${row.name}`}
                    >
                      <option value="">— No manager —</option>
                      {managers.filter((m) => m.id !== row.id).map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 ? (
            <div style={{ padding: "14px 20px 20px" }}><Empty icon="search">No employees match the current filters.</Empty></div>
          ) : null}
        </div>
      )}
    </section>
  );
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

import {
  DepartmentFormModal,
  type DepartmentFormInitial,
  type EmployeeOption,
} from "./department-form-modal";
import { DesignationFormModal, type DesignationFormInitial } from "./designation-form-modal";
import css from "./department-directory.module.css";

type DesignationRow = {
  id: string;
  title: string;
  hierarchyLevel: string;
  description: string;
  employees: number;
};

type DepartmentRow = {
  id: string;
  name: string;
  code: string;
  description: string;
  employees: number;
  departmentHeadEmployeeId: string | null;
  departmentHead: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
  } | null;
  designations: DesignationRow[];
};

function subtitleFromDescription(text: string, max = 72): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (!t) return "—";
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`;
}

export function DepartmentDirectory() {
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [employeeOptions, setEmployeeOptions] = useState<EmployeeOption[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [deptModal, setDeptModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    initial: DepartmentFormInitial | null;
  }>({ open: false, mode: "create", initial: null });
  const [desigModal, setDesigModal] = useState<{
    open: boolean;
    mode: "create" | "edit";
    departmentId: string;
    initial: DesignationFormInitial | null;
  }>({ open: false, mode: "create", departmentId: "", initial: null });
  const [deletingDeptId, setDeletingDeptId] = useState<string | null>(null);
  const [deletingDesigId, setDeletingDesigId] = useState<string | null>(null);

  const loadEmployees = useCallback(async () => {
    try {
      const res = await fetch("/api/employees", { credentials: "include", cache: "no-store" });
      const text = await res.text();
      let data: unknown = [];
      try {
        data = text ? JSON.parse(text) : [];
      } catch {
        return;
      }
      if (!res.ok || !Array.isArray(data)) return;
      const list = (data as { id: string; firstName: string; lastName: string; employeeCode: string }[]).map(
        (e) => ({
          id: e.id,
          firstName: e.firstName,
          lastName: e.lastName,
          employeeCode: e.employeeCode,
        }),
      );
      list.sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
      setEmployeeOptions(list);
    } catch {
      /* toast on department load is enough */
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/departments", { credentials: "include", cache: "no-store" });
      const text = await res.text();
      let data: unknown = [];
      try {
        data = text ? JSON.parse(text) : [];
      } catch {
        throw new Error(text?.slice(0, 200) || `Failed (${res.status})`);
      }
      if (!res.ok) {
        const err =
          typeof data === "object" && data && "error" in data ? String((data as { error: string }).error) : "";
        throw new Error(err || `Failed (${res.status})`);
      }
      const list = Array.isArray(data) ? (data as DepartmentRow[]) : [];
      setDepartments(list);
      setSelectedId((prev) => {
        if (prev && list.some((d) => d.id === prev)) return prev;
        return list[0]?.id ?? "";
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load departments");
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  const selected = departments.find((d) => d.id === selectedId) ?? departments[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return departments;
    return departments.filter(
      (d) => d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q),
    );
  }, [search, departments]);

  const formEmployees = useMemo(() => {
    const m = new Map(employeeOptions.map((e) => [e.id, e]));
    if (deptModal.mode === "edit" && deptModal.initial) {
      const d = departments.find((x) => x.id === deptModal.initial?.id);
      if (d?.departmentHead && !m.has(d.departmentHead.id)) {
        m.set(d.departmentHead.id, {
          id: d.departmentHead.id,
          firstName: d.departmentHead.firstName,
          lastName: d.departmentHead.lastName,
          employeeCode: d.departmentHead.employeeCode,
        });
      }
    }
    return [...m.values()].sort((a, b) => a.lastName.localeCompare(b.lastName));
  }, [employeeOptions, departments, deptModal]);

  const openAddDepartment = () => {
    setDeptModal({ open: true, mode: "create", initial: null });
  };

  const openEditDepartment = (d: DepartmentRow) => {
    setDeptModal({
      open: true,
      mode: "edit",
      initial: {
        id: d.id,
        name: d.name,
        code: d.code,
        description: d.description,
        departmentHeadEmployeeId: d.departmentHeadEmployeeId ?? d.departmentHead?.id ?? "",
      },
    });
  };

  const deleteDepartment = async (d: DepartmentRow) => {
    if (
      !window.confirm(
        `Delete department "${d.name}"? Designations under it will be removed. Employees will lose this department link where applicable.`,
      )
    ) {
      return;
    }
    setDeletingDeptId(d.id);
    try {
      const res = await fetch(`/api/departments/${d.id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) {
        const t = await res.text();
        let err = `Failed (${res.status})`;
        try {
          const j = t ? (JSON.parse(t) as { error?: string }) : {};
          if (typeof j.error === "string") err = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(err);
      }
      toast.success("Department deleted successfully");
      if (selectedId === d.id) setSelectedId("");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingDeptId(null);
    }
  };

  const openAddDesignation = () => {
    if (!selected) {
      toast.error("Add or select a department first.");
      return;
    }
    setDesigModal({
      open: true,
      mode: "create",
      departmentId: selected.id,
      initial: null,
    });
  };

  const openEditDesignation = (designation: DesignationRow) => {
    if (!selected) return;
    setDesigModal({
      open: true,
      mode: "edit",
      departmentId: selected.id,
      initial: {
        id: designation.id,
        title: designation.title,
        hierarchyLevel: designation.hierarchyLevel,
        description: designation.description,
      },
    });
  };

  const deleteDesignation = async (designation: DesignationRow) => {
    if (!window.confirm(`Delete designation "${designation.title}"?`)) return;
    setDeletingDesigId(designation.id);
    try {
      const res = await fetch(`/api/designations/${designation.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok && res.status !== 204) {
        const t = await res.text();
        let err = `Failed (${res.status})`;
        try {
          const j = t ? (JSON.parse(t) as { error?: string }) : {};
          if (typeof j.error === "string") err = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(err);
      }
      toast.success("Designation deleted successfully");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setDeletingDesigId(null);
    }
  };

  const headLabel = (d: DepartmentRow) => {
    if (d.departmentHead) {
      return `${d.departmentHead.firstName} ${d.departmentHead.lastName}`.trim();
    }
    return "—";
  };

  return (
    <>
      <div className="ph">
        <div>
          <nav className="crumb" aria-label="Breadcrumb">
            <Link href="/Admin/OrganizationSetup/dashboard">Organization Setup</Link> / <b>Departments &amp; Designations</b>
          </nav>
          <h1>Departments &amp; Designations</h1>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={openAddDepartment} aria-label="Add department">
            <HvIcon name="plus" />
            Add Department
          </button>
        </div>
      </div>

      <section className="card flush">
        <div className="ch">
          <h3>Departments</h3>
        </div>
        <div className="toolbar">
          <div className="in-ico" style={{ flex: 1, minWidth: 220 }}>
            <HvIcon name="search" />
            <input
              type="text"
              className="input"
              style={{ width: "100%" }}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search departments....."
              aria-label="Search departments"
            />
          </div>
        </div>
        <div className="tw" style={{ maxHeight: 420 }}>
          <table>
            <thead>
              <tr>
                <th>Department</th>
                <th>Employees</th>
                <th>Roles</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4}>
                    <div className="empty"><HvIcon name="clock" />Loading departments…</div>
                  </td>
                </tr>
              ) : (
                filtered.map((dept) => (
                  <DepartmentRowView
                    key={dept.id}
                    department={dept}
                    active={selected?.id === dept.id}
                    busy={deletingDeptId === dept.id}
                    onSelect={() => setSelectedId(dept.id)}
                    onEdit={() => openEditDepartment(dept)}
                    onDelete={() => void deleteDepartment(dept)}
                    headLabel={headLabel(dept)}
                  />
                ))
              )}
              {!loading && filtered.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    <div className="empty">
                      <HvIcon name="building" />
                      {departments.length === 0
                        ? "No departments yet. Use + to add one."
                        : `No departments match "${search}".`}
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="ch">
          <h3>{selected ? `${selected.name} - Designations` : "Designations"}</h3>
          <p>{selected?.description?.trim() ? selected.description : "Select a department to see designations"}</p>
          <div className="r">
            <button type="button" className="btn primary sm" onClick={openAddDesignation} disabled={!selected}>
              <HvIcon name="plus" />
              Add Designation
            </button>
          </div>
        </div>

        {(selected?.designations?.length ?? 0) > 0 ? (
          <div className={css.tiles}>
            {(selected?.designations ?? []).map((designation, idx) => (
              <DesignationCard
                key={designation.id}
                designation={designation}
                number={idx + 1}
                busy={deletingDesigId === designation.id}
                onEdit={() => openEditDesignation(designation)}
                onDelete={() => void deleteDesignation(designation)}
              />
            ))}
          </div>
        ) : null}
        {selected && (selected.designations?.length ?? 0) === 0 ? (
          <div className="empty"><HvIcon name="brief" />No designations yet. Use Add Designation to create one.</div>
        ) : null}
      </section>

      <DepartmentFormModal
        mode={deptModal.mode}
        open={deptModal.open}
        onClose={() => setDeptModal((s) => ({ ...s, open: false }))}
        onSaved={() => void load()}
        initial={deptModal.initial}
        employees={formEmployees}
      />

      <DesignationFormModal
        mode={desigModal.mode}
        open={desigModal.open}
        onClose={() => setDesigModal((s) => ({ ...s, open: false }))}
        onSaved={() => void load()}
        departmentId={desigModal.departmentId}
        initial={desigModal.initial}
      />
    </>
  );
}

function DepartmentRowView({
  department,
  active,
  busy,
  onSelect,
  onEdit,
  onDelete,
}: {
  department: DepartmentRow;
  active: boolean;
  busy: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onDelete: () => void;
  headLabel: string;
}) {
  return (
    <tr className={`${css.row}${active ? " on" : ""}`} onClick={onSelect}>
      <td>
        <button type="button" onClick={onSelect} className={css.pick}>
          <span className="sq" style={{ width: 32, height: 32, borderRadius: 10 }}><HvIcon name="building" /></span>
          <span className="who">
            <span>
              <b>{department.name}</b>
              <small>{department.code || "—"}</small>
            </span>
          </span>
        </button>
      </td>
      <td><span className="chip grey">{department.employees} employees</span></td>
      <td><span className="chip">{(department.designations?.length ?? 0) + " roles"}</span></td>
      <td>
        <div className="act">
          <button
            type="button"
            className="ibtn"
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            aria-label={`Edit ${department.name}`}
          >
            <HvIcon name="edit" />
          </button>
          <button
            type="button"
            className="ibtn"
            style={{ color: "var(--red)" }}
            disabled={busy}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            aria-label={`Delete ${department.name}`}
          >
            <HvIcon name="trash" />
          </button>
        </div>
      </td>
    </tr>
  );
}

function DesignationCard({
  designation,
  number,
  busy,
  onEdit,
  onDelete,
}: {
  designation: DesignationRow;
  number: number;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className={css.tile}>
      <div className={css.tileHead}>
        <span className={css.num}>{number}</span>
        <div>
          <b>{designation.title}</b>
          <small>{subtitleFromDescription(designation.description)}</small>
        </div>
        <div className="act">
          <button type="button" className="ibtn" onClick={onEdit} aria-label={`Edit ${designation.title}`}>
            <HvIcon name="edit" />
          </button>
          <button
            type="button"
            className="ibtn"
            style={{ color: "var(--red)" }}
            disabled={busy}
            onClick={onDelete}
            aria-label={`Delete ${designation.title}`}
          >
            <HvIcon name="trash" />
          </button>
        </div>
      </div>
      <div className={css.tags}>
        <span className="tag">{formatHierarchyLevel(designation.hierarchyLevel)}</span>
        <span className="chip">{designation.employees} employees</span>
      </div>
    </div>
  );
}

function formatHierarchyLevel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "Level —";
  if (/^\d+$/.test(trimmed)) return `Level ${trimmed}`;
  if (/^level\b/i.test(trimmed)) return trimmed.replace(/^level/i, "Level");
  return trimmed;
}

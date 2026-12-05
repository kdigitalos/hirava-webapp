"use client";

// Employee directory. Markup and classes follow the approved prototype (new screens/employees.html);
// data loading, filters, pagination and the add / view / edit flows are unchanged.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { usePagination } from "@/app/components/shell-table-pagination";
import { HvIcon } from "@/features/hv/HvIcon";

import { AddEmployeeModal } from "./_components/add-employee-modal";
import { EmployeeEditModal, EmployeeViewModal } from "./_components/employee-directory-modals";
import { FilterDropdown, HvPager, PhotoAvatar, toggleOnClass } from "./_components/hv-ui";
import {
  mergeOptions,
} from "../_lib/employee-filter-catalog";
import {
  mapApiEmployeeToDirectoryRow,
  type ApiEmployeeRow,
  type DirectoryEmployee,
  type DirectoryEmpStatus,
} from "./_lib/map-employee-directory-row";

const STATUS_CHIP: Record<DirectoryEmpStatus, string> = {
  Active: "chip green dot",
  Probation: "chip dot",
  "On leave": "chip blue dot",
  Inactive: "chip grey dot",
};

function StatusChip({ status }: { status: DirectoryEmpStatus }) {
  return <span className={STATUS_CHIP[status]}>{status}</span>;
}

function Avatar({ emp, large }: { emp: DirectoryEmployee; large?: boolean }) {
  return <PhotoAvatar name={emp.name} initials={emp.initials} photo={emp.avatarPhoto} seed={emp.id} size={large ? "lg" : "sm"} />;
}

const ALL_DEPT = "Departments";
const ALL_ROLE = "Role";
const ALL_LOC = "Location";
const ALL_STATUS = "Status";

export default function EmployeeDirectoryPage() {
  const [view, setView] = useState<"cards" | "table">("cards");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState(ALL_DEPT);
  const [role, setRole] = useState(ALL_ROLE);
  const [location, setLocation] = useState(ALL_LOC);
  const [status, setStatus] = useState(ALL_STATUS);
  const [rows, setRows] = useState<DirectoryEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [viewEmployeeId, setViewEmployeeId] = useState<string | null>(null);
  const [editEmployeeId, setEditEmployeeId] = useState<string | null>(null);

  const loadEmployees = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/employees", { credentials: "include" });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed to load (${res.status})`);
      }
      const raw = (await res.json()) as ApiEmployeeRow[];
      const list = Array.isArray(raw) ? raw.map(mapApiEmployeeToDirectoryRow) : [];
      setRows(list);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load employees");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEmployees();
  }, [loadEmployees]);

  const departmentOptions = useMemo(
    () => mergeOptions([], rows.map((r) => r.department)),
    [rows],
  );

  const roleOptions = useMemo(
    () => mergeOptions([], rows.map((r) => r.role)),
    [rows],
  );

  const locationOptions = useMemo(
    () => mergeOptions([], rows.map((r) => r.location)),
    [rows],
  );

  const statusOptions = useMemo<string[]>(() => {
    return ["Active", "Probation", "On leave", "Inactive"];
  }, []);

  const filtered = useMemo(() => {
    return rows.filter((emp) => {
      const q = search.toLowerCase();
      const matchSearch =
        emp.name.toLowerCase().includes(q) ||
        emp.empId.toLowerCase().includes(q) ||
        emp.role.toLowerCase().includes(q);
      const matchDept = department === ALL_DEPT || emp.department === department;
      const matchRole = role === ALL_ROLE || emp.role === role;
      const matchLoc = location === ALL_LOC || emp.location === location;
      const matchStatus = status === ALL_STATUS || emp.status === status;
      return matchSearch && matchDept && matchRole && matchLoc && matchStatus;
    });
  }, [rows, search, department, role, location, status]);

  const pager = usePagination(
    filtered,
    10,
    `${search}|${department}|${role}|${location}|${status}`,
  );

  const handleCreated = useCallback(async () => {
    await loadEmployees();
    toast.success("Employee created successfully");
  }, [loadEmployees]);

  const showPager = !loading && filtered.length > 0;
  const pagerProps = {
    page: pager.page,
    pageCount: pager.pageCount,
    total: pager.total,
    rangeStart: pager.rangeStart,
    rangeEnd: pager.rangeEnd,
    onPageChange: pager.setPage,
    itemLabel: "employee",
  };

  const emptyLine = loading ? (
    <div className="empty" role="status"><HvIcon name="clock" />Loading employees…</div>
  ) : (
    <div className="empty"><HvIcon name="users" />No employees match your filters.</div>
  );

  return (
    <div className="hv" data-page="employees">
      <div className="ph">
        <div>
          <h1>Employee directory</h1>
          <p>Your people, profiles and organizational connections.</p>
        </div>
        <div className="view-toggle" role="group" aria-label="Directory view">
          <button type="button" aria-pressed={view === "cards"} className={view === "cards" ? `on ${toggleOnClass}` : undefined} onClick={() => setView("cards")}>
            <HvIcon name="grid" />
            Cards
          </button>
          <button type="button" aria-pressed={view === "table"} className={view === "table" ? `on ${toggleOnClass}` : undefined} onClick={() => setView("table")}>
            <HvIcon name="list" />
            Table
          </button>
        </div>
      </div>
      <AddEmployeeModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmitted={handleCreated}
      />
      <EmployeeViewModal
        open={viewEmployeeId != null}
        employeeId={viewEmployeeId}
        onClose={() => setViewEmployeeId(null)}
      />
      <EmployeeEditModal
        open={editEmployeeId != null}
        employeeId={editEmployeeId}
        onClose={() => setEditEmployeeId(null)}
        onSaved={loadEmployees}
        onDeleted={loadEmployees}
      />

      <section className="card flush" style={{ overflow: "visible" }}>
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search Employee"
              aria-label="Search employees"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 220 }}
            />
          </div>
          <FilterDropdown
            label="Departments"
            value={department}
            onChange={setDepartment}
            options={departmentOptions}
            allValue={ALL_DEPT}
            allLabel="All Departments"
          />
          <FilterDropdown
            label="Role"
            value={role}
            onChange={setRole}
            options={roleOptions}
            allValue={ALL_ROLE}
            allLabel="All Roles"
          />
          <FilterDropdown
            label="Location"
            value={location}
            onChange={setLocation}
            options={locationOptions}
            allValue={ALL_LOC}
            allLabel="All Locations"
          />
          <FilterDropdown
            label="Status"
            value={status}
            onChange={setStatus}
            options={statusOptions}
            allValue={ALL_STATUS}
            allLabel="All Status"
          />
          <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
            <Link href="/HRMS/Admin/EmployeeManagement/document-repository?tab=documents" className="btn">
              <HvIcon name="package" />
              Assets
            </Link>
            <button type="button" className="btn primary" onClick={() => setAddOpen(true)}>
              + Add Employee
            </button>
          </div>
        </div>
      </section>

      {loadError && (
        <div className="info red" role="alert">
          <HvIcon name="alert" />
          {loadError}
        </div>
      )}

      {view === "cards" ? (
        <>
          {loading || !filtered.length ? (
            emptyLine
          ) : (
            <div className="cards">
              {pager.pageItems.map((emp) => (
                <article className="card lift ec" key={emp.id}>
                  <span className="st"><StatusChip status={emp.status} /></span>
                  <div className="top">
                    <Avatar emp={emp} large />
                    <div style={{ minWidth: 0, paddingRight: 64 }}>
                      <b>{emp.name}</b>
                      <small>{emp.role}</small>
                    </div>
                  </div>
                  <dl>
                    <dt>Department</dt><dd>{emp.department || "Not provided"}</dd>
                    <dt>Location</dt><dd>{emp.location || "Not provided"}</dd>
                    <dt>Manager</dt><dd>{emp.manager || "Not assigned"}</dd>
                    <dt>Employee ID</dt><dd>{emp.empId}</dd>
                  </dl>
                  <div className="btns">
                    <button type="button" className="btn sm" onClick={() => setViewEmployeeId(emp.id)}>View profile</button>
                    <button type="button" className="btn sm" onClick={() => setEditEmployeeId(emp.id)}>Edit details</button>
                  </div>
                </article>
              ))}
            </div>
          )}
          {showPager ? (
            <section className="card flush">
              <HvPager {...pagerProps} style={{ borderTop: 0 }} />
            </section>
          ) : null}
        </>
      ) : (
        <section className="card flush">
          <div className="tw">
            <table style={{ minWidth: 800 }}>
              <thead>
                <tr>
                  {[
                    "Employee Name",
                    "Id",
                    "Department",
                    "Role",
                    "Status",
                    "Location",
                    "Manager",
                    "Actions",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading || filtered.length === 0 ? (
                  <tr>
                    <td colSpan={8}>{emptyLine}</td>
                  </tr>
                ) : (
                  pager.pageItems.map((emp) => (
                    <tr key={emp.id}>
                      <td>
                        <div className="who">
                          <Avatar emp={emp} />
                          <b>{emp.name}</b>
                        </div>
                      </td>
                      <td className="id-cell">{emp.empId}</td>
                      <td>{emp.department}</td>
                      <td>{emp.role}</td>
                      <td><StatusChip status={emp.status} /></td>
                      <td>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                          <span style={{ color: "var(--purple)" }}><HvIcon name="pin" size={13} /></span>
                          {emp.location}
                        </span>
                      </td>
                      <td>{emp.manager}</td>
                      <td>
                        <div className="act">
                          <button
                            type="button"
                            className="ibtn"
                            aria-label={`View ${emp.name}`}
                            title="View"
                            onClick={() => setViewEmployeeId(emp.id)}
                          >
                            <HvIcon name="eye" />
                          </button>
                          <button
                            type="button"
                            className="ibtn"
                            aria-label={`Edit ${emp.name}`}
                            title="Edit"
                            onClick={() => setEditEmployeeId(emp.id)}
                          >
                            <HvIcon name="edit" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          {showPager ? <HvPager {...pagerProps} /> : null}
        </section>
      )}
    </div>
  );
}

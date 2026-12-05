"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import pm from "./_components/profile.module.css";

import {
  mapApiEmployeeToDirectoryRow,
  type ApiEmployeeRow,
  type DirectoryEmployee,
} from "../employee-directory/_lib/map-employee-directory-row";

const PAGE_SIZE = 6;

const profileDetailBase = "/Admin/EmployeeManagement/profile-management";

const ALL_DEPT = "Departments";
const ALL_ROLE = "Role";
const ALL_LOC = "Location";
const ALL_STATUS = "Status";

function mergeOptions(staticList: string[], dynamic: Iterable<string>) {
  const set = new Set<string>(staticList);
  for (const v of dynamic) {
    if (v && v !== "—") set.add(v);
  }
  return [...set].sort((a, b) => a.localeCompare(b));
}

function EmpAvatar({ emp }: { emp: DirectoryEmployee }) {
  const [failed, setFailed] = useState(false);
  if (emp.avatarPhoto && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={emp.avatarPhoto} alt={emp.name} className={`avatar lg ${pm.photo}`} onError={() => setFailed(true)} />
    );
  }
  return <Avatar name={emp.name || "?"} initials={emp.initials} size="lg" />;
}

/** One-row toolbar filter (native select in the prototype style). The "all" option keeps the original sentinel value. */
function FilterSelect({
  label,
  value,
  onChange,
  options,
  allValue,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allValue: string;
  allLabel: string;
}) {
  return (
    <select className="input" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value={allValue}>{allLabel}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

export default function ProfileManagementPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("Departments");
  const [role, setRole] = useState("Role");
  const [location, setLocation] = useState("Location");
  const [status, setStatus] = useState("Status");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [rows, setRows] = useState<DirectoryEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/employees");
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed to load (${res.status})`);
      }
      const list = (await res.json()) as ApiEmployeeRow[];
      setRows(list.map(mapApiEmployeeToDirectoryRow));
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load employees");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const departments = useMemo(
    () => mergeOptions([], rows.map((r) => r.department)),
    [rows],
  );

  const roles = useMemo(
    () => mergeOptions([], rows.map((r) => r.role)),
    [rows],
  );

  const locations = useMemo(
    () => mergeOptions([], rows.map((r) => r.location)),
    [rows],
  );

  const statuses: string[] = ["Active", "Probation", "Onboarding", "Inactive"];

  const filtered = rows.filter((emp) => {
    const q = search.toLowerCase();
    const matchSearch =
      emp.name.toLowerCase().includes(q) || emp.empId.toLowerCase().includes(q) || emp.role.toLowerCase().includes(q);
    const matchDept = department === ALL_DEPT || emp.department === department;
    const matchRole = role === ALL_ROLE || emp.role === role;
    const matchLoc = location === ALL_LOC || emp.location === location;
    const matchStatus = status === ALL_STATUS || emp.status === status;
    return matchSearch && matchDept && matchRole && matchLoc && matchStatus;
  });

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="hv" data-page="employees">
      <div className="ph">
        <div>
          <h1>Profile Management</h1>
          <p>Open an employee to view or edit their full profile.</p>
        </div>
      </div>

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
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              style={{ width: 220 }}
            />
          </div>
          <FilterSelect
            label="Departments"
            allValue={ALL_DEPT}
            allLabel="All Departments"
            value={department}
            onChange={(v) => {
              setDepartment(v);
              setVisibleCount(PAGE_SIZE);
            }}
            options={departments}
          />
          <FilterSelect
            label="Role"
            allValue={ALL_ROLE}
            allLabel="All Roles"
            value={role}
            onChange={(v) => {
              setRole(v);
              setVisibleCount(PAGE_SIZE);
            }}
            options={roles}
          />
          <FilterSelect
            label="Location"
            allValue={ALL_LOC}
            allLabel="All Locations"
            value={location}
            onChange={(v) => {
              setLocation(v);
              setVisibleCount(PAGE_SIZE);
            }}
            options={locations}
          />
          <FilterSelect
            label="Status"
            allValue={ALL_STATUS}
            allLabel="All Status"
            value={status}
            onChange={(v) => {
              setStatus(v);
              setVisibleCount(PAGE_SIZE);
            }}
            options={statuses}
          />
        </div>
      </section>

      {loadError && (
        <div className="info red" role="alert">
          <HvIcon name="alert" />
          {loadError}
        </div>
      )}

      {loading && rows.length === 0 ? (
        <div className="empty" role="status"><HvIcon name="clock" />Loading employees…</div>
      ) : visible.length === 0 ? (
        <div className="empty"><HvIcon name="users" />No employees match your filters.</div>
      ) : (
        <div className="cards">
          {visible.map((emp) => (
            <div key={emp.id} className={`card lift ec ${pm.ecCenter}`}>
              <EmpAvatar emp={emp} />
              <div>
                <b>{emp.name}</b>
                <small>{emp.role}</small>
              </div>
              <span className="chip grey">Emp ID : {emp.empId}</span>
              <div className={`btns ${pm.btns}`}>
                <Link href={`${profileDetailBase}/${emp.id}?edit=1`} className="btn sm">
                  <HvIcon name="edit" />
                  Edit
                </Link>
                <Link href={`${profileDetailBase}/${emp.id}`} className="btn sm">
                  <HvIcon name="eye" />
                  View
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}

      {hasMore && (
        <div className={pm.center}>
          <button type="button" className="btn primary" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)} style={{ padding: "11px 32px" }}>
            Load more
          </button>
        </div>
      )}
    </div>
  );
}

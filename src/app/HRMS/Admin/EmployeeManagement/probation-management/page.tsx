"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, CountUp } from "@/features/hv/primitives";

import { InitiateConfirmationModal } from "./_components/initiate-confirmation-modal";
import { ProbationPolicySettingsModal } from "./_components/probation-policy-settings-modal";

type ProbationStatus = "Active Probation" | "Overdue" | "Extended" | "Confirmed" | "Termination in progress" | "Terminated";

type ProbationEmployee = {
  id: string;
  name: string;
  empId: string;
  initials: string;
  avatarColor: string;
  avatarPhoto?: string;
  location: string;
  department: string;
  reportingManager: string;
  joiningDate: string;
  probationStart: string;
  probationEnd: string;
  extensions: number;
  status: ProbationStatus;
  daysRemaining: number | "completed";
  confirmedAt: string | null;
};

const STATUS_CHIP: Record<ProbationStatus, string> = {
  "Active Probation": "chip dot",
  Overdue: "chip red dot",
  Extended: "chip amber dot",
  Confirmed: "chip green dot",
  "Termination in progress": "chip red dot",
  Terminated: "chip grey dot",
};

const ALL_DEPT = "Departments";
const ALL_LOC = "Locations";
const ALL_MGR = "Manager";
const ALL_STATUS = "All Status";
const PROBATION_DETAIL_BASE = "/Admin/EmployeeManagement/probation-management";

function FilterDropdown({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

function EmpAvatar({ emp }: { emp: ProbationEmployee }) {
  const [failed, setFailed] = useState(false);
  if (emp.avatarPhoto && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={emp.avatarPhoto}
        alt=""
        className="avatar sm"
        style={{ objectFit: "cover" }}
        onError={() => setFailed(true)}
      />
    );
  }
  return <Avatar name={emp.name} initials={emp.initials} />;
}

function DaysRemainingCell({ days }: { days: number | "completed" }) {
  if (days === "completed") {
    return <span className="days ok">Completed</span>;
  }
  if (days < -30) {
    return <span className="days red">{Math.abs(days)} days overdue</span>;
  }
  if (days < 0) {
    return <span className="days red">{days} days</span>;
  }
  return <span className="days">{days} days</span>;
}

export default function ProbationManagementPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState(ALL_DEPT);
  const [locationFilter, setLocationFilter] = useState(ALL_LOC);
  const [manager, setManager] = useState(ALL_MGR);
  const [status, setStatus] = useState(ALL_STATUS);
  const [rows, setRows] = useState<ProbationEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [initiateOpen, setInitiateOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [filterOpts, setFilterOpts] = useState<{
    departments: string[];
    locations: string[];
    managers: string[];
  }>({ departments: [], locations: [], managers: [] });

  const load = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/probation-records", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed to load (${res.status})`);
      }
      const raw = (await res.json()) as ProbationEmployee[];
      setRows(Array.isArray(raw) ? raw : []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load");
      setRows([]);
      toast.error("Could not load probation records");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFilterOptions = useCallback(async () => {
    try {
      const res = await fetch("/api/probation-records/filter-options", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        departments?: string[];
        locations?: string[];
        managers?: string[];
      };
      setFilterOpts({
        departments: Array.isArray(data.departments) ? data.departments : [],
        locations: Array.isArray(data.locations) ? data.locations : [],
        managers: Array.isArray(data.managers) ? data.managers : [],
      });
    } catch {
      /* fall back to row-derived options below */
    }
  }, []);

  useEffect(() => {
    void load();
    void loadFilterOptions();
  }, [load, loadFilterOptions]);

  const departmentOptions = useMemo(() => {
    const s = new Set<string>(filterOpts.departments);
    for (const r of rows) {
      if (r.department && r.department !== "—") s.add(r.department);
    }
    return [ALL_DEPT, ...[...s].sort((a, b) => a.localeCompare(b))];
  }, [filterOpts.departments, rows]);

  const locationOptions = useMemo(() => {
    const s = new Set<string>(filterOpts.locations);
    for (const r of rows) {
      if (r.location && r.location !== "—") s.add(r.location);
    }
    return [ALL_LOC, ...[...s].sort((a, b) => a.localeCompare(b))];
  }, [filterOpts.locations, rows]);

  const managerOptions = useMemo(() => {
    const s = new Set<string>(filterOpts.managers);
    for (const r of rows) {
      if (r.reportingManager) s.add(r.reportingManager);
    }
    return [ALL_MGR, ...[...s].sort((a, b) => a.localeCompare(b))];
  }, [filterOpts.managers, rows]);

  const filtered = useMemo(() => {
    return rows.filter((emp) => {
      const q = search.toLowerCase();
      const matchSearch = emp.name.toLowerCase().includes(q) || emp.empId.toLowerCase().includes(q);
      const matchDept = department === ALL_DEPT || emp.department === department;
      const matchLoc = locationFilter === ALL_LOC || emp.location === locationFilter;
      const matchManager = manager === ALL_MGR || emp.reportingManager === manager;
      const matchStatus = status === ALL_STATUS || emp.status === status;
      return matchSearch && matchDept && matchLoc && matchManager && matchStatus;
    });
  }, [rows, search, department, locationFilter, manager, status]);

  const underProbation = useMemo(
    () => rows.filter((e) => e.status !== "Confirmed" && e.status !== "Terminated").length,
    [rows],
  );
  const upcomingConfirm = useMemo(
    () =>
      rows.filter(
        (e) =>
          e.status === "Active Probation" &&
          typeof e.daysRemaining === "number" &&
          e.daysRemaining > 0 &&
          e.daysRemaining <= 30,
      ).length,
    [rows],
  );
  const overdueConfirm = useMemo(
    () => rows.filter((e) => e.status === "Overdue").length,
    [rows],
  );
  const extendedProbations = useMemo(
    () => rows.filter((e) => e.status === "Extended").length,
    [rows],
  );
  const confirmedThisMonth = useMemo(() => {
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    return rows.filter((e) => {
      if (e.status !== "Confirmed" || !e.confirmedAt) return false;
      return new Date(e.confirmedAt) >= start;
    }).length;
  }, [rows]);

  const kpis: { label: string; value: number; sub: string; tone: string; icon: string }[] = [
    { label: "Under Probation", value: underProbation, sub: "Active employees", tone: "", icon: "users" },
    { label: "Upcoming Confirmations", value: upcomingConfirm, sub: "Next 30 days", tone: "ic-blue", icon: "cal" },
    { label: "Overdue Confirmations", value: overdueConfirm, sub: "Require attention", tone: "ic-red", icon: "alert" },
    { label: "Extended Probations", value: extendedProbations, sub: "In review", tone: "ic-amber", icon: "clock" },
    { label: "Confirmed This Month", value: confirmedThisMonth, sub: "Successfully completed", tone: "ic-green", icon: "check" },
  ];

  const goDetail = (id: string) => router.push(`${PROBATION_DETAIL_BASE}/${id}`);

  return (
    <div className="hv" data-page="probation" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <InitiateConfirmationModal
        open={initiateOpen}
        onClose={() => setInitiateOpen(false)}
        onSubmitted={load}
      />
      <ProbationPolicySettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={load}
      />

      <div className="ph">
        <div>
          <h1>Probation Management</h1>
          <p>Manage employee probation periods and confirmations</p>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={() => setSettingsOpen(true)}>
            <HvIcon name="filter" />
            Settings
          </button>
          <button type="button" className="btn primary" onClick={() => setInitiateOpen(true)}>
            + Initiate Confirmation
          </button>
        </div>
      </div>

      {loadError && !loading && (
        <div className="info red" role="alert">
          <HvIcon name="alert" />
          {loadError}
        </div>
      )}

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top">
              <span className={`k-ico ${k.tone}`.trim()} aria-hidden>
                <HvIcon name={k.icon} />
              </span>
              {k.label}
            </div>
            <div className="k-val">{loading ? "—" : <CountUp value={k.value} />}</div>
            <div className="k-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search by name or employee ID..."
              aria-label="Search probation records"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 260 }}
            />
          </div>
          <FilterDropdown value={department} onChange={setDepartment} options={departmentOptions} />
          <FilterDropdown value={locationFilter} onChange={setLocationFilter} options={locationOptions} />
          <FilterDropdown value={manager} onChange={setManager} options={managerOptions} />
          <FilterDropdown
            value={status}
            onChange={setStatus}
            options={[
              ALL_STATUS,
              "Active Probation",
              "Overdue",
              "Extended",
              "Confirmed",
              "Termination in progress",
              "Terminated",
            ]}
          />
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                {["Employee", "Department", "Reporting Manager", "Joining Date", "Probation Start", "Probation End", "Extensions", "Status", "Days Remaining", "Actions"].map(
                  (h) => (
                    <th key={h}>{h}</th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={10}>
                    <div className="empty">
                      <HvIcon name="clock" />
                      {rows.length === 0
                        ? "No probation records yet. Use Initiate Confirmation to add one."
                        : "No employees match your filters."}
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((emp) => (
                  <tr
                    key={emp.id}
                    role="link"
                    tabIndex={0}
                    onClick={() => goDetail(emp.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        goDetail(emp.id);
                      }
                    }}
                    className={emp.status === "Overdue" ? "overdue" : undefined}
                    style={{ cursor: "pointer" }}
                  >
                    <td>
                      <div className="who">
                        <EmpAvatar emp={emp} />
                        <div>
                          <b>{emp.name}</b>
                          <small>{emp.empId}</small>
                        </div>
                      </div>
                    </td>
                    <td>{emp.department && emp.department.trim() ? emp.department : "—"}</td>
                    <td>{emp.reportingManager}</td>
                    <td>{emp.joiningDate}</td>
                    <td>{emp.probationStart}</td>
                    <td>{emp.probationEnd}</td>
                    <td>{emp.extensions > 0 ? <span className="chip grey">{emp.extensions}</span> : "—"}</td>
                    <td>
                      <span className={STATUS_CHIP[emp.status]}>{emp.status}</span>
                    </td>
                    <td>
                      <DaysRemainingCell days={emp.daysRemaining} />
                    </td>
                    <td>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          goDetail(emp.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.stopPropagation();
                            e.preventDefault();
                            goDetail(emp.id);
                          }
                        }}
                        className="ibtn"
                        aria-label="View probation details"
                      >
                        <HvIcon name="more" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <span>
            Showing <b>{filtered.length}</b> of <b>{rows.length}</b> employees
          </span>
        </div>
      </section>
    </div>
  );
}

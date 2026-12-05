"use client";

// Exit Employees. Prototype language from new screens/exit.html (ph, card flush + toolbar + tw table, chips, pager);
// data, filters, pagination and every modal flow are unchanged.
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDepartmentNames } from "@/features/org/useDepartmentNames";
import { toast } from "@/lib/toast";

import { usePagination } from "@/app/components/shell-table-pagination";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar as HvAvatar } from "@/features/hv/primitives";

import { ClearanceWorkflowModal } from "../_components/clearance-workflow-modal";
import { ExitDetailsFormModal } from "../_components/exit-details-form-modal";
import { ExitEmployeeDetailModal } from "../_components/exit-employee-detail-modal";
import { HvPager } from "../_components/hv-pager";
import { InitiateExitModal } from "../_components/initiate-exit-modal";
import { ProcessSettlementModal } from "../full-final-settlement/_components/process-settlement-modal";
import { ExitEmployeeRowActions } from "./_components/exit-employee-row-actions";
import {
  mapExitRequestToRow,
  type ApiExitRequestRow,
  type ClearanceStatus,
  type ExitEmployee,
  type FFStatus,
} from "./_lib/exit-request-table";

// Prototype chip colours for the clearance and F&F columns.
const CLEARANCE_STYLES: Record<ClearanceStatus, string> = {
  Pending: "chip amber",
  "In Progress": "chip blue",
  Completed: "chip green",
};

const FF_STYLES: Record<FFStatus, string> = {
  Pending: "chip amber",
  "In Progress": "chip",
  Completed: "chip green",
};

const EXIT_TYPES = [
  "All Exit Type",
  "Resignation",
  "Termination",
  "Retirement",
  "Contract End",
  "Mutual Separation",
];
const STATUSES = ["All Status", "Pending", "In Progress", "Completed"];

function Avatar({ emp }: { emp: ExitEmployee }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (emp.avatarPhoto && !imgFailed) {
    return (
      <img
        src={emp.avatarPhoto}
        alt={emp.name}
        style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "cover", flex: "none" }}
        onError={() => setImgFailed(true)}
      />
    );
  }
  return <HvAvatar name={emp.name} initials={emp.initials} />;
}

function FilterSelect({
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

export default function ExitManagementExitEmployeesPage() {
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All Departments");
  const departmentNames = useDepartmentNames();
  const [exitType, setExitType] = useState("All Exit Type");
  const [status, setStatus] = useState("All Status");
  const [initiateOpen, setInitiateOpen] = useState(false);
  const [detailExitRequestId, setDetailExitRequestId] = useState<string | null>(null);
  const [editExitRequestId, setEditExitRequestId] = useState<string | null>(null);
  const [clearanceExitRequestId, setClearanceExitRequestId] = useState<string | null>(null);
  const [fnfExitRequestId, setFnfExitRequestId] = useState<string | null>(null);
  const [employees, setEmployees] = useState<ExitEmployee[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);

  const loadExitRequests = useCallback(async () => {
    setListError(null);
    setListLoading(true);
    try {
      const res = await fetch("/api/exit-requests", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load exits (${res.status})`);
      }
      const raw = (await res.json()) as ApiExitRequestRow[];
      setEmployees(raw.map(mapExitRequestToRow));
    } catch (e) {
      setListError(e instanceof Error ? e.message : "Could not load exits");
      setEmployees([]);
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExitRequests();
  }, [loadExitRequests]);

  const filtered = useMemo(() => {
    return employees.filter((emp) => {
      const q = search.toLowerCase();
      const matchesSearch =
        emp.name.toLowerCase().includes(q) || emp.empId.toLowerCase().includes(q);
      const matchesDept = department === "All Departments" || emp.department === department;
      const matchesType = exitType === "All Exit Type" || emp.exitType === exitType;
      const matchesStatus =
        status === "All Status" || emp.clearance === status || emp.ff === status;
      return matchesSearch && matchesDept && matchesType && matchesStatus;
    });
  }, [employees, search, department, exitType, status]);

  const pager = usePagination(
    filtered,
    10,
    `${search}|${department}|${exitType}|${status}`,
  );

  async function handleExitSubmitted() {
    await loadExitRequests();
    toast.success("Exit initiated successfully");
  }

  return (
    <div className="hv" data-page="exit">
      <InitiateExitModal
        open={initiateOpen}
        onClose={() => setInitiateOpen(false)}
        onSubmitted={handleExitSubmitted}
      />
      <ExitEmployeeDetailModal
        open={detailExitRequestId != null}
        exitRequestId={detailExitRequestId}
        onClose={() => setDetailExitRequestId(null)}
        onEditDetails={(id) => {
          setDetailExitRequestId(null);
          setEditExitRequestId(id);
        }}
        onOpenClearance={(id) => {
          setDetailExitRequestId(null);
          setClearanceExitRequestId(id);
        }}
        onOpenFnf={(id) => {
          setDetailExitRequestId(null);
          setFnfExitRequestId(id);
        }}
      />
      <ExitDetailsFormModal
        open={editExitRequestId != null}
        exitRequestId={editExitRequestId}
        onClose={() => setEditExitRequestId(null)}
        onSaved={async () => {
          toast.success("Exit record updated");
          await loadExitRequests();
        }}
      />
      <ClearanceWorkflowModal
        open={clearanceExitRequestId != null}
        exitRequestId={clearanceExitRequestId}
        onClose={() => setClearanceExitRequestId(null)}
        onSaved={async () => {
          toast.success("Clearance updated");
          await loadExitRequests();
        }}
      />
      <ProcessSettlementModal
        open={fnfExitRequestId != null}
        editId={null}
        prefillExitRequestId={fnfExitRequestId}
        onClose={() => setFnfExitRequestId(null)}
        onSaved={async () => {
          await loadExitRequests();
        }}
      />

      <div className="ph">
        <div>
          <h1>Exit Employees</h1>
          <p>Manage and track employee separations</p>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => setInitiateOpen(true)}>
            <HvIcon name="door" />Initiate Exit
          </button>
        </div>
      </div>

      {listError ? <div className="info red" role="alert"><HvIcon name="alert" />{listError}</div> : null}

      {/* Table; search + filters sit in its toolbar */}
      <section className="card flush">
        <div className="ch">
          <h3>Exit Records</h3>
          <p>
            {filtered.length} of {employees.length} {employees.length === 1 ? "employee" : "employees"}
          </p>
        </div>
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 240 }}
            />
          </div>
          <FilterSelect value={department} onChange={setDepartment} options={["All Departments", ...departmentNames]} />
          <FilterSelect value={exitType} onChange={setExitType} options={EXIT_TYPES} />
          <FilterSelect value={status} onChange={setStatus} options={STATUSES} />
          <button type="button" className="btn" style={{ marginLeft: "auto" }}>
            <HvIcon name="filter" />More Filters
          </button>
        </div>
        <div className="tw">
          <table style={{ minWidth: 980 }}>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input type="checkbox" className="chk" aria-label="Select all" />
                </th>
                <th>Employee</th>
                <th>Department</th>
                <th>Manager</th>
                <th>Joining Date</th>
                <th>Notice Start</th>
                <th>Exit Date</th>
                <th>Exit Reason</th>
                <th>Clearance</th>
                <th>F&amp;F</th>
                <th style={{ textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {listLoading ? (
                <tr>
                  <td colSpan={11}><div className="empty"><HvIcon name="clock" />Loading exit records…</div></td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={11}>
                    <div className="empty"><HvIcon name="door" />
                      {employees.length === 0
                        ? "No exit records yet. Use “Initiate Exit” to create one."
                        : "No employees match your filters."}
                    </div>
                  </td>
                </tr>
              ) : (
                pager.pageItems.map((emp) => (
                  <tr key={emp.id}>
                    <td>
                      <input type="checkbox" className="chk" aria-label={`Select ${emp.name}`} />
                    </td>
                    <td>
                      <div className="who">
                        <Avatar emp={emp} />
                        <div style={{ minWidth: 0 }}>
                          <b>{emp.name}</b>
                          <small>{emp.empId}</small>
                        </div>
                      </div>
                    </td>
                    <td>{emp.department}</td>
                    <td>{emp.manager}</td>
                    <td>{emp.joiningDate}</td>
                    <td>{emp.noticeStart}</td>
                    <td>{emp.exitDate}</td>
                    <td>{emp.exitReason}</td>
                    <td><span className={CLEARANCE_STYLES[emp.clearance]}>{emp.clearance}</span></td>
                    <td><span className={FF_STYLES[emp.ff]}>{emp.ff}</span></td>
                    <td>
                      <ExitEmployeeRowActions
                        emp={emp}
                        onEdit={(e) => setDetailExitRequestId(e.id)}
                        onDeleted={loadExitRequests}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 0 ? (
          <HvPager
            page={pager.page}
            pageCount={pager.pageCount}
            total={pager.total}
            rangeStart={pager.rangeStart}
            rangeEnd={pager.rangeEnd}
            onPageChange={pager.setPage}
            itemLabel="employee"
          />
        ) : null}
      </section>
    </div>
  );
}

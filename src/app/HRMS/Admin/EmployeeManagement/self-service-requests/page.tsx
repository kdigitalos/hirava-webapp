"use client";

// Self-service requests. No prototype page exists for this screen; it uses the shared
// prototype language (src/styles/hv.css): page header, toolbar in the table card, chips, pager.
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { cn } from "@/lib/utils/cn";

import { rowClass, sqSmClass } from "../employee-directory/_components/hv-ui";
import { mergeOptions, STATIC_DEPARTMENTS } from "../_lib/employee-filter-catalog";
import { RequestReviewModal } from "./_components/RequestReviewModal";

type RequestStatus = "Pending" | "Approved" | "Rejected";
type RequestType =
  | "Profile Update"
  | "Leave Adjustment"
  | "Address Change"
  | "Emergency Contact"
  | "Document Request"
  | "Bank Details";
type Initiator = "Self" | "Manager" | "HR";

type ServiceRequest = {
  id: string;
  referenceCode: string;
  type: RequestType;
  employee: string;
  empId: string;
  initiated: Initiator;
  dateSubmitted: string;
  submittedAt?: string;
  status: RequestStatus;
  department: string;
};

const STATUS_STYLES: Record<RequestStatus, string> = {
  Pending: "chip amber dot",
  Approved: "chip green dot",
  Rejected: "chip red dot",
};

const TYPE_ICON: Record<RequestType, string> = {
  "Profile Update": "users",
  "Leave Adjustment": "cal",
  "Address Change": "pin",
  "Emergency Contact": "phone",
  "Document Request": "file",
  "Bank Details": "wallet",
};

const ALL_TYPES = [
  "All types",
  "Profile Update",
  "Leave Adjustment",
  "Address Change",
  "Emergency Contact",
  "Document Request",
  "Bank Details",
];
const ALL_STATUSES = ["All Status", "Pending", "Approved", "Rejected"];
const ALL_DEPT = "All Departments";

const fetchOpts = { credentials: "include" as const, cache: "no-store" as const };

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

const dateLabel = { display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 600, color: "var(--muted)" } as const;

export default function SelfServiceRequestsPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [deptFilter, setDeptFilter] = useState(ALL_DEPT);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [apiDepartments, setApiDepartments] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [migrationHint, setMigrationHint] = useState<string | null>(null);
  const [reviewId, setReviewId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(id);
  }, [search]);

  const queryString = useMemo(() => {
    const p = new URLSearchParams();
    if (debouncedSearch) p.set("search", debouncedSearch);
    if (typeFilter !== "All types") p.set("type", typeFilter);
    if (statusFilter !== "All Status") p.set("status", statusFilter);
    if (deptFilter !== ALL_DEPT) p.set("department", deptFilter);
    if (dateFrom) p.set("dateFrom", dateFrom);
    if (dateTo) p.set("dateTo", dateTo);
    const s = p.toString();
    return s ? `?${s}` : "";
  }, [debouncedSearch, typeFilter, statusFilter, deptFilter, dateFrom, dateTo]);

  const load = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/self-service-requests${queryString}`, fetchOpts);
      if (res.status === 403) {
        throw new Error("You do not have access to this page.");
      }
      if (!res.ok) {
        const t = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(t.error || `Failed to load (${res.status})`);
      }
      const data = (await res.json()) as {
        requests: ServiceRequest[];
        departments: string[];
        total: number;
        migrationRequired?: boolean;
        migrationHint?: string;
      };
      setRequests(Array.isArray(data.requests) ? data.requests : []);
      setApiDepartments(Array.isArray(data.departments) ? data.departments : []);
      setTotal(typeof data.total === "number" ? data.total : 0);
      setMigrationHint(
        data.migrationRequired && typeof data.migrationHint === "string"
          ? data.migrationHint
          : null,
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Could not load requests";
      setLoadError(msg);
      setRequests([]);
      setTotal(0);
      setMigrationHint(null);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [queryString]);

  useEffect(() => {
    void load();
  }, [load]);

  const departmentOptions = useMemo(
    () => [
      ALL_DEPT,
      ...mergeOptions(STATIC_DEPARTMENTS, [
        ...apiDepartments,
        ...requests.map((r) => r.department),
      ]),
    ],
    [apiDepartments, requests],
  );

  const allChecked = requests.length > 0 && requests.every((r) => selected.has(r.id));

  function toggleAll() {
    if (allChecked) {
      setSelected((prev) => {
        const next = new Set(prev);
        requests.forEach((r) => next.delete(r.id));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        requests.forEach((r) => next.add(r.id));
        return next;
      });
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <div className="hv">
      <div className="ph">
        <div>
          <h1>Self-service Request</h1>
        </div>
      </div>

      {migrationHint && (
        <div className="info amber" role="status">
          <HvIcon name="alert" />
          {migrationHint}
        </div>
      )}

      {loadError && !loading && (
        <div className="info amber" role="alert">
          <HvIcon name="alert" />
          {loadError}
        </div>
      )}

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico">
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search by employee name or request ID..."
              aria-label="Search requests"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: 300 }}
            />
          </div>
          <FilterDropdown value={typeFilter} onChange={setTypeFilter} options={ALL_TYPES} />
          <FilterDropdown value={statusFilter} onChange={setStatusFilter} options={ALL_STATUSES} />
          <FilterDropdown value={deptFilter} onChange={setDeptFilter} options={departmentOptions} />

          <label style={dateLabel}>
            <span>From</span>
            <input className="input" type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </label>
          <label style={dateLabel}>
            <span>To</span>
            <input className="input" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
          </label>
        </div>

        <div className="tw" style={{ borderTop: "1px solid #f0eef6" }}>
          <table style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    className="chk"
                    checked={allChecked}
                    onChange={toggleAll}
                    disabled={loading || requests.length === 0}
                    aria-label="Select all requests"
                  />
                </th>
                {["Request Type", "Employee", "Initiated", "Date Submitted", "Status"].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty" role="status"><HvIcon name="clock" />Loading requests…</div>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty"><HvIcon name="inbox" />No requests match your filters, or none have been created yet.</div>
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => setReviewId(req.id)}
                    className={cn(rowClass.click, selected.has(req.id) && rowClass.selected)}
                  >
                    <td onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        className="chk"
                        checked={selected.has(req.id)}
                        onChange={() => toggleOne(req.id)}
                        aria-label={`Select ${req.referenceCode}`}
                      />
                    </td>

                    <td>
                      <div className="who">
                        <span className={cn("sq", sqSmClass)} aria-hidden>
                          <HvIcon name={TYPE_ICON[req.type] ?? "file"} />
                        </span>
                        <b>{req.type}</b>
                      </div>
                    </td>

                    <td>
                      <div className="who">
                        <div>
                          <b>
                            {req.employee}{" "}
                            {req.empId ? (
                              <span style={{ fontWeight: 400, color: "var(--muted-2)" }}>({req.empId})</span>
                            ) : null}
                          </b>
                          <small>{req.referenceCode}</small>
                        </div>
                      </div>
                    </td>

                    <td>
                      <span className="tag">{req.initiated}</span>
                    </td>

                    <td>{req.submittedAt ? new Date(req.submittedAt).toLocaleDateString() : req.dateSubmitted}</td>

                    <td>
                      <span className={STATUS_STYLES[req.status]}>{req.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <span>
            Showing <b>{requests.length}</b> of <b>{total}</b> requests
            {selected.size > 0 && (
              <span style={{ marginLeft: 12, fontWeight: 600, color: "var(--purple)" }}>· {selected.size} selected</span>
            )}
          </span>
        </div>
      </section>

      {reviewId && (
        <RequestReviewModal
          requestId={reviewId}
          onClose={() => setReviewId(null)}
          onActionDone={() => void load()}
        />
      )}
    </div>
  );
}

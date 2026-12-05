"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { cn } from "@/lib/utils/cn";

import { PhotoAvatar, dotClass, tabOnClass } from "../employee-directory/_components/hv-ui";

import {
  mergeOptions,
  STATIC_DEPARTMENTS,
  STATIC_ROLES,
} from "../_lib/employee-filter-catalog";
import { UploadDocumentModal } from "./_components/upload-document-modal";
import { initialsOf } from "@/lib/initials";

type ActivityDot = "green" | "orange" | "blue";
type DeadlineUrgency = "urgent" | "medium" | "low";

type ActivityItem = { id: string; text: string; dot: ActivityDot };
type DeadlineItem = {
  id: string;
  text: string;
  dot: ActivityDot;
  label: string;
  urgency: DeadlineUrgency;
};

type DocRow = {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  department: string;
  role: string;
  documentName: string;
  documentType: string;
  status: "Approved" | "Pending" | "Expired" | "Under Review";
  expiryDate: string | null;
  createdAt: string;
  avatarPhoto?: string;
};

type Stats = {
  totalEmployees: number;
  newEmployeesThisMonth: number;
  documentsApprovedPercent: number;
  approvalChangeLabel: string;
  pendingReviews: number;
  pendingDueThisWeek: number;
  expiredDocuments: number;
};

const initialsFrom = (name: string): string => initialsOf(name);

const DOC_STATUS_STYLES: Record<DocRow["status"], string> = {
  Approved: "chip green dot",
  Pending: "chip grey dot",
  Expired: "chip red dot",
  "Under Review": "chip blue dot",
};

const DEADLINE_BADGE: Record<DeadlineUrgency, string> = {
  urgent: "chip amber",
  medium: "chip",
  low: "chip grey",
};

const ALL_DEPT = "All Departments";
const ALL_ROLE = "All Roles";

const fetchJsonOpts = { credentials: "include" as const, cache: "no-store" as const };

function namesWithField(raw: unknown, field: "name" | "title"): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  for (const row of raw) {
    if (row && typeof row === "object" && field in row) {
      const v = String((row as Record<string, unknown>)[field]).trim();
      if (v) out.push(v);
    }
  }
  return out;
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

function DocumentRepositoryContent() {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<"overview" | "documents">("overview");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [department, setDepartment] = useState(ALL_DEPT);
  const [role, setRole] = useState(ALL_ROLE);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [stats, setStats] = useState<Stats | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [deadlines, setDeadlines] = useState<DeadlineItem[]>([]);
  const [documents, setDocuments] = useState<DocRow[]>([]);
  const [apiDepartmentNames, setApiDepartmentNames] = useState<string[]>([]);
  const [apiRoleNames, setApiRoleNames] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [documentsLoading, setDocumentsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const t = searchParams.get("tab");
    if (t === "documents") setActiveTab("documents");
  }, [searchParams]);

  useEffect(() => {
    const id = window.setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => window.clearTimeout(id);
  }, [search]);

  const documentsQueryString = useMemo(() => {
    const params = new URLSearchParams();
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (department !== ALL_DEPT) params.set("department", department);
    if (role !== ALL_ROLE) params.set("role", role);
    const q = params.toString();
    return q ? `?${q}` : "";
  }, [debouncedSearch, department, role]);

  const loadDocuments = useCallback(async () => {
    setDocumentsLoading(true);
    try {
      const docRes = await fetch(`/api/documents${documentsQueryString}`, fetchJsonOpts);
      if (!docRes.ok) throw new Error("Could not load documents");
      setDocuments((await docRes.json()) as DocRow[]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load documents";
      toast.error(msg);
    } finally {
      setDocumentsLoading(false);
    }
  }, [documentsQueryString]);

  const refresh = useCallback(async () => {
    setLoadError(null);
    setLoading(true);
    try {
      const [sRes, aRes, dRes, depRes, jtRes] = await Promise.all([
        fetch("/api/documents/stats", fetchJsonOpts),
        fetch("/api/documents/recent-activity", fetchJsonOpts),
        fetch("/api/documents/deadlines", fetchJsonOpts),
        fetch("/api/departments", fetchJsonOpts),
        fetch("/api/job-titles", fetchJsonOpts),
      ]);
      if (!sRes.ok) throw new Error("Could not load document stats");
      if (!aRes.ok) throw new Error("Could not load activity");
      if (!dRes.ok) throw new Error("Could not load deadlines");
      if (!depRes.ok) throw new Error("Could not load departments");
      if (!jtRes.ok) throw new Error("Could not load job titles");
      setStats((await sRes.json()) as Stats);
      setActivity((await aRes.json()) as ActivityItem[]);
      setDeadlines((await dRes.json()) as DeadlineItem[]);
      setApiDepartmentNames(namesWithField(await depRes.json(), "name"));
      setApiRoleNames(namesWithField(await jtRes.json(), "name"));
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to load";
      setLoadError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const reloadAfterUpload = useCallback(async () => {
    await refresh();
    await loadDocuments();
  }, [refresh, loadDocuments]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments]);

  const departmentOptions = useMemo(
    () => [
      ALL_DEPT,
      ...mergeOptions(STATIC_DEPARTMENTS, [
        ...apiDepartmentNames,
        ...documents.map((d) => d.department),
      ]),
    ],
    [apiDepartmentNames, documents],
  );

  const roleOptions = useMemo(
    () => [
      ALL_ROLE,
      ...mergeOptions(STATIC_ROLES, [...apiRoleNames, ...documents.map((d) => d.role)]),
    ],
    [apiRoleNames, documents],
  );

  const fmtPercent = (n: number) => (Number.isInteger(n) ? String(Math.round(n)) : n.toFixed(1));

  const kpis: { label: string; value: React.ReactNode; sub: React.ReactNode; tone: string; icon: string }[] = [
    {
      label: "Total Employees",
      value: loading ? "—" : stats?.totalEmployees ?? 0,
      sub: loading ? "…" : `+${stats?.newEmployeesThisMonth ?? 0} this month`,
      tone: "",
      icon: "users",
    },
    {
      label: "Documents Approved",
      value: loading ? "—" : stats ? `${fmtPercent(stats.documentsApprovedPercent)}%` : "0%",
      sub: loading ? "…" : stats?.approvalChangeLabel ?? "—",
      tone: "ic-green",
      icon: "file",
    },
    {
      label: "Pending Reviews",
      value: loading ? "—" : stats?.pendingReviews ?? 0,
      sub: loading ? "…" : `${stats?.pendingDueThisWeek ?? 0} due this week`,
      tone: "ic-amber",
      icon: "clock",
    },
    {
      label: "Expired Documents",
      value: loading ? "—" : stats?.expiredDocuments ?? 0,
      sub: "Requires immediate attention",
      tone: "ic-red",
      icon: "alert",
    },
  ];

  return (
    <div className="hv" data-page="employees">
      <UploadDocumentModal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onSubmitted={reloadAfterUpload}
      />

      <div className="ph">
        <div>
          <h1>Documents &amp; Compliance</h1>
          <p>Manage employee documents, compliance, and lifestyle tracking</p>
        </div>
      </div>

      {loadError && !loading && (
        <div className="info amber" role="alert">
          <HvIcon name="alert" />
          {loadError}
        </div>
      )}

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top">
              <span className={cn("k-ico", k.tone)} aria-hidden>
                <HvIcon name={k.icon} />
              </span>
              {k.label}
            </div>
            <div className="k-val">{k.value}</div>
            <div className="k-sub">{k.sub}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="tabs" role="tablist" aria-label="Document repository views">
            {(["overview", "documents"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                className={activeTab === tab ? `on ${tabOnClass}` : undefined}
                onClick={() => setActiveTab(tab)}
              >
                {tab === "overview" ? "Overview" : "Documents"}
              </button>
            ))}
          </div>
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
          <FilterSelect value={department} onChange={setDepartment} options={departmentOptions} />
          <FilterSelect value={role} onChange={setRole} options={roleOptions} />
        </div>

        {activeTab === "documents" && (
          <>
            <div className="ch" style={{ padding: "16px 20px 0", borderTop: "1px solid #f0eef6" }}>
              <h3>Employee Document</h3>
              <p>Manage and track employee document compliance</p>
              <div className="r">
                <button type="button" className="btn primary" onClick={() => setUploadOpen(true)}>
                  <HvIcon name="upload" />
                  Upload document
                </button>
              </div>
            </div>
            <div className="tw">
              <table style={{ minWidth: 900 }}>
                <thead>
                  <tr>
                    {["Employee", "Document", "Type", "Status", "Expiry date", "Actions"].map(
                      (h) => (
                        <th key={h}>{h}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(loading || documentsLoading) && documents.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <div className="empty" role="status"><HvIcon name="clock" />Loading documents…</div>
                      </td>
                    </tr>
                  ) : documents.length === 0 ? (
                    <tr>
                      <td colSpan={6}>
                        <div className="empty">
                          <HvIcon name="file" />
                          No documents match your filters. Try adjusting search or filters, or upload a
                          file to get started.
                        </div>
                      </td>
                    </tr>
                  ) : (
                    documents.map((doc) => (
                      <tr key={doc.id}>
                        <td>
                          <div className="who">
                            <PhotoAvatar
                              name={doc.employeeName}
                              initials={initialsFrom(doc.employeeName)}
                              photo={doc.avatarPhoto}
                              seed={doc.employeeId}
                            />
                            <div>
                              <b>{doc.employeeName}</b>
                              <small>{doc.employeeCode}</small>
                            </div>
                          </div>
                        </td>
                        <td>{doc.documentName}</td>
                        <td>
                          <span className="tag">{doc.documentType}</span>
                        </td>
                        <td>
                          <span className={DOC_STATUS_STYLES[doc.status]}>{doc.status}</span>
                        </td>
                        <td>
                          {doc.expiryDate ? (
                            <span className={doc.status === "Expired" ? "days red" : undefined}>
                              {doc.expiryDate}
                            </span>
                          ) : (
                            <span style={{ color: "var(--muted-2)" }}>—</span>
                          )}
                        </td>
                        <td>
                          <div className="act">
                            <a
                              href={`/api/documents/${doc.id}/download?view=1`}
                              target="_blank"
                              rel="noreferrer"
                              className="ibtn"
                              aria-label="View document"
                            >
                              <HvIcon name="eye" />
                            </a>
                            <a
                              href={`/api/documents/${doc.id}/download`}
                              download
                              className="ibtn"
                              aria-label="Download document"
                            >
                              <HvIcon name="download" />
                            </a>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="pager">
              <span>
                Showing{" "}
                <b>{documentsLoading ? "…" : documents.length}</b>{" "}
                document{documents.length === 1 ? "" : "s"}
                {documentsLoading ? <span> · updating…</span> : null}
              </span>
            </div>
          </>
        )}
      </section>

      {activeTab === "overview" && (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))" }}>
          <section className="card">
            <div className="ch">
              <h3>Recent Activity</h3>
              <p>Latest HR actions and updates</p>
            </div>
            <ul className="list">
              {loading && activity.length === 0 ? (
                <li className="empty" role="status"><HvIcon name="clock" />Loading…</li>
              ) : activity.length === 0 ? (
                <li className="empty"><HvIcon name="inbox" />No recent activity yet.</li>
              ) : (
                activity.map((item) => (
                  <li key={item.id} className="li">
                    <span className={cn(dotClass.base, dotClass[item.dot])} />
                    <span className="t">{item.text}</span>
                  </li>
                ))
              )}
            </ul>
          </section>

          <section className="card">
            <div className="ch">
              <h3>Upcoming Deadlines</h3>
              <p>Important dates and milestones</p>
            </div>
            <ul className="list">
              {loading && deadlines.length === 0 ? (
                <li className="empty" role="status"><HvIcon name="clock" />Loading…</li>
              ) : deadlines.length === 0 ? (
                <li className="empty"><HvIcon name="cal" />No upcoming deadlines in range.</li>
              ) : (
                deadlines.map((item) => (
                  <li key={item.id} className="li">
                    <span className={cn(dotClass.base, dotClass[item.dot])} />
                    <span className="t">{item.text}</span>
                    <span className={DEADLINE_BADGE[item.urgency]}>{item.label}</span>
                  </li>
                ))
              )}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}

export default function DocumentRepositoryPage() {
  return (
    <Suspense
      fallback={
        <div className="hv">
          <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
        </div>
      }
    >
      <DocumentRepositoryContent />
    </Suspense>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

// Markup follows the approved prototype (new screens/recruitment.html); data, API calls and toasts are unchanged.
import JobWorkspace from "@/features/jobs/JobWorkspace";

import { recruitmentNav } from "@/config/recruitment-nav";
import { toast } from "@/lib/toast";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = "Manage Jobs" | "Applications" | "Referrals";
type JobTypeLabel = "FULL-TIME" | "PART-TIME" | "INTERNSHIP" | "CONTRACT";
type JobTypeValue = "FULL_TIME" | "PART_TIME" | "INTERNSHIP" | "CONTRACT";
type AppStatus = "APPLIED" | "IN_REVIEW" | "INTERVIEW" | "OFFERED" | "REJECTED";
type RefStatus = "PENDING" | "HIRED" | "REJECTED";

type AdminJob = {
  id: string;
  title: string;
  type: JobTypeLabel;
  salaryMin: number;
  salaryMax: number;
  company: string;
  location: string;
  department: string;
  logo: "google" | "facebook" | "default";
  isActive: boolean;
  applicationsCount: number;
  referralsCount: number;
  createdOn: string;
};

type AdminApplication = {
  id: string;
  jobTitle: string;
  jobType: JobTypeLabel;
  applicantName: string;
  applicantCode: string;
  applicantEmail: string | null;
  appliedOn: string;
  status: AppStatus;
  statusLabel: string;
};

type AdminReferral = {
  id: string;
  candidateName: string;
  candidateEmail: string;
  role: string;
  referrerName: string;
  jobTitle: string | null;
  referredOn: string;
  status: RefStatus;
  statusLabel: string;
};

// ── Constants ─────────────────────────────────────────────────────────────────

const TABS: Tab[] = ["Manage Jobs", "Applications", "Referrals"];

/**
 * Tab ⇄ `?tab=` slug, shared with the Recruitment sidebar subnav so selecting
 * a section from either place drives the other.
 */
const TAB_BY_SLUG = new Map(
  recruitmentNav.map((item, i) => [item.tab, TABS[i]!] as const),
);
const SLUG_BY_TAB = new Map(
  recruitmentNav.map((item, i) => [TABS[i]!, item.tab] as const),
);

const JOB_TYPE_OPTIONS: { value: JobTypeValue; label: string }[] = [
  { value: "FULL_TIME", label: "Full-time" },
  { value: "PART_TIME", label: "Part-time" },
  { value: "INTERNSHIP", label: "Internship" },
  { value: "CONTRACT", label: "Contract" },
];

const LOGO_OPTIONS: { value: AdminJob["logo"]; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "google", label: "Google" },
  { value: "facebook", label: "Facebook" },
];

const APP_STATUS_OPTIONS: { value: AppStatus; label: string }[] = [
  { value: "APPLIED", label: "Applied" },
  { value: "IN_REVIEW", label: "In Review" },
  { value: "INTERVIEW", label: "Interview" },
  { value: "OFFERED", label: "Offered" },
  { value: "REJECTED", label: "Rejected" },
];

const REF_STATUS_OPTIONS: { value: RefStatus; label: string }[] = [
  { value: "PENDING", label: "Pending" },
  { value: "HIRED", label: "Hired" },
  { value: "REJECTED", label: "Rejected" },
];

const TYPE_BADGE: Record<JobTypeLabel, string> = {
  "FULL-TIME": "bg-emerald-100 text-emerald-700",
  "PART-TIME": "bg-blue-100 text-blue-700",
  INTERNSHIP: "bg-purple-100 text-purple-700",
  CONTRACT: "bg-orange-100 text-orange-700",
};

const TYPE_CHIP: Record<JobTypeLabel, string> = {
  "FULL-TIME": "green",
  "PART-TIME": "blue",
  INTERNSHIP: "teal",
  CONTRACT: "amber",
};

// ── Post Job Modal ────────────────────────────────────────────────────────────

function PostJobModal({ onClose, onCreated }: { onClose: () => void; onCreated: (job: AdminJob) => void }) {
  const [title, setTitle] = useState("");
  const [type, setType] = useState<JobTypeValue>("FULL_TIME");
  const [salaryMin, setSalaryMin] = useState("");
  const [salaryMax, setSalaryMax] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("");
  const [department, setDepartment] = useState("");
  const [logo, setLogo] = useState<AdminJob["logo"]>("default");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/job-openings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          salaryMin: Number(salaryMin) || 0,
          salaryMax: Number(salaryMax) || 0,
          company,
          location,
          department,
          logo,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ?? "Failed to post job");
        return;
      }
      const job = (await res.json()) as AdminJob;
      toast.success("Job opening created successfully");
      onCreated(job);
      onClose();
    } catch {
      toast.error("Failed to post job");
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 transition placeholder:text-slate-400";

  return (
    <div data-ui="overlay"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div data-ui="surface" className="w-full max-w-lg rounded-2xl bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <p className="text-base font-bold text-slate-800">Post a Job</p>
          <button data-ui="button"
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex max-h-[70vh] flex-col gap-4 overflow-y-auto px-6 py-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">Job Title</label>
            <input data-ui="field" value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="E.g. Senior UX Designer" className={inputClass} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Type</label>
              <select data-ui="field" value={type} onChange={(e) => setType(e.target.value as JobTypeValue)} className={inputClass}>
                {JOB_TYPE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Department</label>
              <input data-ui="field" value={department} onChange={(e) => setDepartment(e.target.value)} placeholder="E.g. Engineering" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Salary Min (₹)</label>
              <input data-ui="field" type="number" min={0} value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} placeholder="20000" className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Salary Max (₹)</label>
              <input data-ui="field" type="number" min={0} value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} placeholder="25000" className={inputClass} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Company</label>
              <input data-ui="field" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="E.g. Hirava Inc." className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-500">Location</label>
              <input data-ui="field" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="E.g. Hyderabad, Telangana" className={inputClass} />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">Logo</label>
            <select data-ui="field" value={logo} onChange={(e) => setLogo(e.target.value as AdminJob["logo"])} className={inputClass}>
              {LOGO_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button data-ui="button" type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
              Cancel
            </button>
            <button data-ui="button" data-variant="primary" type="submit" disabled={submitting} className="rounded-xl bg-violet-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-violet-600 transition disabled:opacity-60">
              {submitting ? "Posting…" : "Post Job"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Manage Jobs tab ───────────────────────────────────────────────────────────

function ManageJobsTab({
  jobs,
  onCreated,
  onToggle,
  onDelete,
}: {
  jobs: AdminJob[];
  onCreated: (job: AdminJob) => void;
  onToggle: (job: AdminJob) => void;
  onDelete: (id: string) => void;
}) {
  const [showPost, setShowPost] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 data-ui="section-title" className="text-base font-bold text-slate-800">Job Openings</h2>
          <p className="text-sm text-slate-500">Post new roles and manage what employees see.</p>
        </div>
        <button data-ui="button" data-variant="primary"
          type="button"
          onClick={() => setShowPost(true)}
          className="rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-violet-600 transition"
        >
          + Post a Job
        </button>
      </div>

      <div data-ui="surface" className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table data-ui="table" className="w-full min-w-[760px] border-collapse">
            <thead>
              <tr>
                {["Title", "Type", "Department", "Salary", "Applicants", "Referrals", "Status", "Actions"].map((h) => (
                  <th key={h} className="px-5 py-3 text-left text-sm font-semibold whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-sm text-slate-500">
                    No job openings yet. Post one to get started.
                  </td>
                </tr>
              ) : (
                jobs.map((j) => (
                  <tr key={j.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60 transition">
                    <td className="px-5 py-4 text-sm font-semibold text-slate-800">{j.title}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${TYPE_BADGE[j.type]}`}>{j.type}</span>
                    </td>
                    <td className="px-5 py-4 text-sm text-slate-700">{j.department || "—"}</td>
                    <td className="px-5 py-4 text-sm text-slate-700 whitespace-nowrap">
                      ₹{j.salaryMin.toLocaleString("en-IN")} – ₹{j.salaryMax.toLocaleString("en-IN")}
                    </td>
                    <td className="px-5 py-4 text-sm font-medium text-violet-500">{j.applicationsCount}</td>
                    <td className="px-5 py-4 text-sm font-medium text-violet-500">{j.referralsCount}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${j.isActive ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>
                        {j.isActive ? "Active" : "Closed"}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button data-ui="button"
                          type="button"
                          onClick={() => onToggle(j)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition whitespace-nowrap"
                        >
                          {j.isActive ? "Close" : "Reopen"}
                        </button>
                        <button data-ui="button"
                          type="button"
                          onClick={() => onDelete(j.id)}
                          className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 transition"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showPost && <PostJobModal onClose={() => setShowPost(false)} onCreated={onCreated} />}
    </div>
  );
}

// ── Applications tab ──────────────────────────────────────────────────────────

function ApplicationsTab({
  applications,
  onStatusChange,
}: {
  applications: AdminApplication[];
  onStatusChange: (id: string, status: AppStatus) => void;
}) {
  return (
    <section className="card flush">
      <div className="ch"><h3>All Applications</h3></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table data-ui="table">
          <thead><tr>{["Applicant", "Job", "Type", "Applied On", "Status"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {applications.length === 0 ? (
              <tr><td colSpan={5}><div className="empty"><HvIcon name="file" />No applications yet.</div></td></tr>
            ) : (
              applications.map((a) => (
                <tr key={a.id}>
                  <td><div className="who"><div><b>{a.applicantName || a.applicantCode}</b><small>{a.applicantCode}{a.applicantEmail ? ` · ${a.applicantEmail}` : ""}</small></div></div></td>
                  <td>{a.jobTitle}</td>
                  <td><span className={`chip ${TYPE_CHIP[a.jobType]}`}>{a.jobType}</span></td>
                  <td style={{ whiteSpace: "nowrap" }}>{a.appliedOn}</td>
                  <td>
                    <select data-ui="field" className="input" style={{ height: 32 }} aria-label={`Status for ${a.applicantName || a.applicantCode}`}
                      value={a.status} onChange={(e) => onStatusChange(a.id, e.target.value as AppStatus)}>
                      {APP_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Referrals tab ─────────────────────────────────────────────────────────────

function ReferralsTab({
  referrals,
  onStatusChange,
}: {
  referrals: AdminReferral[];
  onStatusChange: (id: string, status: RefStatus) => void;
}) {
  return (
    <section className="card flush">
      <div className="ch"><h3>All Referrals</h3></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table data-ui="table">
          <thead><tr>{["Candidate", "Role", "Referred By", "Referred On", "Status"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {referrals.length === 0 ? (
              <tr><td colSpan={5}><div className="empty"><HvIcon name="users" />No referrals yet.</div></td></tr>
            ) : (
              referrals.map((r) => (
                <tr key={r.id}>
                  <td><div className="who"><div><b>{r.candidateName}</b><small>{r.candidateEmail}</small></div></div></td>
                  <td>{r.role}</td>
                  <td>{r.referrerName}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.referredOn}</td>
                  <td>
                    <select data-ui="field" className="input" style={{ height: 32 }} aria-label={`Status for ${r.candidateName}`}
                      value={r.status} onChange={(e) => onStatusChange(r.id, e.target.value as RefStatus)}>
                      {REF_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

/**
 * `useSearchParams` opts the tree into client-side rendering, so it needs a
 * Suspense boundary or the route cannot be prerendered at build time.
 */
export default function AdminRecruitmentPage() {
  return (
    <Suspense fallback={null}>
      <AdminRecruitmentPageInner />
    </Suspense>
  );
}

function AdminRecruitmentPageInner() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // The URL is the source of truth, so the sidebar subnav and this tab strip
  // never disagree. Clicking a tab rewrites `?tab=` instead of holding state.
  const activeTab: Tab = TAB_BY_SLUG.get(searchParams.get("tab") ?? "") ?? "Manage Jobs";
  const setActiveTab = useCallback(
    (tab: Tab) => {
      router.replace(`${pathname}?tab=${SLUG_BY_TAB.get(tab)}`, { scroll: false });
    },
    [router, pathname],
  );
  const [jobs, setJobs] = useState<AdminJob[]>([]);
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [referrals, setReferrals] = useState<AdminReferral[]>([]);

  const loadJobs = useCallback(async () => {
    const res = await fetch("/api/admin/job-openings", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { jobs?: AdminJob[] };
    setJobs(data.jobs ?? []);
  }, []);

  const loadApplications = useCallback(async () => {
    const res = await fetch("/api/admin/job-applications", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { applications?: AdminApplication[] };
    setApplications(data.applications ?? []);
  }, []);

  const loadReferrals = useCallback(async () => {
    const res = await fetch("/api/admin/job-referrals", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { referrals?: AdminReferral[] };
    setReferrals(data.referrals ?? []);
  }, []);

  useEffect(() => {
    void loadJobs();
    void loadApplications();
    void loadReferrals();
  }, [loadJobs, loadApplications, loadReferrals]);

  const handleCreated = useCallback((job: AdminJob) => {
    setJobs((prev) => [job, ...prev]);
  }, []);

  const handleToggle = useCallback(async (job: AdminJob) => {
    const res = await fetch(`/api/admin/job-openings/${job.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !job.isActive }),
    });
    if (!res.ok) {
      toast.error("Failed to update job");
      return;
    }
    const updated = (await res.json()) as AdminJob;
    toast.success("Job opening updated successfully");
    setJobs((prev) => prev.map((j) => (j.id === updated.id ? updated : j)));
  }, []);

  const handleDelete = useCallback(async (id: string) => {
    if (!window.confirm("Delete this job opening? Its applications will also be removed.")) return;
    const res = await fetch(`/api/admin/job-openings/${id}`, { method: "DELETE" });
    if (!res.ok) {
      toast.error("Failed to delete job");
      return;
    }
    toast.success("Job opening deleted successfully");
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }, []);

  const handleAppStatus = useCallback(async (id: string, status: AppStatus) => {
    const res = await fetch(`/api/admin/job-applications/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("Failed to update status");
      return;
    }
    const updated = (await res.json()) as AdminApplication;
    setApplications((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
  }, []);

  const handleRefStatus = useCallback(async (id: string, status: RefStatus) => {
    const res = await fetch(`/api/admin/job-referrals/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      toast.error("Failed to update status");
      return;
    }
    const updated = (await res.json()) as AdminReferral;
    setReferrals((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
  }, []);

  const activeJobs = jobs.filter((j) => j.isActive).length;

  const kpis = [
    { label: "Total Jobs", icon: "brief", tone: "", value: jobs.length },
    { label: "Active Jobs", icon: "check", tone: "ic-green", value: activeJobs },
    { label: "Applications", icon: "file", tone: "ic-blue", value: applications.length },
    { label: "Referrals", icon: "users", tone: "ic-amber", value: referrals.length },
  ];

  return (
    <div className="hv" data-page="recruitment">
      <div className="ph"><div><h1 data-ui="title">Recruitment</h1><p>Post jobs, review applications, and manage referrals.</p></div></div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val"><CountUp value={k.value} /></div>
          </div>
        ))}
      </div>

      <div className="tabs" role="tablist" aria-label="Recruitment sections">
        {TABS.map((tab) => (
          <button data-ui="button" key={tab} type="button" role="tab" aria-selected={activeTab === tab}
            className={activeTab === tab ? "on" : ""}
            style={activeTab === tab ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined}
            onClick={() => setActiveTab(tab)}>
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Manage Jobs" && <JobWorkspace embedded />}
      {activeTab === "Applications" && <ApplicationsTab applications={applications} onStatusChange={handleAppStatus} />}
      {activeTab === "Referrals" && <ReferralsTab referrals={referrals} onStatusChange={handleRefStatus} />}
    </div>
  );
}

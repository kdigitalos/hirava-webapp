"use client";

// Employee job openings. No prototype exists for this screen, so it uses the approved design language
// (new screens/jobs.html, recruitment.html): header, KPI strip, pill tabs, filters in the card toolbar,
// tables in `card flush` + `tw`, status chips and `modal` pop-ups. Data, API calls and toasts are unchanged.
import { useCallback, useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { toast } from "@/lib/toast";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab = "Job Openings" | "My Applications" | "Referrals";
type JobType = "FULL-TIME" | "PART-TIME" | "INTERNSHIP" | "CONTRACT";
type AppStatus = "Applied" | "In Review" | "Interview" | "Rejected" | "Offered";

type Job = {
  id: string;
  title: string;
  type: JobType;
  salaryMin: number;
  salaryMax: number;
  company: string;
  location: string;
  department: string;
  logo: "google" | "facebook" | "default";
};

type Application = {
  id: string;
  title: string;
  type: JobType;
  company: string;
  appliedOn: string;
  status: AppStatus;
};

type Referral = {
  id: string;
  name: string;
  email: string;
  role: string;
  referredOn: string;
  status: "Pending" | "Hired" | "Rejected";
};

// ── Filter options ────────────────────────────────────────────────────────────

// Departments and locations come from the open jobs themselves, so a filter never offers one the company does not have.
const TYPES_LIST  = ["All Types", "FULL-TIME", "PART-TIME", "INTERNSHIP", "CONTRACT"];
const distinct = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

// ── Helpers ───────────────────────────────────────────────────────────────────

const TYPE_CHIP: Record<JobType, string> = {
  "FULL-TIME":  "green",
  "PART-TIME":  "blue",
  "INTERNSHIP": "teal",
  "CONTRACT":   "amber",
};

const APP_STATUS_CHIP: Record<AppStatus, string> = {
  Applied:     "grey",
  "In Review": "amber",
  Interview:   "blue",
  Offered:     "green",
  Rejected:    "red",
};

const REFERRAL_CHIP: Record<"Pending" | "Hired" | "Rejected", string> = {
  Pending:  "amber",
  Hired:    "green",
  Rejected: "red",
};

/** No bookmark icon in the prototype set, so this one stays inline. */
function IconBookmark({ saved }: { saved: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden
      fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
      style={{ color: saved ? "var(--purple)" : "#b4adc6" }}>
      <path d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
    </svg>
  );
}

// ── Company logos ─────────────────────────────────────────────────────────────

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-label="Google">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
    </svg>
  );
}

function FacebookLogo() {
  return (
    <svg viewBox="0 0 48 48" className="h-8 w-8" aria-label="Facebook">
      <path fill="#1877F2" d="M48 24C48 10.745 37.255 0 24 0S0 10.745 0 24c0 11.979 8.776 21.908 20.25 23.708V30.938h-6.094V24h6.094v-5.291c0-6.018 3.584-9.34 9.066-9.34 2.626 0 5.372.469 5.372.469v5.906h-3.026c-2.981 0-3.912 1.85-3.912 3.75V24h6.656l-1.063 6.938H27.75v16.77C39.224 45.908 48 35.979 48 24z"/>
    </svg>
  );
}

function CompanyLogo({ type }: { type: "google" | "facebook" | "default" }) {
  if (type === "google")   return <GoogleLogo />;
  if (type === "facebook") return <FacebookLogo />;
  return (
    <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold" style={{ background: "var(--purple-soft)", color: "var(--purple)" }}>
      Co
    </div>
  );
}


// ── Modal shell ───────────────────────────────────────────────────────────────

function Modal({ title, subtitle, icon, onClose, children }: { title: string; subtitle?: string; icon: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <>
      <div className="scrim open" data-ui="overlay" onClick={onClose} />
      <div className="modal open" role="dialog" aria-modal="true" aria-label={title} style={{ width: "min(480px,calc(100vw - 24px))" }}>
        <div className="dh">
          <span className="sq"><HvIcon name={icon} /></span>
          <div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>
          <button data-ui="button" type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>
        {children}
      </div>
    </>
  );
}

function Submitted({ title, text, onDone }: { title: string; text?: string; onDone?: () => void }) {
  return (
    <div className="db" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "36px 20px", textAlign: "center" }}>
      <span className="sq ic-green" style={{ width: 52, height: 52, borderRadius: "50%" }}><HvIcon name="check" size={24} /></span>
      <p style={{ fontSize: 15, fontWeight: 700 }}>{title}</p>
      {text && <p style={{ fontSize: 12.5, color: "var(--muted)" }}>{text}</p>}
      {onDone && <button data-ui="button" data-variant="primary" type="button" className="btn primary" onClick={onDone}>Done</button>}
    </div>
  );
}

// ── Job card ──────────────────────────────────────────────────────────────────

function JobCard({ job, saved, onToggleSave, onApply }: {
  job: Job;
  saved: boolean;
  onToggleSave: () => void;
  onApply: () => void;
}) {
  return (
    <div className="card lift" style={{ padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <div style={{ minWidth: 0 }}>
          <b style={{ display: "block", fontSize: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{job.title}</b>
          <div style={{ marginTop: 6, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
            <span className={`chip ${TYPE_CHIP[job.type]}`}>{job.type}</span>
            <span style={{ fontSize: 12, color: "var(--muted)" }}>
              Salary: ₹{job.salaryMin.toLocaleString("en-IN")} - ₹{job.salaryMax.toLocaleString("en-IN")}
            </span>
          </div>
        </div>
        <button data-ui="button" type="button" className="ibtn" onClick={onToggleSave} aria-label={saved ? "Unsave job" : "Save job"}>
          <IconBookmark saved={saved} />
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <CompanyLogo type={job.logo} />
        <div style={{ minWidth: 0 }}>
          <b style={{ display: "block", fontSize: 13, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{job.company}</b>
          <small style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 11.5, color: "var(--muted)", marginTop: 2 }}>
            <HvIcon name="pin" size={13} />
            {job.location}
          </small>
        </div>
      </div>

      <button data-ui="button" data-variant="primary" type="button" className="btn primary" style={{ justifyContent: "center", marginTop: "auto" }} onClick={onApply}>
        Apply Now
      </button>
    </div>
  );
}

// ── Apply Modal ───────────────────────────────────────────────────────────────

function ApplyModal({ job, onClose, onApplied }: { job: Job; onClose: () => void; onApplied: () => void }) {
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cover, setCover] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/job-applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobOpeningId: job.id, coverLetter: cover }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ?? "Failed to submit application");
        return;
      }
      setSubmitted(true);
      onApplied();
    } catch {
      toast.error("Failed to submit application");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title={job.title} subtitle={`${job.company} · ${job.location}`} icon="brief" onClose={onClose}>
      {submitted ? (
        <Submitted title="Application Submitted!" text="We'll notify you about the next steps." onDone={onClose} />
      ) : (
        <form onSubmit={handleSubmit} style={{ display: "contents" }}>
          <div className="db">
            <div className="form" style={{ gridTemplateColumns: "1fr" }}>
              <div className="f"><label htmlFor="apply-cover">Cover Letter (optional)</label>
                <textarea id="apply-cover" data-ui="field" value={cover} onChange={(e) => setCover(e.target.value)} rows={4}
                  placeholder="Tell us why you're a great fit..." style={{ resize: "none" }} /></div>
            </div>
          </div>
          <div className="df">
            <button data-ui="button" type="button" className="btn" onClick={onClose}>Cancel</button>
            <button data-ui="button" data-variant="primary" type="submit" className="btn primary" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Application"}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}

// ── Job Openings Tab ──────────────────────────────────────────────────────────

function JobOpeningsTab({ jobs, onApplied }: { jobs: Job[]; onApplied: () => void }) {
  const [dept,     setDept]     = useState("All Departments");
  const [type,     setType]     = useState("All Types");
  const [location, setLocation] = useState("All Locations");
  const [search,   setSearch]   = useState("");
  const [saved,    setSaved]    = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState<Job | null>(null);

  const filtered = jobs.filter((j) => {
    const matchDept   = dept     === "All Departments" || j.department === dept;
    const matchType   = type     === "All Types"       || j.type === type;
    const matchLoc    = location === "All Locations"   || j.location === location;
    const matchSearch = j.title.toLowerCase().includes(search.toLowerCase());
    return matchDept && matchType && matchLoc && matchSearch;
  });

  function toggleSave(id: string) {
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  const filters: [string, string[], (v: string) => void, string][] = [
    [dept, ["All Departments", ...distinct(jobs.map((j) => j.department))], setDept, "Department"],
    [type, TYPES_LIST, setType, "Type"],
    [location, ["All Locations", ...distinct(jobs.map((j) => j.location))], setLocation, "Location"],
  ];

  return (
    <section className="card flush">
      <div className="toolbar">
        {filters.map(([value, options, onChange, label]) => (
          <select key={label} data-ui="field" className="input" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
            {options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
          </select>
        ))}
        <div className="in-ico" style={{ flex: 1, minWidth: 220 }}>
          <HvIcon name="search" />
          <input data-ui="field" type="text" className="input" style={{ width: "100%" }} aria-label="Search jobs"
            value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search jobs by title or keyword..." />
        </div>
      </div>

      <div style={{ padding: "0 20px 20px" }}>
        {filtered.length === 0 ? (
          <div className="empty"><HvIcon name="brief" />No jobs found matching your filters.</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(260px,1fr))", gap: 14 }}>
            {filtered.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                saved={saved.has(job.id)}
                onToggleSave={() => toggleSave(job.id)}
                onApply={() => setApplying(job)}
              />
            ))}
          </div>
        )}
      </div>

      {applying && (
        <ApplyModal
          job={applying}
          onClose={() => setApplying(null)}
          onApplied={onApplied}
        />
      )}
    </section>
  );
}

// ── My Applications Tab ───────────────────────────────────────────────────────

function MyApplicationsTab({ applications }: { applications: Application[] }) {
  return (
    <section className="card flush">
      <div className="ch"><h3 data-ui="section-title">Application History</h3></div>
      <div className="mini" style={{ padding: "0 20px" }}>
        {[
          { label: "Total Applied", value: applications.length },
          { label: "In Progress",   value: applications.filter((a) => ["In Review","Interview"].includes(a.status)).length },
          { label: "Offered",       value: applications.filter((a) => a.status === "Offered").length },
          { label: "Rejected",      value: applications.filter((a) => a.status === "Rejected").length },
        ].map((s) => <div key={s.label}><b><CountUp value={s.value} /></b><small>{s.label}</small></div>)}
      </div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table data-ui="table">
          <thead><tr>{["Job Title", "Type", "Company", "Applied On", "Status"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {applications.length === 0 ? (
              <tr><td colSpan={5}><div className="empty"><HvIcon name="file" />You haven&apos;t applied to any jobs yet.</div></td></tr>
            ) : (
              applications.map((a) => (
                <tr key={a.id}>
                  <td><b>{a.title}</b></td>
                  <td><span className={`chip ${TYPE_CHIP[a.type]}`}>{a.type}</span></td>
                  <td>{a.company}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{a.appliedOn}</td>
                  <td><span className={`chip dot ${APP_STATUS_CHIP[a.status]}`}>{a.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// ── Referrals Tab ─────────────────────────────────────────────────────────────

function ReferralsTab({ referrals, onReferred }: { referrals: Referral[]; onReferred: () => void }) {
  const [showForm, setShowForm] = useState(false);
  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [role,     setRole]     = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/job-referrals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidateName: name, candidateEmail: email, role }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        toast.error(data?.error ?? "Failed to submit referral");
        return;
      }
      setSubmitted(true);
      onReferred();
      setTimeout(() => { setShowForm(false); setSubmitted(false); setName(""); setEmail(""); setRole(""); }, 1800);
    } catch {
      toast.error("Failed to submit referral");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="card flush">
      <div className="ch">
        <div><h3 data-ui="section-title">My Referrals</h3><p style={{ margin: "2px 0 0" }}>Refer talented people and earn referral bonuses</p></div>
        <div className="r">
          <button data-ui="button" data-variant="primary" type="button" className="btn primary sm" onClick={() => setShowForm(true)}>
            <HvIcon name="plus" />Refer Someone
          </button>
        </div>
      </div>
      <div className="mini" style={{ padding: "0 20px" }}>
        {[
          { label: "Total Referrals", value: referrals.length },
          { label: "Hired",           value: referrals.filter((r) => r.status === "Hired").length },
          { label: "Pending",         value: referrals.filter((r) => r.status === "Pending").length },
        ].map((s) => <div key={s.label}><b><CountUp value={s.value} /></b><small>{s.label}</small></div>)}
      </div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table data-ui="table">
          <thead><tr>{["Name", "Email", "Role", "Referred On", "Status"].map((h) => <th key={h}>{h}</th>)}</tr></thead>
          <tbody>
            {referrals.length === 0 ? (
              <tr><td colSpan={5}><div className="empty"><HvIcon name="users" />No referrals yet. Refer someone to get started.</div></td></tr>
            ) : (
              referrals.map((r) => (
                <tr key={r.id}>
                  <td><b>{r.name}</b></td>
                  <td>{r.email}</td>
                  <td>{r.role}</td>
                  <td style={{ whiteSpace: "nowrap" }}>{r.referredOn}</td>
                  <td><span className={`chip dot ${REFERRAL_CHIP[r.status]}`}>{r.status}</span></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showForm && (
        <Modal title="Refer Someone" icon="userplus" onClose={() => setShowForm(false)}>
          {submitted ? (
            <Submitted title="Referral Submitted!" />
          ) : (
            <form onSubmit={handleSubmit} style={{ display: "contents" }}>
              <div className="db">
                <div className="form" style={{ gridTemplateColumns: "1fr" }}>
                  {[
                    { label: "Full Name",   value: name,  setter: setName,  placeholder: "Enter candidate name"  },
                    { label: "Email",       value: email, setter: setEmail, placeholder: "Enter email address"    },
                    { label: "Role / Position", value: role,  setter: setRole,  placeholder: "E.g. Software Engineer" },
                  ].map((f) => (
                    <div key={f.label} className="f">
                      <label htmlFor={`refer-${f.label}`}>{f.label} <i>*</i></label>
                      <input id={`refer-${f.label}`} data-ui="field" className="input"
                        type={f.label === "Email" ? "email" : "text"}
                        value={f.value}
                        onChange={(e) => f.setter(e.target.value)}
                        placeholder={f.placeholder}
                        required
                      />
                    </div>
                  ))}
                </div>
              </div>
              <div className="df">
                <button data-ui="button" type="button" className="btn" onClick={() => setShowForm(false)}>Cancel</button>
                <button data-ui="button" data-variant="primary" type="submit" className="btn primary" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit Referral"}
                </button>
              </div>
            </form>
          )}
        </Modal>
      )}
    </section>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

const TABS: Tab[] = ["Job Openings", "My Applications", "Referrals"];

const TAB_ICONS: Record<Tab, string> = {
  "Job Openings":    "grid",
  "My Applications": "list",
  "Referrals":       "users",
};

export default function JobOpeningsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Job Openings");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);

  const loadJobs = useCallback(async () => {
    const res = await fetch("/api/job-openings", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { jobs?: Job[] };
    setJobs(data.jobs ?? []);
  }, []);

  const loadApplications = useCallback(async () => {
    const res = await fetch("/api/job-applications", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { applications?: Application[] };
    setApplications(data.applications ?? []);
  }, []);

  const loadReferrals = useCallback(async () => {
    const res = await fetch("/api/job-referrals", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as { referrals?: Referral[] };
    setReferrals(data.referrals ?? []);
  }, []);

  useEffect(() => {
    void loadJobs();
    void loadApplications();
    void loadReferrals();
  }, [loadJobs, loadApplications, loadReferrals]);

  const kpis = [
    { label: "Open Positions",     icon: "brief", tone: "",         value: jobs.length },
    { label: "Departments Hiring", icon: "users", tone: "ic-blue",  value: new Set(jobs.map((j) => j.department)).size },
    { label: "My Applications",    icon: "file",  tone: "ic-green", value: applications.length },
    { label: "My referrals",       icon: "copy",  tone: "ic-amber", value: referrals.length },
  ];

  return (
    <div className="hv" data-page="employee-jobs">
      <div className="ph"><div><h1>Job Openings</h1></div></div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val"><CountUp value={k.value} /></div>
          </div>
        ))}
      </div>

      <div className="tabs" role="tablist" aria-label="Job openings sections">
        {TABS.map((tab) => (
          <button data-ui="button" key={tab} type="button" role="tab" aria-selected={activeTab === tab}
            className={activeTab === tab ? "on" : ""}
            style={activeTab === tab ? { background: "#fff", boxShadow: "0 2px 6px #33265b14" } : undefined}
            onClick={() => setActiveTab(tab)}>
            <HvIcon name={TAB_ICONS[tab]} size={14} />
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Job Openings"    && <JobOpeningsTab jobs={jobs} onApplied={loadApplications} />}
      {activeTab === "My Applications" && <MyApplicationsTab applications={applications} />}
      {activeTab === "Referrals"       && <ReferralsTab referrals={referrals} onReferred={loadReferrals} />}
    </div>
  );
}

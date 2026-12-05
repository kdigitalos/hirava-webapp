"use client";

// Job openings list, new/edit form and job record. Markup and classes follow the approved prototypes
// (new screens/jobs.html, job-new.html, job-detail.html); data, API calls, permissions and messages are unchanged.
import Link from "next/link";
import "./job-workspace.css";
import { HvIcon } from "@/features/hv/HvIcon";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { ApplicationQuestions, savedQuestions } from "./ApplicationQuestions";
import { PublicApplicationLink } from "./PublicApplicationLink";
import { CandidateRecommendations } from "./CandidateRecommendations";
import { JobDistribution } from "./JobDistribution";
import { RecruiterDraft } from "./RecruiterDraft";
import { aiStyles as ui } from "../ai/Assistant";
import { currencyHelp, JobRequestError, jobRequestError, validateJobAmounts, type FieldErrors } from "./job-validation";
import { hasRole } from "@/lib/roles";
import { InterviewRoundsField, JobInterviewRounds } from "./InterviewRoundsEditor";
import { classicRounds, cleanRounds, defaultRounds, roundsSummary, savedRounds, type InterviewRound } from "./rounds";

type Job = { id: string; legacy_id: number; title: string; description: string; position_id: string;
  requested_by: string; status: string; version: number; job_details: Record<string, unknown> };
type Option = { id: string; name?: string; title?: string; capacity?: number; manager_id?: string };
type Actor = { id: string; role: string; roles?: string[] };
/** Status chip colours, as in the prototype's job list. */
const statusChip: Record<string, string> = { draft: "grey", submitted: "amber", approved: "blue", published: "green", closed: "grey" };
const StatusChip = ({ status }: { status: string }) => <span className={`chip dot ${statusChip[status] ?? "grey"}`}>{status}</span>;
const dropdownOptions: Record<string, readonly string[]> = {
  job_type: ["Full-Time", "Contract", "Free-lancing"],
  work_mode: ["Work from Home", "Hybrid", "Work from Office"],
  experience_years: Array.from({ length: 51 }, (_, years) => String(years)),
  notice_period: ["Immediate", "15 days", "30 days", "60 days", "90 days", "Negotiable"],
  currency: ["INR", "USD", "EUR", "GBP", "AED", "SAR", "SGD", "AUD", "CAD", "NZD", "JPY", "CHF", "CNY", "HKD", "ZAR"],
};
function dropdownValue(key: string, value: unknown): string {
  const text = String(value ?? "");
  const aliases: Record<string, Record<string, string>> = {
    job_type: { fulltime: "Full-Time", contract: "Contract", freelance: "Free-lancing", freelancing: "Free-lancing" },
    work_mode: { remote: "Work from Home", wfh: "Work from Home", workfromhome: "Work from Home", hybrid: "Hybrid", onsite: "Work from Office", office: "Work from Office", wfo: "Work from Office", workfromoffice: "Work from Office" },
  };
  return aliases[key]?.[text.toLowerCase().replace(/[\s_-]/g, "")] ?? text;
}

/** Budget with its currency, e.g. "₹44,00,000"; "—" when not set. */
function formatBudget(details: Record<string, unknown>): string {
  const amount = details.budget;
  if (amount === undefined || amount === null || String(amount).trim() === "" || !Number.isFinite(Number(amount))) return "—";
  const currency = String(details.currency ?? "").toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) return Number(amount).toLocaleString();
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount));
  } catch { return `${currency} ${Number(amount).toLocaleString()}`; }
}
/** A stored yyyy-mm-dd date as "15 Dec 2026"; "—" when not set. */
function formatDay(value: unknown): string {
  const text = String(value ?? "");
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return text.trim() || "—";
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

/** Overview tab: key facts, interview rounds and the description, stacked full width (prototype job-detail.html). */
function JobOverview({ job, rounds }: { job: Job; rounds: ReactNode }) {
  const details = job.job_details;
  const skills = Array.isArray(details.required_skills) ? details.required_skills.map(String).filter(Boolean) : [];
  const salary = details.salary_min || details.salary_max
    ? `${details.salary_min ?? "—"} – ${details.salary_max ?? "—"}${details.currency ? ` ${details.currency}` : ""}` : "";
  const facts = ([["Department", details.department], ["Job type", details.job_type], ["Experience (years)", details.experience_years],
    ["Hiring due date", details.hiring_due_date], ["Salary range", salary]] as const)
    .filter(([, value]) => value !== undefined && value !== null && String(value).trim() !== "");
  return <div className="col">
    <section className="card">
      <div className="ch"><h3>Role at a glance</h3>
        {skills.length > 0 && <div className="r" aria-label="Required skills"><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>{skills.map(skill => <span key={skill} className="tag">{skill}</span>)}</div></div>}</div>
      {facts.length > 0 ? <div className="kv2" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))" }}>{facts.map(([label, value]) => <div key={label}><small>{label}</small><b>{String(value)}</b></div>)}</div>
        : !skills.length && <div className="empty"><HvIcon name="file" />No role details yet. Add them from Edit.</div>}
    </section>
    {rounds}
    <section className="card"><div className="ch"><h3>Job description</h3></div><p className="job-text">{job.description}</p></section>
  </div>;
}

/** AI draft panel, then the "Description and skills" card (prototype job-new.html order). */
function JobDescriptionField({ showAI, description, onChange, children }: { showAI: boolean; description: string; onChange: (value: string) => void; children: ReactNode }) {
  const [applied, setApplied] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  return <>
    {showAI && <RecruiterDraft kind="job-description" onUseDraft={text => {
      onChange(text);
      setApplied(true);
      requestAnimationFrame(() => {
        field.current?.focus({ preventScroll: true });
        field.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }} />}
    <section className="card">
      <div className="ch"><h3>Description and skills</h3></div>
      <div className="form">
        <div className="f full"><label htmlFor="job-description">Job description <i>*</i></label><textarea id="job-description" data-ui="field" ref={field} name="description" required maxLength={20000} rows={6}
          value={description} onChange={event => onChange(event.target.value)} style={{ minHeight: 160, scrollMarginTop: 112 }} className={applied ? ui.applied : undefined} /></div>
        {applied && <div role="status" className="info green full"><HvIcon name="check" />AI draft applied. Review your changes and save the job when ready.</div>}
        {children}
      </div>
    </section>
  </>;
}

async function api<T>(path: string, body?: unknown, method = "GET"): Promise<T> {
  const response = await fetch(`/api/v1${path}`, { method, cache: "no-store",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body) });
  const value = await response.json();
  if (!response.ok) throw jobRequestError(value.detail, fieldLabels);
  return value as T;
}

const detailFields = [
  ["company_name", "Company", "text"], ["department", "Department", "text"],
  ["location", "Location", "text"], ["job_type", "Job type", "select"],
  ["work_mode", "Work mode", "select"], ["experience_years", "Experience required (years)", "select"],
  ["notice_period", "Notice period", "select"], ["job_link", "Job link", "url"],
  ["hiring_due_date", "Hiring due date", "date"], ["date_opened", "Date opened", "date"],
  ["target_date", "Target date", "date"], ["budget", "Budget", "number"],
  ["salary_min", "Minimum salary", "number"], ["salary_max", "Maximum salary", "number"],
  ["currency", "Currency", "select"],
] as const;
const fieldLabels: Record<string, string> = { ...Object.fromEntries(detailFields.map(([key, label]) => [key, label])),
  title: "Title", description: "Job description", position_id: "Position", no_of_openings: "Number of positions", recruiter_id: "Recruiter",
  extra_fields: "Custom form fields", required_skills: "Required skills", hiring_flow: "Hiring stages / flow", interview_rounds: "Interview rounds",
  name: "Department name", capacity: "Capacity", reason: "Reason" };

function focusField(form: HTMLFormElement, errors: FieldErrors) {
  const field = form.elements.namedItem(Object.keys(errors)[0]);
  if (field instanceof HTMLElement) field.focus();
}

/** `embedded`: the list sits inside another page (HRMS Recruitment), so its title moves into the table card. */
export default function JobWorkspace({ initialAlias, startNew = false, embedded = false }: { initialAlias?: string; startNew?: boolean; embedded?: boolean }) {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [actor, setActor] = useState<Actor>();
  const [recruiters, setRecruiters] = useState<Option[]>([]);
  const [selected, setSelected] = useState<Job | null>(null);
  // "Duplicate as new job" prefills a new draft from an existing job without editing that job.
  const [template, setTemplate] = useState<Job | null>(null);
  const source = selected ?? template;
  const router = useRouter();
  const params = useSearchParams();
  const editing = startNew || (params.get("edit") === "true" && selected?.status === "draft");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");
  const [tab, setTab] = useState<string | null>(null);
  const editor = useRef<HTMLFormElement>(null);
  const [description, setDescription] = useState("");
  const [openings, setOpenings] = useState(1);
  const [openingsEdited, setOpeningsEdited] = useState(false);
  const [document, setDocument] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [importWarnings, setImportWarnings] = useState<string[]>([]);
  const [importStatus, setImportStatus] = useState<"idle" | "selected" | "reading" | "complete" | "failed">("idle");
  const [filledCount, setFilledCount] = useState(0);
  const [dropdowns, setDropdowns] = useState<Record<string, string>>({ job_type: "", work_mode: "", experience_years: "", notice_period: "", currency: "" });
  const canWrite = hasRole(actor, "admin", "recruiter", "manager");
  const canApprove = hasRole(actor, "admin", "hr");
  // Admins may approve their own requests; HR needs a different approver.
  const canApproveSelected = canApprove && selected?.status === "submitted" && (hasRole(actor, "admin") || selected.requested_by !== actor?.id);
  const canCloseSelected = hasRole(actor, "admin", "recruiter") && !!selected && ["approved", "published"].includes(selected.status);

  const recruiterName = (id: unknown) => typeof id === "string" && id ? recruiters.find(person => person.id === id)?.name : undefined;
  /** The job's own link when set; otherwise the public application page once the job is published. */
  const jobLink = (job: Job): { href: string; label: string } | null => {
    const own = String(job.job_details.job_link ?? "").trim();
    if (/^https?:\/\//i.test(own)) {
      const short = own.replace(/^https?:\/\/(www\.)?/i, "");
      return { href: own, label: short.length > 32 ? `${short.slice(0, 32)}…` : short };
    }
    return job.status === "published" && job.legacy_id ? { href: `/careers/apply/${job.legacy_id}`, label: `careers/apply/${job.legacy_id}` } : null;
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await api<Job[]>(`/rms/requisitions?limit=50&offset=${offset}&search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}`);
      setJobs(result);
    } catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, [offset, search, status]);
  useEffect(() => { const timer = setTimeout(() => void load(), 200); return () => clearTimeout(timer); }, [load]);
  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        const [me, people] = await Promise.all([api<Actor>("/auth/me"), api<Option[]>("/rms/recruiters")]);
        if (!active) return;
        setActor(me); setRecruiters(people);
        const from = startNew ? params.get("from") : null;
        if (initialAlias || from) {
          const job = await api<Job>(`/rms/job-aliases/${encodeURIComponent(initialAlias ?? String(from))}`);
          if (!active) return;
          if (initialAlias) setSelected(job); else setTemplate({ ...job, title: `${job.title} (copy)` });
          setDescription(job.description);
          setDropdowns(Object.fromEntries(Object.keys(dropdownOptions).map(key => [key, dropdownValue(key, job.job_details[key])])));
          setOpenings(Number(job.job_details.no_of_openings ?? 1)); setOpeningsEdited(true);
        }
      } catch (e) { if (active) setError((e as Error).message); }
    }
    void initialize(); return () => { active = false; };
  }, [initialAlias, startNew, params]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const element = event.currentTarget;
    const form = new FormData(element);
    setFieldErrors({});
    try {
      const details: Record<string, unknown> = { ...source?.job_details };
      for (const [key, , type] of detailFields) {
        const raw = String(form.get(key) ?? "").trim();
        details[key] = key === "experience_years" ? raw === "" ? null : Number(raw)
          : type === "number" || type === "date" || key === "currency" ? raw || null : raw;
      }
      details.no_of_openings = openings;
      details.currency = String(details.currency ?? "").toUpperCase() || null;
      const invalid = validateJobAmounts(details);
      if (Object.keys(invalid).length) {
        setFieldErrors(invalid); setError("Your draft has not been saved. Please correct the highlighted fields.");
        focusField(element, invalid); return;
      }
      details.recruiter_id = form.get("recruiter_id") || null;
      details.required_skills = String(form.get("required_skills") ?? "").split(",").map(s => s.trim()).filter(Boolean);
      // hiring_flow is no longer edited here; any stored value is kept from the spread above.
      const roundsJson = String(form.get("interview_rounds_json") ?? "");
      if (roundsJson) details.interview_rounds = cleanRounds(JSON.parse(roundsJson) as InterviewRound[]);
      // Application questions and older custom fields are edited on the job page and kept as they are here.
      const body = { title: form.get("title"), description: form.get("description"), job_details: details,
        ...(selected ? { expected_version: selected.version } : {}) };
      const job = await api<Job>(selected ? `/rms/requisitions/${selected.id}` : "/rms/requisitions", body, selected ? "PATCH" : "POST");
      const created = !selected;
      setSelected(job); router.replace(`/RMS/job-openings/${job.legacy_id}${created ? "?tab=questions" : ""}`);
      setNotice(created ? "Draft saved. Add the questions candidates should answer when applying, then submit the job for approval."
        : "Draft saved. Submit it for approval before publishing."); await load();
    } catch (e) {
      setError(e instanceof SyntaxError ? "We couldn't read the custom fields. Please review their configuration." : (e as Error).message);
      if (e instanceof JobRequestError) { setFieldErrors(e.fields); focusField(element, e.fields); }
    }
    finally { setBusy(false); }
  }

  async function act(action: string) {
    if (!selected) return;
    setBusy(true); setError("");
    try {
      await api(`/rms/requisitions/${selected.id}/${action}`, ["approve", "close"].includes(action) ? { reason } : undefined, "POST");
      setSelected(await api<Job>(`/rms/requisitions/${selected.id}`));
      setNotice(({ submit: hasRole(actor, "admin") ? "Job submitted for approval. As an Admin you can approve it below."
        : "Job submitted for approval. A different HR or Admin must review it before it can be published.",
        approve: "Job approved. An Admin or Recruiter can now publish it.", publish: "Job published successfully.",
        close: "Job closed successfully." } as Record<string, string>)[action] ?? "Job updated successfully."); setReason(""); await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  async function importDocument() {
    if (!document || importing || !editor.current) return;
    setImporting(true); setImportStatus("reading"); setError(""); setNotice(""); setImportWarnings([]);
    try {
      if (!/\.(pdf|docx)$/i.test(document.name) || document.size > 4 * 1024 * 1024 || !document.size) {
        throw new Error("Choose a PDF or Word (.docx) document, up to 4 MB.");
      }
      const data = new FormData(); data.append("file", document); data.append("allow_provider_processing", "true");
      const response = await fetch("/api/v1/rms/job-document", { method: "POST", body: data });
      const result = await response.json();
      if (!response.ok) throw jobRequestError(result.detail, fieldLabels);
      let filled = 0;
      for (const [name, value] of Object.entries(result.fields as Record<string, unknown>)) {
        if (name === "description") {
          if (!description.trim()) { setDescription(String(value)); filled++; }
        } else if (name === "no_of_openings") {
          if (!openingsEdited) { setOpenings(Number(value)); setOpeningsEdited(true); filled++; }
        } else if (Object.hasOwn(dropdownOptions, name)) {
          if (!dropdowns[name]) {
            setDropdowns(previous => ({ ...previous, [name]: dropdownValue(name, value) })); filled++;
          }
        } else {
          const field = editor.current?.elements.namedItem(name);
          if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) && !field.value.trim()) {
            field.value = Array.isArray(value) ? value.join(", ") : String(value); filled++;
          }
        }
      }
      setImportWarnings(result.warnings ?? []);
      setFilledCount(filled); setImportStatus("complete");
    } catch (e) { setImportStatus("failed"); setError((e as Error).message); }
    finally { setImporting(false); }
  }

  const detailField = ([key, label, type]: (typeof detailFields)[number], span?: number) => <div className="f" key={key} style={span ? { gridColumn: `span ${span}` } : undefined}>
    <label htmlFor={`job-${key}`}>{label}</label>
    {type === "select" ? <select id={`job-${key}`} data-ui="field" name={key} value={dropdowns[key]}
      onChange={event => setDropdowns(previous => ({ ...previous, [key]: event.target.value }))}
      aria-invalid={!!fieldErrors[key]} aria-describedby={fieldErrors[key] ? `${key}-error` : key === "currency" ? "currency-help" : undefined} className="input">
      <option value="">{key === "experience_years" ? "Select years" : `Select ${label.toLowerCase()}`}</option>
      {[...new Set([...dropdownOptions[key], ...(dropdowns[key] ? [dropdowns[key]] : [])])].map(value => <option key={value} value={value}>{value}</option>)}
    </select> : <input id={`job-${key}`} data-ui="field" name={key} type={type} min={type === "number" ? 0 : undefined} step={type === "number" ? "0.01" : undefined}
      aria-invalid={!!fieldErrors[key]} aria-describedby={fieldErrors[key] ? `${key}-error` : undefined}
      defaultValue={String(source?.job_details[key] ?? "")} className="input" />}
    {fieldErrors[key] && <span id={`${key}-error`} className="err">{fieldErrors[key]}</span>}
  </div>;
  const fieldSpan: Partial<Record<string, number>> = { job_link: 2 };

  const messages = <>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
  </>;

  const listHeader = <div className="ph">
    <div><h1>Job openings</h1><p>Manage hiring requests, approvals and published vacancies.</p></div>
    {canWrite && <div className="actions"><button data-ui="button" data-variant="primary" className="btn primary" onClick={() => { router.push("/RMS/job-openings/new"); }}><HvIcon name="plus" />New job</button></div>}
  </div>;

  // ── New / edit draft (prototype job-new.html) ──
  if (editing) return <div className="hv" data-page="job-new">
    {!selected && listHeader}
    <div className="ph" style={{ marginTop: selected ? 0 : -4 }}>
      <div><h2 style={{ fontSize: 19, letterSpacing: "-.3px" }}>{selected ? "Edit draft" : "New hiring request"}</h2></div>
      <div className="actions">
        <button data-ui="button" type="button" className="btn" disabled={importing || busy} onClick={() => router.replace(selected ? `/RMS/job-openings/${selected.legacy_id}` : "/RMS/job-openings")}>Cancel</button>
        <button data-ui="button" data-variant="primary" type="submit" form="job-editor" className="btn primary" disabled={busy || importing || !canWrite}>Save draft</button>
      </div>
    </div>
    {messages}
    <form id="job-editor" ref={editor} key={selected?.id ?? template?.id ?? "new"} onSubmit={save}>
      <fieldset disabled={importing || busy} className="job-form">
        <section className="card">
          <div className="imp" data-status={importStatus} aria-busy={importing}>
            <span className="sq"><HvIcon name={importStatus === "complete" ? "check" : "file"} /></span>
            <div style={{ flex: 1, minWidth: 200 }}>
              <b title={document?.name}>{document?.name ?? "Import job description"}</b>
              <small role="status" aria-live="polite">
                {importStatus === "idle" ? "Choose a PDF or Word file · Up to 4 MB"
                  : importStatus === "selected" ? "File selected. Click Fill fields to process it."
                  : importStatus === "reading" ? "Reading your file and filling the form…"
                  : importStatus === "failed" ? "File could not be processed. Please try again."
                  : filledCount ? `Processed · ${filledCount} field${filledCount === 1 ? "" : "s"} filled · Review before saving`
                  : "Processed · Existing entries kept; no new fields filled"}
              </small>
            </div>
            <label className="btn sm job-file" htmlFor="job-document">
              {document ? "Change file" : "Choose file"}
              <input id="job-document" type="file" accept=".pdf,.docx" aria-describedby="job-document-help" onChange={event => {
                const file = event.target.files?.[0] ?? null;
                setDocument(file); setImportStatus(file ? "selected" : "idle"); setFilledCount(0);
                setImportWarnings([]); setNotice(""); setError("");
              }} />
            </label>
            <button type="button" data-ui="button" className="btn sm primary" disabled={!document || !canWrite || importing} onClick={() => void importDocument()}>{importing ? "Reading document…" : "Fill fields"}</button>
            <span className="st" id="job-document-help">Fill fields sends text to AI. Save your draft to keep the changes.</span>
            {importWarnings.length > 0 && <details className="exp">
              <summary>Review notes ({importWarnings.length}) <span>Some details need your review</span></summary>
              <div><ul>{importWarnings.map((warning, index) => <li key={index}>{warning}</li>)}</ul></div>
            </details>}
          </div>
        </section>

        <section className="card">
          <div className="ch"><h3>Role</h3></div>
          <div className="form three">
            <div className="f" style={{ gridColumn: "span 2" }}><label htmlFor="job-title">Title <i>*</i></label><input id="job-title" data-ui="field" name="title" required maxLength={200} defaultValue={source?.title} className="input" /></div>
            <div className="f"><label htmlFor="job-openings-count">Number of positions <i>*</i></label><select id="job-openings-count" data-ui="field" name="no_of_openings" required value={openings} onChange={event => { setOpenings(Number(event.target.value)); setOpeningsEdited(true); }} aria-invalid={!!fieldErrors.no_of_openings} className="input">
              {Array.from(new Set([...Array.from({ length: 100 }, (_, index) => index + 1), openings])).sort((a, b) => a - b).map(value => <option key={value} value={value}>{value}</option>)}
            </select>{fieldErrors.no_of_openings && <span className="err">{fieldErrors.no_of_openings}</span>}</div>
            {detailFields.slice(0, 8).map(field => detailField(field, fieldSpan[field[0]]))}
          </div>
        </section>

        <section className="card">
          <div className="ch"><h3>Dates, budget and recruiter</h3></div>
          <div className="form three">
            {detailFields.slice(8).map(field => detailField(field))}
            <div className="f" style={{ gridColumn: "span 2" }}><label htmlFor="job-recruiter">Recruiter</label><select id="job-recruiter" data-ui="field" name="recruiter_id" defaultValue={String(source?.job_details.recruiter_id ?? "")} className="input"><option value="">Unassigned</option>{recruiters.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
            <p id="currency-help" style={{ fontSize: 11.5, color: "var(--muted)", gridColumn: "1/-1", marginTop: -6 }}>{currencyHelp} Required when entering a budget or salary.</p>
          </div>
        </section>

        <JobDescriptionField description={description} onChange={setDescription} showAI={hasRole(actor, "admin", "hr", "recruiter")}>
          <div className="f full"><label htmlFor="job-required-skills">Required skills (comma separated){!selected && <> <i>*</i></>}</label><input id="job-required-skills" data-ui="field" name="required_skills" required={!selected} pattern=".*[^,\s].*" placeholder="e.g. Python, SQL, GST filing" aria-describedby="required-skills-help" defaultValue={Array.isArray(source?.job_details.required_skills) ? source.job_details.required_skills.join(", ") : ""} className="input" />
            <span id="required-skills-help" className="hint">Used to suggest past candidates who fit this job.{selected ? "" : " Required for new jobs."}</span></div>
        </JobDescriptionField>

        <InterviewRoundsField initial={selected ? savedRounds(selected.job_details) : savedRounds(template?.job_details) ?? defaultRounds()} />
      </fieldset>
    </form>
  </div>;

  // ── Job record (prototype job-detail.html) ──
  if (selected) {
    const canEditDetails = hasRole(actor, "admin", "hr", "recruiter");
    const onSaved = (job: Partial<Job>) => { setSelected(current => current ? { ...current, ...job } : current); void load(); };
    const sections: { id: string; label: string; content: ReactNode }[] = [
      { id: "description", label: "Overview", content: <JobOverview job={selected} rounds={<JobInterviewRounds key={selected.id} job={selected} canEdit={canEditDetails} onSaved={onSaved} />} /> },
      { id: "questions", label: `Application questions (${savedQuestions(selected.job_details).length})`, content: <ApplicationQuestions key={selected.id} job={selected} canEdit={canEditDetails} onSaved={onSaved} /> },
      { id: "details", label: "Job details", content: <section className="card"><div className="ch"><h3>Role details</h3></div>
        <div className="kv2" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))" }}>{detailFields.map(([key, label]) => <div key={key}><small>{label}</small><b style={{ overflowWrap: "anywhere" }}>{String(selected.job_details[key] ?? "Not provided")}</b></div>)}
          <div><small>Recruiter</small><b>{recruiterName(selected.job_details.recruiter_id) ?? (selected.job_details.recruiter_id ? "—" : "Unassigned")}</b></div>
          <div style={{ gridColumn: "1 / -1" }}><small>Interview rounds</small><b>{savedRounds(selected.job_details) ? roundsSummary(savedRounds(selected.job_details) ?? [])
            : `Classic four stages: ${roundsSummary(classicRounds())}`}</b></div></div></section> },
      { id: "matches", label: "Candidate matches", content: canEditDetails && selected.status !== "closed" ? <CandidateRecommendations key={`${selected.id}:${selected.version}:${selected.status}`} jobId={selected.id} published={selected.status === "published"} /> : null },
      { id: "distribution", label: "Distribution", content: canEditDetails ? <JobDistribution key={`${selected.id}:${selected.version}:${selected.status}`} jobId={selected.id} canWrite={hasRole(actor, "admin", "recruiter")} /> : null },
    ];
    const requested = tab ?? params.get("tab");
    const active = sections.find(section => section.id === requested)?.id ?? sections[0].id;
    const onTabKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
      const next = event.key === "ArrowRight" ? (index + 1) % sections.length : event.key === "ArrowLeft" ? (index + sections.length - 1) % sections.length
        : event.key === "Home" ? 0 : event.key === "End" ? sections.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault(); setTab(sections[next].id); globalThis.document.getElementById(`job-tab-${sections[next].id}`)?.focus();
    };
    const canPublish = hasRole(actor, "admin", "recruiter") && selected.status === "approved";
    const draftActions = canWrite && selected.status === "draft";
    const hasActions = selected.status === "submitted" || canApproveSelected || canCloseSelected || canPublish || draftActions;
    const published = selected.status === "published" && Number.isInteger(selected.legacy_id) && selected.legacy_id > 0;

    return <div className="hv" data-page="job-detail">
      <Link className="back" href="/RMS/job-openings">← Back to job openings</Link>
      <div className="ph">
        <div><span className="eyebrow">Job opening / #{selected.legacy_id}</span>
          <h1 style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><span>{selected.title}</span> <StatusChip status={selected.status} /></h1></div>
        <div className="actions">
          {hasRole(actor, "admin", "recruiter", "hr") && !!selected.legacy_id && <Link className="btn" href={`/RMS/job-openings/${selected.legacy_id}/pipeline`}><HvIcon name="users" />Candidates and interviews</Link>}
          {canWrite && !!selected.legacy_id && <Link className="btn" href={`/RMS/job-openings/new?from=${selected.legacy_id}`}><HvIcon name="copy" />Duplicate as new job</Link>}
        </div>
      </div>
      <div className="met">{[["company_name", "Company"], ["location", "Location"], ["no_of_openings", "Openings"], ["work_mode", "Work mode"], ["notice_period", "Notice period"]].map(([key, label]) =>
        <div key={key}><small>{label}</small><b title={String(selected.job_details[key] ?? "Not provided")}>{String(selected.job_details[key] ?? "Not provided")}</b></div>)}</div>
      {messages}

      <section className="card strip job-strip">
        <div className="seg"><h4>Job actions</h4>
          {selected.status === "submitted" && <div className="info amber" style={{ marginBottom: 10 }}><HvIcon name="clock" /><div>
            <b>Awaiting approval</b>
            <p style={{ marginTop: 2 }}>{canApproveSelected ? "Review the job details, enter an approval reason below, then click Approve."
              : selected.requested_by === actor?.id
              ? "You submitted this request, so you cannot approve it yourself. A different HR or Admin must open Job Openings, select this job and approve it."
              : "An HR or Admin who did not create this request must review and approve it."}</p>
            <p style={{ marginTop: 2 }}>This job is not published yet.</p>
          </div></div>}
          {(draftActions || canPublish) && <div className="inline-act" style={{ marginBottom: canCloseSelected ? 10 : 0 }}>
            {draftActions && <><button data-ui="button" className="btn" onClick={() => router.push(`/RMS/job-openings/${selected.legacy_id}?edit=true`)}><HvIcon name="edit" />Edit draft</button>
              <button data-ui="button" disabled={busy} data-variant="primary" className="btn primary" onClick={() => void act("submit")}>Submit for approval</button></>}
            {canPublish && <button data-ui="button" disabled={busy} data-variant="primary" className="btn primary" onClick={() => void act("publish")}>Publish</button>}
          </div>}
          {(canApproveSelected || canCloseSelected) && <>
            <div className="inline-act">
              <input data-ui="field" className="input" style={{ flex: 1, minWidth: 200 }} value={reason} onChange={e => setReason(e.target.value)}
                aria-label={canApproveSelected ? "Approval reason" : "Closure reason"} placeholder={canApproveSelected ? "Approval reason" : "Closure reason"} aria-describedby="job-reason-help" />
              {canApproveSelected && <button data-ui="button" disabled={busy || reason.trim().length < 3} data-variant="primary" className="btn primary" onClick={() => void act("approve")}>Approve</button>}
              {canCloseSelected && <button data-ui="button" disabled={busy || reason.trim().length < 3} data-variant="primary" className="btn no" onClick={() => void act("close")}>Close job</button>}
            </div>
            <p id="job-reason-help" style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 6 }}>Enter at least 3 characters to explain your decision.</p>
          </>}
          {!hasActions && <div className="empty"><HvIcon name="lock" />No actions available for the current job status.</div>}
        </div>
        {published && <PublicApplicationLink key={selected.id} jobId={selected.legacy_id} />}
      </section>

      <div className="tabs job-tabs" role="tablist" aria-label="Record sections">
        {sections.map((section, index) => <button key={section.id} type="button" role="tab" id={`job-tab-${section.id}`} aria-controls={`job-panel-${section.id}`}
          aria-selected={active === section.id} tabIndex={active === section.id ? 0 : -1} className={active === section.id ? "on" : ""}
          onClick={() => setTab(section.id)} onKeyDown={event => onTabKey(event, index)}>{section.label}</button>)}
      </div>
      {sections.map(section => <div key={section.id} id={`job-panel-${section.id}`} role="tabpanel" aria-labelledby={`job-tab-${section.id}`}
        hidden={active !== section.id} className="job-panel">{section.content}</div>)}
    </div>;
  }

  // ── Job list (prototype jobs.html; recruitment.html when embedded) ──
  const columns = ["Job ID", "Job Title", "No. of openings", "Location", "Budget", "Recruiter", "Job link", "Target due", "Status"];
  return <div className="hv" data-page="jobs">
    {!embedded && listHeader}
    {messages}
    <section className="card flush">
      {embedded && <div className="ch"><div><h3>Job openings</h3><p style={{ margin: "2px 0 0" }}>Manage hiring requests, approvals and published vacancies.</p></div>
        {canWrite && <div className="r"><button data-ui="button" data-variant="primary" className="btn primary sm" onClick={() => { router.push("/RMS/job-openings/new"); }}><HvIcon name="plus" />New job</button></div>}</div>}
      <div className="toolbar">
        <div className="in-ico"><HvIcon name="search" /><input data-ui="field" className="input" aria-label="Search jobs" placeholder="Search jobs" style={{ width: 260 }} value={search} onChange={e => { setOffset(0); setSearch(e.target.value); }} /></div>
        <select data-ui="field" className="input" aria-label="Status" value={status} onChange={e => { setOffset(0); setStatus(e.target.value); }}><option value="">All statuses</option>{["draft", "submitted", "approved", "published", "closed"].map(s => <option key={s}>{s}</option>)}</select>
      </div>
      <div className="tw"><table data-ui="table">
        <thead><tr>{columns.map(column => <th key={column}>{column}</th>)}</tr></thead>
        <tbody>
          {loading ? <tr><td colSpan={columns.length}><div className="empty" role="status"><HvIcon name="clock" />Loading jobs…</div></td></tr>
            : !jobs.length ? <tr><td colSpan={columns.length}><div className="empty"><HvIcon name="brief" />No jobs match this view.</div></td></tr>
            : jobs.map(job => {
              const link = jobLink(job);
              const recruiterId = job.job_details.recruiter_id;
              return <tr key={job.id}>
                <td><b>{job.legacy_id ? `#${job.legacy_id}` : "—"}</b></td>
                <td><Link className="more" style={{ fontSize: 13 }} href={`/RMS/job-openings/${job.legacy_id}`}>{job.title}</Link></td>
                <td>{String(job.job_details.no_of_openings ?? 1)}</td>
                <td>{String(job.job_details.location ?? "").trim() || "—"}</td>
                <td style={{ whiteSpace: "nowrap" }}>{formatBudget(job.job_details)}</td>
                <td>{recruiterName(recruiterId) ?? (recruiterId ? "—" : "Unassigned")}</td>
                <td>{link ? <a className="more" href={link.href} target="_blank" rel="noopener noreferrer" title={link.href}>{link.label}</a> : "—"}</td>
                <td style={{ whiteSpace: "nowrap" }}>{formatDay(job.job_details.target_date)}</td>
                <td><StatusChip status={job.status} /></td>
              </tr>;
            })}
        </tbody>
      </table></div>
      <nav aria-label="Job pagination" className="pager"><button data-ui="button" className="btn sm" disabled={offset === 0 || loading} onClick={() => setOffset(Math.max(0, offset - 50))}>Previous</button><span>Page {offset / 50 + 1}</span><button data-ui="button" className="btn sm" disabled={jobs.length < 50 || loading} onClick={() => setOffset(offset + 50)}>Next</button></nav>
    </section>
  </div>;
}

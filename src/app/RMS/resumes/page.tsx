"use client";

// Résumé repository: every résumé the company holds (library uploads + job applications) in one searchable place.
// Prototype language (hv): page header, KPI cards, toolbar + table card, side drawer and modals.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from "react";
import PrivateLayout from "@/components/Layout/PrivateLayout";
import HvModal from "@/app/RMS/components/rms-hv/HvModal";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, CountUp } from "@/features/hv/primitives";
import s from "./resumes.module.css";

type AppLink = { candidate_id: number; job_id: number; job_title: string; stage: string };
type Resume = {
  id: string; source: "upload" | "application"; name: string; email: string | null; phone: string | null; location: string | null;
  experience_years: number | null; skills: string[]; file_name: string; size: number; text_status: string; snippet: string;
  applications: AppLink[]; created_at: string | null; file_url: string;
};
type Listing = { data: Resume[]; total: number; counts: { all: number; upload: number; application: number }; skills: string[] };
type Job = { legacy_id: number | null; title: string; status: string };
type Upload = { file: File; state: "queued" | "uploading" | "added" | "skipped" | "failed"; note?: string };

const PAGE = 20;
const EXPERIENCE: Record<string, [number | null, number | null]> = {
  "": [null, null], "0-2": [0, 2], "2-5": [2, 5], "5-10": [5, 10], "10+": [10, null],
};
const SOURCES = [["all", "All résumés"], ["upload", "Uploaded"], ["application", "From applications"]] as const;
const TAB_ON = { background: "#fff", boxShadow: "0 2px 6px #33265b14" };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : `Request failed (${response.status})`);
  return body as T;
}

const added = (iso: string | null) => iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "–";
const stageTone = (stage: string) => stage === "Rejected" ? "red" : stage === "On hold" ? "amber" : ["Selected", "Offered", "Hired", "Shortlisted"].includes(stage) ? "green" : "grey";

export default function ResumeRepositoryPage() {
  const [query, setQuery] = useState("");
  const [skill, setSkill] = useState("");
  const [experience, setExperience] = useState("");
  const [location, setLocation] = useState("");
  const [source, setSource] = useState<(typeof SOURCES)[number][0]>("all");
  const [page, setPage] = useState(0);
  const [data, setData] = useState<Listing | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState<Resume | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [jobFor, setJobFor] = useState<Resume | null>(null);
  const [editing, setEditing] = useState<Resume | null>(null);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(r => r + 1), []);

  // Debounced search so typing does not fire a request per key.
  const [debounced, setDebounced] = useState("");
  useEffect(() => { const t = setTimeout(() => setDebounced(query), 300); return () => clearTimeout(t); }, [query]);
  const [debouncedLocation, setDebouncedLocation] = useState("");
  useEffect(() => { const t = setTimeout(() => setDebouncedLocation(location), 300); return () => clearTimeout(t); }, [location]);

  const requestPath = useMemo(() => {
    const [min, max] = EXPERIENCE[experience] ?? [null, null];
    const params = new URLSearchParams({ q: debounced.trim(), skill, location: debouncedLocation.trim(), source, limit: String(PAGE), offset: String(page * PAGE) });
    if (min != null) params.set("min_exp", String(min));
    if (max != null) params.set("max_exp", String(max));
    return `/api/v1/rms/resumes?${params}`;
  }, [debounced, skill, experience, debouncedLocation, source, page]);
  const requestKey = `${requestPath}#${revision}`;
  const loading = loadedKey !== requestKey;

  useEffect(() => {
    let active = true;
    api<Listing>(requestPath)
      .then(result => { if (active) { setData(result); setError(""); } })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load résumés."); })
      .finally(() => { if (active) setLoadedKey(requestKey); });
    return () => { active = false; };
  }, [requestPath, requestKey]);

  const filtered = (setter: (v: string) => void) => (value: string) => { setter(value); setPage(0); };
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const terms = useMemo(() => debounced.trim().toLowerCase().split(/\s+/).filter(Boolean), [debounced]);
  const anyFilter = !!(debounced.trim() || skill || experience || debouncedLocation.trim() || source !== "all");

  async function remove(doc: Resume) {
    if (!window.confirm(`Remove ${doc.name}'s résumé from the repository? Applications already created from it keep their copy.`)) return;
    try {
      await api(`/api/v1/rms/resumes/${doc.id}`, { method: "DELETE" });
      setSelected(null); setNotice(`${doc.name} removed from the repository.`); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not remove the résumé."); }
  }

  return (
    <PrivateLayout>
      <div className="hv" data-page="applicants">
        <div className="ph">
          <div><h1 data-ui="title">Résumé repository</h1><p>Every résumé in one place: search inside résumés, preview them and reuse people for new jobs.</p></div>
          <div className="actions"><button data-ui="button" type="button" className="btn primary" onClick={() => setUploadOpen(true)}><HvIcon name="upload" />Upload résumés</button></div>
        </div>

        <div className="kpis" aria-label="Repository totals">
          {[
            { label: "All résumés", value: data?.counts.all, icon: "file", tone: "" },
            { label: "Uploaded to library", value: data?.counts.upload, icon: "upload", tone: "blue" },
            { label: "From job applications", value: data?.counts.application, icon: "brief", tone: "green" },
            { label: anyFilter ? "Matching your search" : "Showing", value: data?.total, icon: "search", tone: "amber" },
          ].map(k => <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className={`kv ${s.kv}`}>{k.value == null ? "…" : <CountUp value={k.value} />}</div>
          </div>)}
        </div>

        {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}

        <section className="card flush" aria-label="Résumés">
          <div className="toolbar" style={{ paddingBottom: 0 }}>
            <div className="tabs" role="tablist" aria-label="Résumé source">
              {SOURCES.map(([key, label]) => <button data-ui="button" type="button" key={key} role="tab" aria-selected={source === key} className={source === key ? "on" : ""}
                style={source === key ? TAB_ON : undefined} onClick={() => filtered(v => setSource(v as typeof source))(key)}>{label}{data && ` (${data.counts[key]})`}</button>)}
            </div>
          </div>
          <div className="toolbar">
            <div className="in-ico"><HvIcon name="search" /><input data-ui="field" className="input" type="search" aria-label="Search résumés" placeholder="Search name, email or words in the résumé…" value={query}
              onChange={e => { setQuery(e.target.value); setPage(0); }} style={{ width: 300 }} /></div>
            <select data-ui="field" className="input" aria-label="Skill" value={skill} onChange={e => filtered(setSkill)(e.target.value)}>
              <option value="">Any skill</option>{(data?.skills ?? []).concat(skill && !data?.skills.includes(skill) ? [skill] : []).map(x => <option key={x}>{x}</option>)}</select>
            <select data-ui="field" className="input" aria-label="Experience" value={experience} onChange={e => filtered(setExperience)(e.target.value)}>
              <option value="">Any experience</option>{Object.keys(EXPERIENCE).filter(Boolean).map(k => <option key={k} value={k}>{k} years</option>)}</select>
            <input data-ui="field" className="input" aria-label="Location" placeholder="Location" value={location} onChange={e => { setLocation(e.target.value); setPage(0); }} style={{ width: 160 }} />
            {anyFilter && <button data-ui="button" type="button" className="btn sm" onClick={() => { setQuery(""); setSkill(""); setExperience(""); setLocation(""); setSource("all"); setPage(0); }}><HvIcon name="x" />Clear</button>}
          </div>

          {error ? <div role="alert" className="info red" style={{ margin: "0 20px 16px" }}><HvIcon name="alert" />{error}<button data-ui="button" type="button" className="btn link" onClick={refresh}>Try again</button></div>
            : !data ? <div role="status" className="empty" style={{ margin: "0 20px 16px" }}><HvIcon name="clock" />Loading résumés…</div>
            : !data.data.length ? <div className="empty" style={{ margin: "0 20px 16px" }}><HvIcon name={anyFilter ? "search" : "file"} />
                {anyFilter ? "No résumés match these filters." : "No résumés yet. Upload résumés, or they appear here as candidates apply for your jobs."}</div>
            : <div className={`tw ${loading ? s.busy : ""}`}><table data-ui="table" aria-busy={loading}>
              <thead><tr><th>Candidate</th><th>Skills</th><th className="opt">Experience</th><th className="opt">Location</th><th>Source</th><th className="opt">Added</th><th>Actions</th></tr></thead>
              <tbody>{data.data.map(doc => <tr key={doc.id} className={s.row} data-active={selected?.id === doc.id} onClick={() => setSelected(doc)}>
                <td><div className="who"><Avatar name={doc.name} /><div><button data-ui="button" type="button" className="namebtn" onClick={e => { e.stopPropagation(); setSelected(doc); }}>{doc.name}</button>
                  <small>{doc.email || "No email found"}</small>
                  {terms.length > 0 && doc.snippet && <small className={s.snippet} title={doc.snippet}>{highlight(doc.snippet, terms)}</small>}</div></div></td>
                <td><div className={s.skills}>{doc.skills.length ? <>{doc.skills.slice(0, 3).map(x => <span key={x} className="tag">{x}</span>)}{doc.skills.length > 3 && <span className={s.more}>+{doc.skills.length - 3}</span>}</>
                  : <small style={{ color: "var(--muted)" }}>Not detected</small>}</div></td>
                <td className="opt">{doc.experience_years == null ? "–" : `${doc.experience_years} yrs`}</td>
                <td className="opt">{doc.location || "–"}</td>
                <td>{doc.source === "upload"
                  ? <span className="chip blue">Uploaded{doc.applications.length ? ` · in ${doc.applications.length} job${doc.applications.length > 1 ? "s" : ""}` : ""}</span>
                  : <span className="chip" title={doc.applications[0]?.job_title}>Applied{doc.applications[0] ? ` · ${doc.applications[0].job_title}` : ""}</span>}</td>
                <td className="opt">{added(doc.created_at)}</td>
                <td onClick={e => e.stopPropagation()}><div className="act" style={{ opacity: 1 }}>
                  <button data-ui="button" type="button" className="ibtn" title="Preview résumé" aria-label={`Preview ${doc.name}`} onClick={() => setSelected(doc)}><HvIcon name="eye" /></button>
                  <a className="ibtn" title="Download" aria-label={`Download ${doc.name}'s résumé`} href={doc.file_url}><HvIcon name="download" /></a>
                  <button data-ui="button" type="button" className="ibtn" title="Add to job" aria-label={`Add ${doc.name} to a job`} onClick={() => setJobFor(doc)}><HvIcon name="plus" /></button>
                </div></td>
              </tr>)}</tbody>
            </table></div>}
          {data && data.total > 0 && <div className="pager">
            <span>Showing {page * PAGE + 1} – {Math.min(data.total, (page + 1) * PAGE)} of {data.total} résumés</span>
            <div className="pg"><button data-ui="button" type="button" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>
              {Array.from({ length: pages }, (_, i) => i).filter(i => i < 2 || i >= pages - 2 || Math.abs(i - page) <= 1).map(i =>
                <button data-ui="button" type="button" key={i} className={i === page ? "on" : ""} aria-current={i === page ? "page" : undefined} onClick={() => setPage(i)}>{i + 1}</button>)}
              <button data-ui="button" type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>›</button></div>
          </div>}
        </section>

        {selected && <ResumeDrawer doc={selected} onClose={() => setSelected(null)} onAddToJob={() => setJobFor(selected)}
          onEdit={() => setEditing(selected)} onDelete={() => void remove(selected)} />}
        <UploadModal open={uploadOpen} onClose={() => setUploadOpen(false)} onUploaded={refresh} />
        {jobFor && <AddToJobModal doc={jobFor} onClose={() => setJobFor(null)} onAdded={msg => { setNotice(msg); refresh(); }} />}
        {editing && <EditModal doc={editing} onClose={() => setEditing(null)} onSaved={doc => { setEditing(null); setSelected(doc); setNotice("Résumé details saved."); refresh(); }} />}
      </div>
    </PrivateLayout>
  );
}

function highlight(text: string, terms: string[]) {
  const lower = text.toLowerCase();
  const hit = terms.map(t => lower.indexOf(t)).filter(i => i >= 0).sort((a, b) => a - b)[0];
  if (hit == null) return text;
  const start = Math.max(0, hit - 40);
  const piece = (start ? "…" : "") + text.slice(start, start + 160);
  const pattern = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return piece.split(pattern).map((part, i) => i % 2 ? <mark key={i} className={s.mark}>{part}</mark> : part);
}

function ResumeDrawer({ doc, onClose, onAddToJob, onEdit, onDelete }: { doc: Resume; onClose: () => void; onAddToJob: () => void; onEdit: () => void; onDelete: () => void }) {
  const [tab, setTab] = useState<"preview" | "details">("preview");
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return <>
    <div className={`scrim open ${s.scrim}`} aria-hidden="true" onClick={onClose} />
    <aside ref={ref} className={`drawer open ${s.drawer}`} role="dialog" aria-modal="true" aria-label={`${doc.name} résumé`} tabIndex={-1} style={{ width: "min(720px,calc(100vw - 24px))" }}>
      <div className="dh">
        <Avatar name={doc.name} size="lg" />
        <div><h3>{doc.name}</h3><p>{[doc.email, doc.phone].filter(Boolean).join(" · ") || "No contact details found"}</p></div>
        <button data-ui="button" type="button" className="ibtn x" aria-label="Close" onClick={onClose}><HvIcon name="x" /></button>
      </div>
      <div className="db" style={{ display: "grid", gridAutoRows: "max-content", gap: 14, alignContent: "start" }}>
        <div className="facts" style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {doc.experience_years != null && <span className="tag">{doc.experience_years} yrs</span>}
          {doc.location && <span className="tag">{doc.location}</span>}
          <span className={`chip ${doc.source === "upload" ? "blue" : ""}`}>{doc.source === "upload" ? "Uploaded to library" : "From a job application"}</span>
          {doc.text_status !== "ok" && <span className="chip amber" title="Search can only use the details, not the résumé text">Text not readable</span>}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button data-ui="button" type="button" className="btn sm primary" onClick={onAddToJob}><HvIcon name="plus" />Add to job</button>
          <a className="btn sm" href={doc.file_url}><HvIcon name="download" />Download</a>
          <a className="btn sm" href={`${doc.file_url}?preview=true`} target="_blank" rel="noreferrer"><HvIcon name="link" />Open in new tab</a>
          {doc.source === "upload" && <button data-ui="button" type="button" className="btn sm" onClick={onEdit}><HvIcon name="edit" />Edit details</button>}
          {doc.source === "upload" && <button data-ui="button" type="button" className="btn sm no" onClick={onDelete}><HvIcon name="trash" />Remove</button>}
        </div>
        <div className="tabs" role="tablist" aria-label="Résumé sections">
          {(["preview", "details"] as const).map(key => <button data-ui="button" type="button" key={key} role="tab" aria-selected={tab === key} className={tab === key ? "on" : ""}
            style={tab === key ? TAB_ON : undefined} onClick={() => setTab(key)}>{key === "preview" ? "Résumé" : "Details"}</button>)}
        </div>
        {tab === "preview"
          ? <iframe className={s.preview} title={`${doc.name} résumé`} src={`${doc.file_url}?preview=true#view=FitH`} />
          : <>
            <div className={s.facts}>
              <div><small>Email</small><span>{doc.email || "–"}</span></div>
              <div><small>Phone</small><span>{doc.phone || "–"}</span></div>
              <div><small>Location</small><span>{doc.location || "–"}</span></div>
              <div><small>Experience</small><span>{doc.experience_years == null ? "–" : `${doc.experience_years} years`}</span></div>
              <div><small>File</small><span>{doc.file_name} · {(doc.size / 1024).toFixed(0)} KB</span></div>
              <div><small>Added</small><span>{added(doc.created_at)}</span></div>
            </div>
            <div><p className="sect" style={{ marginBottom: 8 }}>Skills</p>
              {doc.skills.length ? <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{doc.skills.map(x => <span key={x} className="tag">{x}</span>)}</div>
                : <p style={{ fontSize: 12, color: "var(--muted)" }}>No known skills detected.{doc.source === "upload" ? " Add them with Edit details." : ""}</p>}</div>
            <div><p className="sect" style={{ marginBottom: 8 }}>Jobs</p>
              {doc.applications.length ? <div className={s.links}>{doc.applications.map(a => <Link key={a.candidate_id} className="li" href={`/RMS/candidates/${a.job_id}/${a.candidate_id}`}>
                <span className="sq"><HvIcon name="brief" /></span><span className="t"><b>{a.job_title}</b><small>Open candidate profile</small></span><span className={`chip ${stageTone(a.stage)}`}>{a.stage}</span></Link>)}</div>
                : <p style={{ fontSize: 12, color: "var(--muted)" }}>Not added to any job yet.</p>}</div>
            {doc.snippet && <div><p className="sect" style={{ marginBottom: 8 }}>Extracted text</p><div className={s.text}>{doc.snippet}…</div></div>}
          </>}
      </div>
    </aside>
  </>;
}

function UploadModal({ open, onClose, onUploaded }: { open: boolean; onClose: () => void; onUploaded: () => void }) {
  const [items, setItems] = useState<Upload[]>([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const add = (files: FileList | null) => {
    if (!files) return;
    const next = [...files].filter(f => /\.(pdf|png|jpe?g)$/i.test(f.name)).slice(0, 50).map(file => ({ file, state: "queued" as const }));
    setItems(list => [...list.filter(i => i.state !== "queued" || !next.some(n => n.file.name === i.file.name)), ...next]);
  };
  async function start() {
    setBusy(true);
    let any = false;
    for (let i = 0; i < items.length; i++) {
      if (items[i]!.state !== "queued") continue;
      setItems(list => list.map((x, j) => j === i ? { ...x, state: "uploading" } : x));
      const body = new FormData();
      body.append("file", items[i]!.file);
      try {
        const response = await fetch("/api/v1/rms/resumes/upload", { method: "POST", body });
        const result = await response.json().catch(() => ({}));
        const note = typeof result.detail === "string" ? result.detail : result.data?.name;
        const state = response.ok ? "added" : response.status === 409 ? "skipped" : "failed";
        if (response.ok) any = true;
        setItems(list => list.map((x, j) => j === i ? { ...x, state, note: response.ok ? `Added as ${note}` : note || `Upload failed (${response.status})` } : x));
      } catch {
        setItems(list => list.map((x, j) => j === i ? { ...x, state: "failed", note: "Network error" } : x));
      }
    }
    setBusy(false);
    if (any) onUploaded();
  }
  const close = () => { if (!busy) { setItems([]); onClose(); } };
  const queued = items.filter(i => i.state === "queued").length;
  const done = items.filter(i => i.state === "added").length;
  const onDrop = (e: DragEvent) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); };
  return <HvModal open={open} onClose={close} title="Upload résumés" icon="upload" width={560}
    subtitle="PDF, PNG or JPEG, up to 5 MB each. Details and skills are read from each résumé (no AI credits)."
    footer={<>
      <span style={{ marginRight: "auto", fontSize: 12, color: "var(--muted)" }}>{items.length ? `${done} added · ${queued} waiting` : "Up to 50 files at a time"}</span>
      <button data-ui="button" type="button" className="btn" onClick={close} disabled={busy}>{done ? "Done" : "Cancel"}</button>
      <button data-ui="button" type="button" className="btn primary" disabled={busy || !queued} onClick={() => void start()}><HvIcon name="upload" />{busy ? "Uploading…" : `Upload ${queued || ""}`.trim()}</button>
    </>}>
    <div role="button" tabIndex={0} className={`${s.drop} ${over ? s.dropOn : ""}`} onClick={() => input.current?.click()}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") input.current?.click(); }}
      onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
      <HvIcon name="upload" /><b>Drop résumés here or click to choose</b><span>Select several files at once</span>
      <input ref={input} type="file" multiple hidden accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" onChange={e => { add(e.target.files); e.target.value = ""; }} />
    </div>
    {!!items.length && <ul className={s.files}>{items.map((item, i) => <li key={`${item.file.name}-${i}`} className={s.file}>
      <HvIcon name="file" />
      <span className={s.fname}>{item.file.name}{item.note && <small>{item.note}</small>}</span>
      <span className={`chip ${item.state === "added" ? "green" : item.state === "failed" ? "red" : item.state === "skipped" ? "amber" : item.state === "uploading" ? "blue" : "grey"}`}>
        {item.state === "added" ? "Added" : item.state === "failed" ? "Failed" : item.state === "skipped" ? "Already there" : item.state === "uploading" ? "Uploading…" : "Waiting"}</span>
    </li>)}</ul>}
  </HvModal>;
}

function AddToJobModal({ doc, onClose, onAdded }: { doc: Resume; onClose: () => void; onAdded: (message: string) => void }) {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [jobId, setJobId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<{ message: string; path: string } | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      const all: Job[] = [];
      for (let offset = 0; offset < 1000; offset += 100) {
        const page = await api<Job[]>(`/api/v1/rms/requisitions?limit=100&offset=${offset}`);
        all.push(...page);
        if (page.length < 100) break;
      }
      return all.filter(j => j.status === "published" && j.legacy_id != null);
    })().then(list => { if (active) setJobs(list); }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Could not load jobs."); });
    return () => { active = false; };
  }, []);
  const taken = new Set(doc.applications.map(a => a.job_id));
  async function submit() {
    setBusy(true); setError("");
    try {
      const result = await api<{ message: string; profile_path: string }>(`/api/v1/rms/resumes/${doc.id}/add-to-job`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ job_id: Number(jobId) }) });
      setDone({ message: result.message, path: result.profile_path });
      onAdded(`${doc.name}: ${result.message}`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add to the job."); }
    finally { setBusy(false); }
  }
  return <HvModal open onClose={onClose} title="Add to job" icon="brief" width={480} subtitle={`${doc.name} becomes an applicant (Unassessed) with this résumé attached.`}
    footer={done ? <><button data-ui="button" type="button" className="btn" onClick={onClose}>Close</button><Link className="btn primary" href={done.path}><HvIcon name="users" />Open candidate</Link></>
      : <><button data-ui="button" type="button" className="btn" onClick={onClose}>Cancel</button>
        <button data-ui="button" type="button" className="btn primary" disabled={busy || !jobId} onClick={() => void submit()}><HvIcon name="plus" />{busy ? "Adding…" : "Add to job"}</button></>}>
    {done ? <div role="status" className="info green"><HvIcon name="check" />{done.message}</div>
      : <div className="f"><label htmlFor="resume-job">Published job</label>
        <select id="resume-job" data-ui="field" className="input" value={jobId} onChange={e => setJobId(e.target.value)} disabled={!jobs}>
          <option value="">{jobs ? (jobs.length ? "Choose a job" : "No published jobs") : "Loading jobs…"}</option>
          {jobs?.map(j => <option key={j.legacy_id!} value={j.legacy_id!} disabled={taken.has(j.legacy_id!)}>{j.title}{taken.has(j.legacy_id!) ? " (already added)" : ""}</option>)}
        </select>
        {!doc.email && <p className="hint" style={{ color: "var(--amber)" }}>This résumé has no email yet. Add it with Edit details first.</p>}
      </div>}
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
  </HvModal>;
}

function EditModal({ doc, onClose, onSaved }: { doc: Resume; onClose: () => void; onSaved: (doc: Resume) => void }) {
  const [form, setForm] = useState({ name: doc.name, email: doc.email ?? "", phone: doc.phone ?? "", location: doc.location ?? "",
    experience: doc.experience_years == null ? "" : String(doc.experience_years), skills: doc.skills.join(", ") });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof typeof form) => (value: string) => setForm(f => ({ ...f, [key]: value }));
  async function save() {
    setBusy(true); setError("");
    try {
      const result = await api<{ data: Resume }>(`/api/v1/rms/resumes/${doc.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: form.name, email: form.email, phone: form.phone, location: form.location,
          experience_years: form.experience === "" ? null : Number(form.experience), skills: form.skills.split(",").map(x => x.trim()).filter(Boolean) }) });
      onSaved({ ...doc, ...result.data, applications: doc.applications, created_at: doc.created_at });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  const field = (key: keyof typeof form, label: string, type = "text") => <div className="f"><label htmlFor={`resume-${key}`}>{label}</label>
    <input id={`resume-${key}`} data-ui="field" className="input" type={type} value={form[key]} onChange={e => set(key)(e.target.value)} {...(type === "number" ? { min: 0, max: 60, step: 0.5 } : {})} /></div>;
  return <HvModal open onClose={onClose} title="Edit résumé details" icon="edit" width={560} subtitle="Correct anything the résumé reader missed. The file itself is not changed."
    footer={<><button data-ui="button" type="button" className="btn" onClick={onClose}>Cancel</button>
      <button data-ui="button" type="button" className="btn primary" disabled={busy || !form.name.trim()} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save"}</button></>}>
    <div className="form">
      {field("name", "Full name")}{field("email", "Email", "email")}{field("phone", "Phone", "tel")}
      {field("location", "Location")}{field("experience", "Experience (years)", "number")}
      <div className="f full"><label htmlFor="resume-skills">Skills (comma separated)</label>
        <input id="resume-skills" data-ui="field" className="input" value={form.skills} onChange={e => set("skills")(e.target.value)} /></div>
    </div>
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
  </HvModal>;
}

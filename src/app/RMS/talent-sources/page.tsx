"use client";

// Zero-copy talent intelligence: search a client's own candidate repository in place and rank it against a job.
// Sources (admin) hold only connection settings; search results are computed on demand and never saved.
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import PrivateLayout from "@/components/Layout/PrivateLayout";
import HvModal from "@/app/RMS/components/rms-hv/HvModal";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { hasRole } from "@/lib/roles";

type Kind = "postgres" | "mysql" | "s3" | "gcs" | "azure_blob" | "folder" | "rest_api";
type Source = { id: string; name: string; kind: Kind; config: Record<string, unknown>; has_secret: boolean; status: "untested" | "ok" | "failed";
  status_message: string | null; checked_at: string | null; index: { entries: number; indexed_at: string | null } | null };
type Job = { legacy_id: number | null; title: string; status: string };
type Chip = { skill: string; status: "matched" | "partial" | "missing" };
type Result = { source_id: string; source_name: string; ref: string; file_name: string | null; name: string; email: string | null; phone: string | null;
  location: string | null; experience_years: number | null; title: string | null; score: number | null; label: string;
  breakdown: { key: string; label: string; score: number | null }[]; skills: Chip[]; highlights: string[]; gaps: string[];
  missing_mandatory: string[]; passes_mandatory: boolean; evidence: { skill: string; skills?: string[]; quote: string }[]; checked_at: string;
  concepts: { matched: string[]; missing: string[] } | null };
type SearchResponse = { job: { id: number; title: string; skills: string[] }; searched: number; results: Result[];
  errors: { source_name: string; message: string }[]; notice: string; weights: Record<string, number> };
type Event = { id: string; at: string; action: string; source_name: string; actor: string; job_id: number | null; purpose: string; records: number; result_count: number };

const KIND_LABEL: Record<Kind, string> = { postgres: "PostgreSQL database", mysql: "MySQL / MariaDB database", s3: "Amazon S3 bucket",
  gcs: "Google Cloud Storage bucket", azure_blob: "Azure Blob container", folder: "Server folder", rest_api: "Any ATS or API" };
const FILE_KINDS: Kind[] = ["s3", "gcs", "azure_blob", "folder"];
const MAPPED_KINDS: Kind[] = ["postgres", "mysql", "rest_api"];
// Standard share of each part of the match; a search can change them.
const WEIGHTS: [string, string, number][] = [["skills", "Required skills", 40], ["requirements", "Job description fit", 20], ["experience", "Experience", 15],
  ["location", "Location", 10], ["notice", "Notice period", 10], ["compensation", "Compensation", 5]];
const STANDARD = Object.fromEntries(WEIGHTS.map(([k, , v]) => [k, v])) as Record<string, number>;
// Settings for the Hirava connector agent (tools/talent_connector_agent.py) a client runs inside its own network.
const AGENT_PRESET = { search_path: "/candidates", records_path: "candidates", document_path: "/candidates/{ref}/document", method: "GET",
  auth_type: "header", auth_header: "X-API-Key" };
const AGENT_MAPPING = { id: "id", resume_text: "resume_text", updated_at: "updated_at" };
const TAB_ON = { background: "#fff", boxShadow: "0 2px 6px #33265b14" };
const ACTIONS: Record<string, string> = { created: "Connected", updated: "Updated", deleted: "Disconnected", tested: "Tested", searched: "Searched",
  viewed: "Viewed résumé", downloaded: "Downloaded résumé", added_to_job: "Added to job", indexed: "Built index", index_deleted: "Deleted index" };

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, { cache: "no-store", ...init, headers: init?.body ? { "Content-Type": "application/json", ...(init?.headers || {}) } : init?.headers });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : Array.isArray(body.detail) ? body.detail[0]?.msg || "Check the form." : `Request failed (${response.status})`);
  return body as T;
}
const when = (iso: string | null) => iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Never";
const tone = (score: number | null) => score == null ? "grey" : score >= 80 ? "green" : score >= 65 ? "blue" : score >= 50 ? "amber" : "red";

export default function TalentSourcesPage() {
  const [tab, setTab] = useState<"search" | "sources" | "activity">("search");
  const [me, setMe] = useState<{ role?: string; roles?: string[] } | null>(null);
  const [sources, setSources] = useState<Source[] | null>(null);
  const [mappable, setMappable] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const isAdmin = hasRole(me, "admin");
  const load = useCallback(() => api<{ sources: Source[]; mappable: Record<string, string> }>("/api/v1/rms/talent-sources")
    .then(v => { setSources(v.sources); setMappable(v.mappable); setError(""); }).catch(e => setError(e instanceof Error ? e.message : "Could not load sources.")), []);
  useEffect(() => { void load(); fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(setMe).catch(() => undefined); }, [load]);

  return (
    <PrivateLayout>
      <div className="hv" data-page="applicants">
        <div className="ph">
          <div><h1 data-ui="title">Talent sources</h1>
            <p>Search your own candidate databases and résumé stores where they are. Hirava reads only what a search needs, ranks it against the job and keeps no copy.</p></div>
        </div>
        <div className="tabs" role="tablist" aria-label="Talent sources" style={{ alignSelf: "flex-start" }}>
          {([["search", "Search"], ["sources", `Sources${sources ? ` (${sources.length})` : ""}`], ...(isAdmin ? [["activity", "Activity log"]] : [])] as [typeof tab, string][]).map(([key, label]) =>
            <button key={key} type="button" role="tab" data-ui="button" aria-selected={tab === key} className={tab === key ? "on" : ""} style={tab === key ? TAB_ON : undefined} onClick={() => setTab(key)}>{label}</button>)}
        </div>
        {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
        {tab === "search" && <SearchTab sources={sources} onManage={() => setTab("sources")} />}
        {tab === "sources" && <SourcesTab sources={sources} mappable={mappable} isAdmin={isAdmin} onChanged={load} />}
        {tab === "activity" && isAdmin && <ActivityTab />}
      </div>
    </PrivateLayout>
  );
}

function usePublishedJobs() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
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
    })().then(list => { if (active) setJobs(list); }).catch(() => { if (active) setJobs([]); });
    return () => { active = false; };
  }, []);
  return jobs;
}

function SearchTab({ sources, onManage }: { sources: Source[] | null; onManage: () => void }) {
  const jobs = usePublishedJobs();
  const usable = useMemo(() => (sources ?? []).filter(s => s.status !== "failed"), [sources]);
  const [jobId, setJobId] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [minExp, setMinExp] = useState(""), [maxExp, setMaxExp] = useState(""), [location, setLocation] = useState("");
  const [gate, setGate] = useState(true);
  const [weights, setWeights] = useState<Record<string, number>>(STANDARD);
  const custom = WEIGHTS.some(([k]) => weights[k] !== STANDARD[k]);
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [data, setData] = useState<SearchResponse | null>(null);
  const [open, setOpen] = useState<Result | null>(null);
  const chosen = picked.length ? picked : usable.map(s => s.id);

  async function run() {
    setBusy(true); setError(""); setNotice("");
    try {
      setData(await api<SearchResponse>("/api/v1/rms/talent-sources/search", { method: "POST", body: JSON.stringify({
        job_id: Number(jobId), source_ids: chosen, mandatory_gate: gate, location: location.trim() || null,
        min_experience: minExp === "" ? null : Number(minExp), max_experience: maxExp === "" ? null : Number(maxExp),
        ...(custom ? { weights } : {}) }) }));
    } catch (e) { setError(e instanceof Error ? e.message : "The search failed."); }
    finally { setBusy(false); }
  }

  if (sources && !sources.length) return <section className="card"><div className="empty"><HvIcon name="link" />
    No talent sources yet. An administrator connects your candidate database, ATS, cloud storage or résumé folder under Sources.
    <button type="button" data-ui="button" className="btn sm" onClick={onManage}>Open Sources</button></div></section>;

  return <>
    <section className="card" aria-label="Search settings">
      <div className="ch"><h3>Find candidates for a job</h3><p>Hirava filters each source by experience, location and the job&apos;s skills, reads only the matching résumés and ranks them. Nothing is saved.</p></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14 }}>
        <div className="f"><label htmlFor="ts-job">Job</label>
          <select id="ts-job" data-ui="field" className="input" value={jobId} onChange={e => setJobId(e.target.value)}>
            <option value="">{jobs ? (jobs.length ? "Choose a published job" : "No published jobs") : "Loading jobs…"}</option>
            {jobs?.map(j => <option key={j.legacy_id!} value={j.legacy_id!}>{j.title}</option>)}</select></div>
        <div className="f"><label htmlFor="ts-min">Min experience (years)</label><input id="ts-min" data-ui="field" className="input" type="number" min={0} max={60} value={minExp} onChange={e => setMinExp(e.target.value)} /></div>
        <div className="f"><label htmlFor="ts-max">Max experience (years)</label><input id="ts-max" data-ui="field" className="input" type="number" min={0} max={60} value={maxExp} onChange={e => setMaxExp(e.target.value)} /></div>
        <div className="f"><label htmlFor="ts-loc">Location (optional)</label><input id="ts-loc" data-ui="field" className="input" value={location} placeholder="e.g. Hyderabad" onChange={e => setLocation(e.target.value)} /></div>
      </div>
      <div className="f" style={{ marginTop: 12 }}><label>Sources to search</label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{usable.map(s => <label key={s.id} className="tag" style={{ display: "inline-flex", gap: 6, alignItems: "center", cursor: "pointer" }}>
          <input type="checkbox" checked={chosen.includes(s.id)} onChange={e => setPicked(e.target.checked ? [...new Set([...chosen, s.id])] : chosen.filter(x => x !== s.id))} />
          {s.name} <small style={{ color: "var(--muted)" }}>· {KIND_LABEL[s.kind]}</small></label>)}</div></div>
      <details style={{ marginTop: 12 }}>
        <summary style={{ cursor: "pointer", fontSize: 13, fontWeight: 600 }}>Scoring weights{custom ? " (adjusted for this search)" : " (standard)"}</summary>
        <p style={{ fontSize: 12, color: "var(--muted)", margin: "8px 0" }}>How much each part counts in the match. Parts without data on a candidate are left out and the rest re-balanced. Job description fit compares the résumé with the job&apos;s description and skills, including common synonyms, without any external AI.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10 }}>
          {WEIGHTS.map(([key, label]) => <div key={key} className="f"><label htmlFor={`w-${key}`}>{label}</label>
            <input id={`w-${key}`} data-ui="field" className="input" type="number" min={0} max={100} value={weights[key]}
              onChange={e => setWeights(w => ({ ...w, [key]: Math.max(0, Math.min(100, Number(e.target.value) || 0)) }))} /></div>)}
        </div>
        {custom && <button type="button" data-ui="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => setWeights(STANDARD)}>Reset to standard</button>}
      </details>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center", marginTop: 14 }}>
        <label style={{ display: "inline-flex", gap: 8, alignItems: "center", fontSize: 13 }}><input type="checkbox" checked={gate} onChange={e => setGate(e.target.checked)} />
          Rank anyone missing a required skill below those who have them all</label>
        <button type="button" data-ui="button" className="btn primary" style={{ marginLeft: "auto" }} disabled={busy || !jobId || !chosen.length || !Object.values(weights).some(Boolean)} onClick={() => void run()}>
          <HvIcon name="search" />{busy ? "Searching…" : "Search sources"}</button>
      </div>
      {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
    </section>

    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {data && <section className="card flush" aria-label="Ranked candidates">
      <div className="ch" style={{ padding: "18px 20px 0" }}><h3>Ranked candidates for {data.job.title}</h3>
        <p>{data.searched} record{data.searched === 1 ? "" : "s"} read from your sources · required skills: {data.job.skills.join(", ") || "none listed on the job"} · not saved in Hirava</p></div>
      {data.errors.map(e => <div key={e.source_name} role="alert" className="info amber" style={{ margin: "12px 20px 0" }}><HvIcon name="alert" />{e.source_name}: {e.message}</div>)}
      {!data.results.length ? <div className="empty" style={{ margin: 20 }}><HvIcon name="search" />No candidates in these sources match the job&apos;s filters.</div>
        : <div className="tw"><table data-ui="table">
          <thead><tr><th>#</th><th>Candidate</th><th>Match</th><th>Required skills</th><th className="opt">Experience</th><th className="opt">Location</th><th className="opt">Source</th><th>Actions</th></tr></thead>
          <tbody>{data.results.map((r, i) => <tr key={`${r.source_id}:${r.ref}`}>
            <td>{i + 1}</td>
            <td><div className="who"><Avatar name={r.name} /><div><button type="button" data-ui="button" className="namebtn" onClick={() => setOpen(r)}>{r.name}</button><small>{r.email || r.file_name || r.ref}</small></div></div></td>
            <td><span className={`chip ${tone(r.score)}`}>{r.score == null ? "–" : `${r.score}%`}</span><small style={{ display: "block", color: "var(--muted)" }}>{r.label}</small></td>
            <td><div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>{r.skills.map(c => <span key={c.skill} className={`chip ${c.status === "matched" ? "green" : c.status === "partial" ? "amber" : "red"}`}>{c.status === "matched" ? "✓" : "✕"} {c.skill}</span>)}</div></td>
            <td className="opt">{r.experience_years == null ? "–" : `${r.experience_years} yrs`}</td>
            <td className="opt">{r.location || "–"}</td>
            <td className="opt"><small>{r.source_name}</small></td>
            <td><div className="act" style={{ opacity: 1 }}>
              <button type="button" data-ui="button" className="ibtn" title="Evidence and résumé" aria-label={`Open ${r.name}`} onClick={() => setOpen(r)}><HvIcon name="eye" /></button>
            </div></td>
          </tr>)}</tbody></table></div>}
      <p style={{ fontSize: 12, color: "var(--muted)", padding: "10px 20px 16px" }}>{data.notice}</p>
    </section>}
    {open && data && <ResultDrawer result={open} jobId={data.job.id} jobTitle={data.job.title} onClose={() => setOpen(null)} onAdded={msg => { setOpen(null); setNotice(msg); }} />}
  </>;
}

function ResultDrawer({ result, jobId, jobTitle, onClose, onAdded }: { result: Result; jobId: number; jobTitle: string; onClose: () => void; onAdded: (msg: string) => void }) {
  const [text, setText] = useState<string | null>(null), [hasFile, setHasFile] = useState(false);
  const [email, setEmail] = useState(result.email ?? ""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [added, setAdded] = useState<{ message: string; path: string } | null>(null);
  const base = `/api/v1/rms/talent-sources/${result.source_id}/document?ref=${encodeURIComponent(result.ref)}&job_id=${jobId}`;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  async function readResume() {
    setError("");
    try { const doc = await api<{ text: string; has_file: boolean }>(base); setText(doc.text || "No readable text in this résumé."); setHasFile(doc.has_file); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not read the résumé."); }
  }
  async function add() {
    setBusy(true); setError("");
    try {
      const r = await api<{ message: string; profile_path: string }>(`/api/v1/rms/talent-sources/${result.source_id}/add-to-job`, {
        method: "POST", body: JSON.stringify({ ref: result.ref, job_id: jobId, email: email.trim() || null }) });
      setAdded({ message: r.message, path: r.profile_path });
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add to the job."); }
    finally { setBusy(false); }
  }
  return <>
    <div className="scrim open" aria-hidden="true" onClick={onClose} />
    <aside className="drawer open" role="dialog" aria-modal="true" aria-label={`${result.name} match`} style={{ width: "min(720px,calc(100vw - 24px))" }}>
      <div className="dh"><Avatar name={result.name} size="lg" />
        <div><h3>{result.name}</h3><p>{[result.email, result.phone, result.location].filter(Boolean).join(" · ") || result.file_name || result.ref}</p></div>
        <button type="button" data-ui="button" className="ibtn x" aria-label="Close" onClick={onClose}><HvIcon name="x" /></button></div>
      <div className="db" style={{ display: "grid", gap: 14, alignContent: "start" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
          <span className={`chip ${tone(result.score)}`}>{result.score == null ? "Not enough data" : `${result.score}% · ${result.label}`}</span>
          {result.passes_mandatory ? <span className="chip green">All required skills evidenced</span> : <span className="chip red">Missing: {result.missing_mandatory.join(", ")}</span>}
          <span className="tag">Source: {result.source_name}</span><span className="tag">Checked {when(result.checked_at)}</span>
        </div>
        <div><p className="sect" style={{ marginBottom: 8 }}>Score breakdown</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 8 }}>{result.breakdown.map(b =>
            <div key={b.key} className="card" style={{ padding: 10 }}><small style={{ color: "var(--muted)" }}>{b.label}</small><div style={{ fontWeight: 700 }}>{b.score == null ? "n/a" : `${b.score}%`}</div></div>)}</div></div>
        {result.evidence.length > 0 && <div><p className="sect" style={{ marginBottom: 8 }}>Evidence from the résumé</p>
          {result.evidence.map(e => <div key={e.skill} style={{ fontSize: 13, marginBottom: 6 }}><span className="chip green">{e.skill}</span> <q style={{ color: "var(--ink-2,#374151)" }}>{e.quote}</q></div>)}</div>}
        {result.concepts && (result.concepts.matched.length > 0 || result.concepts.missing.length > 0) && <div>
          <p className="sect" style={{ marginBottom: 8 }}>Job description fit</p>
          {result.concepts.matched.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center", marginBottom: 6 }}>
            <small style={{ color: "var(--muted)", marginRight: 4 }}>Found:</small>{result.concepts.matched.map(c => <span key={c} className="chip green">{c}</span>)}</div>}
          {result.concepts.missing.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
            <small style={{ color: "var(--muted)", marginRight: 4 }}>Not found:</small>{result.concepts.missing.map(c => <span key={c} className="chip grey">{c}</span>)}</div>}
        </div>}
        {(result.highlights.length > 0 || result.gaps.length > 0) && <div style={{ display: "grid", gridTemplateColumns: result.highlights.length && result.gaps.length ? "1fr 1fr" : "1fr", gap: 12 }}>
          {result.highlights.length > 0 && <div><p className="sect" style={{ marginBottom: 6 }}>Highlights</p><ul style={{ fontSize: 13, paddingLeft: 18 }}>{result.highlights.map(h => <li key={h}>{h}</li>)}</ul></div>}
          {result.gaps.length > 0 && <div><p className="sect" style={{ marginBottom: 6 }}>Gaps to check</p><ul style={{ fontSize: 13, paddingLeft: 18 }}>{result.gaps.map(g => <li key={g}>{g}</li>)}</ul></div>}</div>}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" data-ui="button" className="btn sm" onClick={() => void readResume()}><HvIcon name="file" />Read résumé</button>
          {hasFile && <a className="btn sm" href={`${base}&download=true`}><HvIcon name="download" />Download original</a>}
        </div>
        {text != null && <div style={{ whiteSpace: "pre-wrap", fontSize: 12.5, maxHeight: 260, overflow: "auto", border: "1px solid var(--line,#eee)", borderRadius: 10, padding: 12 }}>{text}</div>}
        <div className="card" style={{ padding: 14 }}>
          <p className="sect" style={{ marginBottom: 8 }}>Add to {jobTitle}</p>
          {added ? <div role="status" className="info green"><HvIcon name="check" />{added.message} <Link className="btn link" href={added.path}>Open candidate</Link></div>
            : <><p style={{ fontSize: 12.5, color: "var(--muted)", marginBottom: 8 }}>Only this person is copied into Hirava, as an applicant for the job. The rest of the source stays where it is.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input data-ui="field" className="input" aria-label="Candidate email" placeholder="Candidate email" value={email} onChange={e => setEmail(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
                <button type="button" data-ui="button" className="btn primary" disabled={busy} onClick={() => { void add().then(() => undefined); }}><HvIcon name="plus" />{busy ? "Adding…" : "Add to job"}</button></div></>}
          {added && <button type="button" data-ui="button" className="btn sm" style={{ marginTop: 8 }} onClick={() => onAdded(`${result.name}: ${added.message}`)}>Done</button>}
        </div>
        {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
      </div>
    </aside>
  </>;
}

function SourcesTab({ sources, mappable, isAdmin, onChanged }: { sources: Source[] | null; mappable: Record<string, string>; isAdmin: boolean; onChanged: () => Promise<void> | void }) {
  const [editing, setEditing] = useState<Source | "new" | null>(null);
  const [busy, setBusy] = useState(""), [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [columns, setColumns] = useState<Record<string, string[]>>({});
  async function test(s: Source) {
    setBusy(s.id); setMessage(null);
    try {
      const r = await api<{ ok: boolean; message: string; columns?: string[] }>(`/api/v1/rms/talent-sources/${s.id}/test`, { method: "POST" });
      setMessage({ ok: r.ok, text: `${s.name}: ${r.message}` });
      if (r.columns) setColumns(c => ({ ...c, [s.id]: r.columns! }));
      await onChanged();
    } catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "The test failed." }); }
    finally { setBusy(""); }
  }
  async function index(s: Source, drop = false) {
    if (drop && !window.confirm(`Delete the index of ${s.name}? Searches will read every file again until it is rebuilt.`)) return;
    setBusy(s.id); setMessage(null);
    try {
      const r = await api<{ message: string }>(`/api/v1/rms/talent-sources/${s.id}/index`, { method: drop ? "DELETE" : "POST" });
      setMessage({ ok: true, text: `${s.name}: ${r.message}` }); await onChanged();
    } catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "The index could not be updated." }); }
    finally { setBusy(""); }
  }
  async function remove(s: Source) {
    if (!window.confirm(`Disconnect ${s.name}? Its saved credentials are deleted. The client's data is not touched and the activity log is kept.`)) return;
    try { await api(`/api/v1/rms/talent-sources/${s.id}`, { method: "DELETE" }); setMessage({ ok: true, text: `${s.name} disconnected.` }); await onChanged(); }
    catch (e) { setMessage({ ok: false, text: e instanceof Error ? e.message : "Could not disconnect." }); }
  }
  return <>
    <section className="card flush" aria-label="Connected sources">
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div><h3 style={{ margin: 0 }}>Connected sources</h3><small style={{ color: "var(--muted)" }}>Read-only connections to where your candidates already are. Credentials are stored encrypted.</small></div>
        {isAdmin && <button type="button" data-ui="button" className="btn primary" onClick={() => setEditing("new")}><HvIcon name="plus" />Connect a source</button>}
      </div>
      {message && <div role={message.ok ? "status" : "alert"} className={`info ${message.ok ? "green" : "red"}`} style={{ margin: "0 20px 12px" }}><HvIcon name={message.ok ? "check" : "alert"} />{message.text}</div>}
      {!sources ? <div className="empty" style={{ margin: 20 }}><HvIcon name="clock" />Loading…</div>
        : !sources.length ? <div className="empty" style={{ margin: 20 }}><HvIcon name="link" />No sources connected yet.{!isAdmin && " Ask an administrator to connect one."}</div>
        : <div className="tw"><table data-ui="table"><thead><tr><th>Source</th><th>Type</th><th>Status</th><th className="opt">Last checked</th>{isAdmin && <th>Actions</th>}</tr></thead>
          <tbody>{sources.map(s => <tr key={s.id}>
            <td><b>{s.name}</b><small style={{ display: "block", color: "var(--muted)" }}>{describe(s)}</small></td>
            <td>{KIND_LABEL[s.kind]}</td>
            <td><span className={`chip ${s.status === "ok" ? "green" : s.status === "failed" ? "red" : "grey"}`}>{s.status === "ok" ? "Connected" : s.status === "failed" ? "Failed" : "Not tested"}</span>
              {s.status_message && <small style={{ display: "block", color: "var(--muted)", maxWidth: 360 }}>{s.status_message}</small>}
              {s.index && (s.config.index_enabled || s.index.entries > 0) && <small style={{ display: "block", color: "var(--muted)" }}>
                Index: {s.index.entries} file{s.index.entries === 1 ? "" : "s"} · {s.index.indexed_at ? `built ${when(s.index.indexed_at)}` : "not built yet"}</small>}</td>
            <td className="opt">{when(s.checked_at)}</td>
            {isAdmin && <td><div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" data-ui="button" className="btn sm" disabled={busy === s.id} onClick={() => void test(s)}><HvIcon name="check" />{busy === s.id ? "Testing…" : "Test"}</button>
              {FILE_KINDS.includes(s.kind) && <button type="button" data-ui="button" className="btn sm" disabled={busy === s.id} onClick={() => void index(s)}
                title="Read each file once and keep only derived attributes, so later searches read only résumés that can match"><HvIcon name="refresh" />{s.index?.entries ? "Refresh index" : "Build index"}</button>}
              {FILE_KINDS.includes(s.kind) && !!s.index?.entries && <button type="button" data-ui="button" className="btn sm" disabled={busy === s.id} onClick={() => void index(s, true)}><HvIcon name="trash" />Delete index</button>}
              <button type="button" data-ui="button" className="btn sm" onClick={() => setEditing(s)}><HvIcon name="edit" />Edit</button>
              <button type="button" data-ui="button" className="btn sm no" onClick={() => void remove(s)}><HvIcon name="trash" />Disconnect</button></div></td>}
          </tr>)}</tbody></table></div>}
    </section>
    {editing && <SourceModal source={editing === "new" ? null : editing} mappable={mappable} columns={editing !== "new" ? columns[editing.id] : undefined}
      onClose={() => setEditing(null)} onSaved={async (msg, saved) => { setEditing(null); setMessage({ ok: true, text: msg }); await onChanged(); if (saved) void test(saved); }} />}
  </>;
}

function describe(s: Source) {
  const c = s.config as Record<string, string>;
  if (s.kind === "postgres") return `${c.username}@${c.host}/${c.database} · ${c.schema || "public"}.${c.table}`;
  if (s.kind === "mysql") return `${c.username}@${c.host}/${c.database} · ${c.schema ? `${c.schema}.` : ""}${c.table}`;
  if (s.kind === "s3") return `s3://${c.bucket}/${c.prefix || ""}`;
  if (s.kind === "gcs") return `gs://${c.bucket}/${c.prefix || ""}`;
  if (s.kind === "azure_blob") return `Azure container (SAS link)${c.prefix ? ` · ${c.prefix}` : ""}`;
  if (s.kind === "rest_api") return `${c.base_url || ""}${c.search_path || ""}`;
  return String(c.path || "");
}

function SourceModal({ source, mappable, columns, onClose, onSaved }: { source: Source | null; mappable: Record<string, string>; columns?: string[];
  onClose: () => void; onSaved: (message: string, saved?: Source) => void }) {
  const initial = (source?.config ?? {}) as Record<string, unknown>;
  const [kind, setKind] = useState<Kind>(source?.kind ?? "postgres");
  const [name, setName] = useState(source?.name ?? "");
  const [config, setConfig] = useState<Record<string, string>>(Object.fromEntries(Object.entries(initial).filter(([k]) => k !== "mapping" && k !== "params").map(([k, v]) => [k, String(v ?? "")])));
  const [mapping, setMapping] = useState<Record<string, string>>((initial.mapping as Record<string, string>) ?? {});
  const [params, setParams] = useState<Record<string, string>>((initial.params as Record<string, string>) ?? {});
  const [secret, setSecret] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const set = (k: string) => (e: { target: { value: string } }) => setConfig(c => ({ ...c, [k]: e.target.value }));
  const fields: Record<Kind, [string, string, string?][]> = {
    postgres: [["host", "Host"], ["port", "Port", "5432"], ["database", "Database"], ["username", "Read-only user"], ["schema", "Schema", "public"], ["table", "Table or view"]],
    mysql: [["host", "Host"], ["port", "Port", "3306"], ["database", "Database"], ["username", "Read-only user"], ["schema", "Schema (optional)", "same as database"], ["table", "Table or view"]],
    s3: [["bucket", "Bucket"], ["prefix", "Folder (prefix)", "resumes/"], ["region", "Region", "ap-south-1"]],
    gcs: [["bucket", "Bucket"], ["prefix", "Folder (prefix)", "resumes/"]],
    azure_blob: [["prefix", "Folder (prefix, optional)", "resumes/"]],
    folder: [["path", "Folder path"]],
    rest_api: [["base_url", "API address", "https://ats.example.com/api"], ["search_path", "Search path", "/candidates"], ["records_path", "Records in the response at", "data.items"],
      ["document_path", "Résumé path (optional)", "/candidates/{ref}/resume"]],
  };
  const secretInput = (key: string, label: string, hidden = true) => <div key={key} className="f"><label htmlFor={`src-${key}`}>{label}{source?.has_secret ? " (leave blank to keep)" : ""}</label>
    <input id={`src-${key}`} data-ui="field" className="input" type={hidden ? "password" : "text"} autoComplete="new-password" value={secret[key] ?? ""}
      onChange={e => setSecret(s => ({ ...s, [key]: e.target.value }))} /></div>;
  async function save() {
    setBusy(true); setError("");
    const cfg: Record<string, unknown> = { ...config };
    if (MAPPED_KINDS.includes(kind)) cfg.mapping = mapping;
    if (kind === "rest_api") cfg.params = params;
    if (cfg.port) cfg.port = Number(cfg.port);
    if (FILE_KINDS.includes(kind)) {
      cfg.index_enabled = config.index_enabled === "true";
      cfg.index_retention_days = Number(config.index_retention_days || 30);
    }
    const secrets = Object.fromEntries(Object.entries(secret).filter(([, v]) => v));
    try {
      const saved = source
        ? await api<Source>(`/api/v1/rms/talent-sources/${source.id}`, { method: "PATCH", body: JSON.stringify({ name, config: cfg, ...(Object.keys(secrets).length ? { secret: secrets } : {}) }) })
        : await api<Source>("/api/v1/rms/talent-sources", { method: "POST", body: JSON.stringify({ name, kind, config: cfg, secret: secrets }) });
      onSaved(`${saved.name} saved. Testing the connection…`, saved);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  return <HvModal open onClose={onClose} title={source ? `Edit ${source.name}` : "Connect a source"} icon="link" width={640}
    subtitle="Use a read-only account. Hirava filters at the source and reads only the records a search needs."
    footer={<><button type="button" data-ui="button" className="btn" onClick={onClose}>Cancel</button>
      <button type="button" data-ui="button" className="btn primary" disabled={busy || name.trim().length < 2} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save and test"}</button></>}>
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
      <div className="f"><label htmlFor="src-name">Name</label><input id="src-name" data-ui="field" className="input" value={name} placeholder="e.g. Client ATS database" onChange={e => setName(e.target.value)} /></div>
      <div className="f"><label htmlFor="src-kind">Type</label><select id="src-kind" data-ui="field" className="input" value={kind} disabled={!!source} onChange={e => setKind(e.target.value as Kind)}>
        {(Object.keys(KIND_LABEL) as Kind[]).map(k => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}</select></div>
      {fields[kind].map(([k, label, placeholder]) => <div key={k} className="f" style={k === "path" || k === "base_url" || (kind === "azure_blob" && k === "prefix") ? { gridColumn: "1 / -1" } : undefined}><label htmlFor={`src-${k}`}>{label}</label>
        <input id={`src-${k}`} data-ui="field" className="input" value={config[k] ?? ""} placeholder={placeholder} onChange={set(k)} /></div>)}
      {(kind === "postgres" || kind === "mysql") && <>
        {secretInput("password", "Password")}
        <div className="f"><label htmlFor="src-ssl">SSL</label><select id="src-ssl" data-ui="field" className="input" value={config.sslmode || "require"} onChange={set("sslmode")}>
          {["require", "verify-full", "verify-ca", "prefer", "disable"].map(v => <option key={v}>{v}</option>)}</select></div>
        <div className="f" style={{ gridColumn: "1 / -1" }}><label htmlFor="src-ca">CA certificate (PEM, optional)</label>
          <textarea id="src-ca" data-ui="field" className="input" rows={2} value={config.ssl_ca_pem ?? ""} placeholder="-----BEGIN CERTIFICATE-----" onChange={set("ssl_ca_pem")} /></div>
      </>}
      {(kind === "s3" || kind === "gcs") && <>
        {secretInput("access_key_id", kind === "gcs" ? "HMAC access ID" : "Access key ID", false)}
        {secretInput("secret_access_key", kind === "gcs" ? "HMAC secret" : "Secret access key")}
        {kind === "gcs" && <p className="hint" style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)" }}>Create an HMAC key for a service account that has only the Storage Object Viewer role on this bucket.</p>}
      </>}
      {kind === "azure_blob" && <>
        <div style={{ gridColumn: "1 / -1" }}>{secretInput("sas_url", "Container SAS URL")}</div>
        <p className="hint" style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)", marginTop: -4 }}>In the Azure portal: container → Shared access tokens → permissions Read and List only, with an expiry date. Paste the full Blob SAS URL.</p>
      </>}
      {kind === "rest_api" && <>
        <div className="f"><label htmlFor="src-method">Search method</label><select id="src-method" data-ui="field" className="input" value={config.method || "GET"} onChange={set("method")}>
          <option value="GET">GET (query string)</option><option value="POST">POST (JSON body)</option></select></div>
        {/* Sign-in fields share one full-width row, so a single field never sits next to an empty column. */}
        <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 12 }}>
          <div className="f"><label htmlFor="src-auth">Sign-in</label><select id="src-auth" data-ui="field" className="input" value={config.auth_type || "bearer"} onChange={set("auth_type")}>
            <option value="bearer">Bearer token</option><option value="header">API key header</option><option value="basic">User name and password</option><option value="none">None</option></select></div>
          {config.auth_type === "header" && <div className="f"><label htmlFor="src-auth_header">Key header name</label>
            <input id="src-auth_header" data-ui="field" className="input" value={config.auth_header ?? ""} placeholder="X-API-Key" onChange={set("auth_header")} /></div>}
          {(config.auth_type || "bearer") === "basic" ? <>{secretInput("username", "User name", false)}{secretInput("password", "Password")}</>
            : (config.auth_type || "bearer") !== "none" && secretInput("token", config.auth_type === "header" ? "API key" : "Token")}
        </div>
        <div style={{ gridColumn: "1 / -1", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" data-ui="button" className="btn sm" onClick={() => { setConfig(c => ({ ...c, ...AGENT_PRESET })); setMapping(m => ({ ...AGENT_MAPPING, ...m })); }}>
            <HvIcon name="link" />Use Hirava connector agent settings</button>
          <small style={{ color: "var(--muted)", flex: 1, minWidth: 220 }}>For clients who run the Hirava agent inside their network next to their résumé store. For an ATS, use the paths and field names from its API documentation.</small>
        </div>
        <div style={{ gridColumn: "1 / -1" }}><p className="sect" style={{ margin: "4px 0 6px" }}>Search parameter names (leave blank for the standard names)</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(110px,1fr))", gap: 8 }}>
            {[["skills", "Skills"], ["min_experience", "Min experience"], ["max_experience", "Max experience"], ["location", "Location"], ["limit", "Limit"]].map(([k, label]) =>
              <div key={k} className="f"><label htmlFor={`param-${k}`}>{label}</label><input id={`param-${k}`} data-ui="field" className="input" value={params[k] ?? ""} placeholder={k}
                onChange={e => setParams(p => ({ ...p, [k]: e.target.value }))} /></div>)}</div></div>
      </>}
      {FILE_KINDS.includes(kind) && <div style={{ gridColumn: "1 / -1", display: "grid", gridTemplateColumns: "2fr 1fr", gap: 12, alignItems: "end" }}>
        <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 13 }}>
          <input type="checkbox" checked={config.index_enabled === "true"} onChange={e => setConfig(c => ({ ...c, index_enabled: e.target.checked ? "true" : "false" }))} style={{ marginTop: 3 }} />
          <span>Keep a search index for faster searches<small style={{ display: "block", color: "var(--muted)" }}>Each file is read once. Hirava keeps only experience, location and scrambled word fingerprints (no résumé text or contact details) and reads only résumés that can match.</small></span></label>
        <div className="f"><label htmlFor="src-ret">Delete index entries after (days)</label><input id="src-ret" data-ui="field" className="input" type="number" min={1} max={365}
          value={config.index_retention_days ?? "30"} onChange={set("index_retention_days")} disabled={config.index_enabled !== "true"} /></div>
      </div>}
      {kind === "folder" && <p className="hint" style={{ gridColumn: "1 / -1", fontSize: 12, color: "var(--muted)" }}>Only folders your Hirava administrator has allowed on the server can be used (for example a mounted company share). PDF, Word (.docx) and text résumés are read.</p>}
    </div>
    {MAPPED_KINDS.includes(kind) && <div style={{ marginTop: 16 }}>
      <p className="sect" style={{ marginBottom: 6 }}>Field mapping</p>
      <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 10 }}>{kind === "rest_api"
        ? <>Tell Hirava where each detail is in a record, as a field name or dotted path (for example <code>profile.email</code>). {columns ? "Fields found in the API's records are offered below." : "Save once to test; the fields found in the API's records then appear as choices."}</>
        : <>Tell Hirava which column holds each detail. {columns ? "Pick from the columns found in the table." : "Save once to test the connection; the table's columns then appear here as choices."}</>} Record ID is required.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
        {Object.entries(mappable).map(([key, label]) => <div key={key} className="f"><label htmlFor={`map-${key}`}>{label}</label>
          {columns ? <select id={`map-${key}`} data-ui="field" className="input" value={mapping[key] ?? ""} onChange={e => setMapping(m => ({ ...m, [key]: e.target.value }))}>
            <option value="">{kind === "rest_api" ? "Not in these records" : "Not in this table"}</option>{[...new Set([...columns, ...(mapping[key] ? [mapping[key]] : [])])].map(c => <option key={c}>{c}</option>)}</select>
            : <input id={`map-${key}`} data-ui="field" className="input" value={mapping[key] ?? ""} placeholder={kind === "rest_api" ? "field path" : "column name"} onChange={e => setMapping(m => ({ ...m, [key]: e.target.value }))} />}</div>)}
      </div></div>}
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
  </HvModal>;
}

function ActivityTab() {
  const [events, setEvents] = useState<Event[] | null>(null), [error, setError] = useState("");
  useEffect(() => { api<{ events: Event[] }>("/api/v1/rms/talent-sources/activity").then(v => setEvents(v.events)).catch(e => setError(e instanceof Error ? e.message : "Could not load the log.")); }, []);
  return <section className="card flush" aria-label="Activity log">
    <div className="toolbar"><div><h3 style={{ margin: 0 }}>Activity log</h3><small style={{ color: "var(--muted)" }}>Every connection, search, résumé read and copy, with who did it and why.</small></div></div>
    {error ? <div role="alert" className="info red" style={{ margin: 20 }}><HvIcon name="alert" />{error}</div>
      : !events ? <div className="empty" style={{ margin: 20 }}><HvIcon name="clock" />Loading…</div>
      : !events.length ? <div className="empty" style={{ margin: 20 }}><HvIcon name="clock" />No activity yet.</div>
      : <div className="tw"><table data-ui="table"><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Source</th><th className="opt">Purpose</th><th>Records</th></tr></thead>
        <tbody>{events.map(e => <tr key={e.id}><td>{when(e.at)}</td><td>{e.actor}</td><td>{ACTIONS[e.action] ?? e.action}</td><td>{e.source_name}</td>
          <td className="opt"><small>{e.purpose || "–"}</small></td><td>{e.records || "–"}</td></tr>)}</tbody></table></div>}
  </section>;
}

"use client";

// Applicants of one job. Markup and classes follow the approved prototype (new screens/applicants.html);
// the API, filters, paging, bulk moves, shortlist toggle and the match slide-over behaviour are unchanged.
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, CountUp } from "@/features/hv/primitives";
import { ApplicantPanel, Track, WORKFLOW, band, initials, lpa, setStage, stageChip, type Chip } from "./ApplicantPanel";
import styles from "./applicants.module.css";

type Item = { id: number; name: string; title: string; email: string; stage: string; score: number | null; label: string; skills: Chip[];
  experience_years: number | null; location: string; notice_days: number | null };
type Data = {
  job: { title: string; status: string; location?: string; experience_years?: number | null; salary_min?: string | null; salary_max?: string | null; created_at?: string; notice_period?: string };
  counts: Record<"applicants" | "shortlisted" | "on_hold" | "interviewed" | "offered" | "rejected", number>;
  tabs: Record<string, number>; total: number; matched_at: number; locations: string[]; items: Item[]; pool_truncated: boolean;
};
const PAGE = 10;
const TABS: [string, string][] = [["all", "All applicants"], ["matched", "AI matched"], ["shortlisted", "Shortlisted"], ["on_hold", "On hold"], ["rejected", "Rejected"]];
const EXPERIENCE: Record<string, [number?, number?]> = { "": [], "0-2": [0, 2], "2-5": [2, 5], "5-8": [5, 8], "8+": [8] };
const TAB_ON = { background: "#fff", boxShadow: "0 2px 6px #33265b14" };
const scoreTone = (score: number | null) => ({ high: "s-hi", mid: "s-mid", low: "s-lo", none: "" } as Record<string, string>)[band(score)];

export function ApplicantsWorkspace({ alias, view, onView, board }: { alias: string; view: "ranked" | "board"; onView: (view: "ranked" | "board") => void; board: ReactNode }) {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [minScore, setMinScore] = useState("");
  const [experience, setExperience] = useState("");
  const [location, setLocation] = useState("");
  const [notice, setNotice] = useState("");
  const [sort, setSort] = useState("match");
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [checked, setChecked] = useState<number[]>([]);
  const [message, setMessage] = useState("");
  const [reload, setReload] = useState(0);
  const drawer = useRef<HTMLElement>(null);
  const panelOpen = selected != null;

  useEffect(() => { const timer = setTimeout(() => { setQuery(search.trim()); setPage(0); }, 300); return () => clearTimeout(timer); }, [search]);

  const params = useMemo(() => {
    const p = new URLSearchParams({ tab, sort, offset: String(page * PAGE), limit: String(PAGE) });
    const [low, high] = EXPERIENCE[experience] ?? [];
    if (query) p.set("q", query);
    if (minScore) p.set("min_score", minScore);
    if (low != null) p.set("min_experience", String(low));
    if (high != null) p.set("max_experience", String(high));
    if (location) p.set("location", location);
    if (notice) p.set("max_notice", notice);
    return p.toString();
  }, [tab, sort, page, query, minScore, experience, location, notice]);

  useEffect(() => {
    let active = true;
    void (async () => {
      setLoading(true);
      try {
        const response = await fetch(`/api/v1/rms/jobs/${alias}/applicants?${params}`, { cache: "no-store" });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "We couldn't load the applicants.");
        if (active) { setData(body); setError(""); }
      } catch (e) { if (active) setError((e as Error).message); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [alias, params, reload]);

  // The match panel opens as a slide-over: focus moves into it, Esc closes it
  // (unless a nested dialog such as the resume preview is open), the page behind
  // stops scrolling, and focus returns to the row control that opened it.
  useEffect(() => {
    if (!panelOpen) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawer.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; opener?.focus(); };
  }, [panelOpen]);

  function filter(set: (value: string) => void) { return (value: string) => { set(value); setPage(0); setChecked([]); }; }
  const refresh = () => setReload(value => value + 1);

  async function bulk(status: string) {
    const ids = checked.filter(id => !WORKFLOW.includes(data?.items.find(item => item.id === id)?.stage ?? ""));
    setMessage("");
    const failed: string[] = [];
    for (const id of ids) { try { await setStage(id, status); } catch { failed.push(String(id)); } }
    const skipped = checked.length - ids.length;
    setMessage(`${ids.length - failed.length} moved to ${status}.${skipped ? ` ${skipped} with an offer in progress were skipped.` : ""}${failed.length ? ` ${failed.length} could not be updated.` : ""}`);
    setChecked([]); refresh();
  }

  async function toggleShortlist(item: Item) {
    try { await setStage(item.id, item.stage === "Shortlisted" ? "Unassessed" : "Shortlisted"); refresh(); }
    catch (e) { setMessage((e as Error).message); }
  }

  const job = data?.job;
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const salary = job && (job.salary_min || job.salary_max) ? [job.salary_min, job.salary_max].filter(Boolean).map(v => lpa(Number(v))).join(" – ") : "";
  const allChecked = !!data?.items.length && data.items.every(item => checked.includes(item.id));
  const profileHref = (id: number) => `/RMS/candidates/${alias}/${id}?jobTitle=${encodeURIComponent(job?.title ?? "")}`;

  return <div className="hv" data-page="applicants">
    <Link className="back" href="/RMS/candidates">← All jobs and candidates</Link>
    <div className="jh">
      <div>
        <h1 data-ui="title" style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-.7px", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {job?.title ?? "Applicants"}{job && <span className={`chip dot ${job.status === "published" ? "green" : "grey"}`} style={{ textTransform: "capitalize" }}>{job.status === "published" ? "Active" : job.status}</span>}
        </h1>
        {job && <div className="meta">
          <span>Job #{alias}</span>{job.location && <span>{job.location}</span>}{job.experience_years != null && <span>{job.experience_years}+ years</span>}
          {salary && <span>{salary}</span>}{job.notice_period && <span>Notice up to {job.notice_period}</span>}
          {job.created_at && <span>Created {new Date(job.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>}
        </div>}
      </div>
      {data && <div className="counts" aria-label="Application summary">
        <div><b><CountUp value={data.counts.applicants} /></b><small>Applicants</small></div><div><b><CountUp value={data.counts.shortlisted} /></b><small>Shortlisted</small></div>
        <div><b><CountUp value={data.counts.interviewed} /></b><small>Interviewed</small></div><div><b><CountUp value={data.counts.offered} /></b><small>Offered</small></div>
      </div>}
    </div>

    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <div className="tabs" role="group" aria-label="View">{(["ranked", "board"] as const).map(option =>
        <button data-ui="button" type="button" key={option} aria-pressed={view === option} className={view === option ? "on" : ""} style={view === option ? TAB_ON : undefined} onClick={() => onView(option)}>
          <HvIcon name={option === "ranked" ? "list" : "board"} />{option === "ranked" ? "Ranked list" : "Board"}</button>)}</div>
      <Link className="btn sm" href={`/RMS/candidates/create?id=${alias}`} style={{ marginLeft: "auto" }}>+ New candidate</Link>
    </div>

    {view === "board" && <section>{board}</section>}
    {view === "ranked" && <div className="alayout" data-panel="closed">
      <section className="card flush" aria-label="Applicants">
        <div className="toolbar" style={{ paddingBottom: 0 }}>
          <div className="tabs" role="tablist" aria-label="Applicant groups">
            {TABS.map(([key, label]) => <button data-ui="button" type="button" key={key} role="tab" aria-selected={tab === key} className={tab === key ? "on" : ""} style={tab === key ? TAB_ON : undefined} onClick={() => { filter(setTab)(key); }}>
              {label}{data && ` (${data.tabs[key] ?? 0})`}</button>)}
          </div>
        </div>
        <div className="toolbar">
          <div className="in-ico"><HvIcon name="search" /><input data-ui="field" className="input" type="search" aria-label="Search applicants" placeholder="Search name, skill, location…" value={search} onChange={e => setSearch(e.target.value)} style={{ width: 230 }} /></div>
          <select data-ui="field" className="input" aria-label="Match score" value={minScore} onChange={e => filter(setMinScore)(e.target.value)}><option value="">Any match</option><option value="80">80%+</option><option value="70">70%+</option><option value="50">50%+</option></select>
          <select data-ui="field" className="input" aria-label="Experience" value={experience} onChange={e => filter(setExperience)(e.target.value)}><option value="">Any experience</option>{Object.keys(EXPERIENCE).filter(Boolean).map(k => <option key={k} value={k}>{k} years</option>)}</select>
          <select data-ui="field" className="input" aria-label="Location" value={location} onChange={e => filter(setLocation)(e.target.value)}><option value="">Any location</option>{data?.locations.map(l => <option key={l}>{l}</option>)}</select>
          <select data-ui="field" className="input" aria-label="Notice period" value={notice} onChange={e => filter(setNotice)(e.target.value)}><option value="">Any notice</option>{[15, 30, 60, 90].map(d => <option key={d} value={d}>Up to {d} days</option>)}</select>
          <select data-ui="field" className="input" aria-label="Sort by" value={sort} onChange={e => filter(setSort)(e.target.value)}><option value="match">Sort: AI match</option><option value="recent">Sort: newest</option><option value="experience">Sort: experience</option><option value="name">Sort: name</option></select>
        </div>
        {!!checked.length && <div className="bulk" role="region" aria-label="Bulk actions"><span>{checked.length} selected</span>
          <button data-ui="button" type="button" className="btn sm" onClick={() => void bulk("Shortlisted")}>Shortlist</button>
          <button data-ui="button" type="button" className="btn sm" onClick={() => void bulk("On hold")}>Hold</button>
          <button data-ui="button" type="button" className="btn sm no" onClick={() => void bulk("Rejected")}>Reject</button>
          <button data-ui="button" type="button" className="btn sm" onClick={() => setChecked([])}>Clear</button></div>}
        {message && <div role="status" className="info" style={{ margin: "0 20px 12px" }}>{message}</div>}
        {error ? <div role="alert" className="info red" style={{ margin: "0 20px 16px", alignItems: "center" }}><HvIcon name="alert" />{error} <button data-ui="button" type="button" className="btn link" onClick={refresh}>Try again</button></div>
          : !data ? <div role="status" className="empty" style={{ margin: "0 20px 16px" }}><HvIcon name="clock" />Loading applicants…</div>
          : !data.items.length ? <div className="empty" style={{ margin: "0 20px 16px" }}><HvIcon name="search" />{data.counts.applicants ? "No applicants match these filters." : "No applications yet. Share the job's public application link to start receiving applicants."}</div>
          : <div className={`tw ${loading ? styles.busy : ""}`}><table data-ui="table" aria-busy={loading}>
            <thead><tr>
              <th><input data-ui="field" type="checkbox" className="chk" aria-label="Select all on this page" checked={allChecked} onChange={e => setChecked(e.target.checked ? data.items.map(i => i.id) : [])} /></th>
              <th>Candidate</th><th>AI match ↓</th><th>Key skills</th><th className="opt">Experience</th><th className="opt">Location</th><th className="opt">Notice</th><th>Stage</th><th>Actions</th>
            </tr></thead>
            <tbody>{data.items.map(item => <tr key={item.id} data-active={selected === item.id}>
              <td><input data-ui="field" type="checkbox" className="chk" aria-label={`Select ${item.name}`} checked={checked.includes(item.id)} onChange={e => setChecked(list => e.target.checked ? [...list, item.id] : list.filter(id => id !== item.id))} /></td>
              <td><div className="who"><Avatar name={item.name} initials={initials(item.name)} /><div><button data-ui="button" type="button" className="namebtn" onClick={() => setSelected(item.id)}>{item.name}</button><small>{item.title || item.email}</small></div></div></td>
              <td><div className="score" title={item.label}>{item.score == null ? <span style={{ color: "var(--muted)" }}>–</span> : <><Track percent={item.score} className={scoreTone(item.score)} />{item.score}%</>}</div></td>
              <td className="sk-col">{item.skills.some(s => s.status !== "missing") ? item.skills.filter(s => s.status !== "missing").slice(0, 3).map(s => <span key={s.skill} className="tag" style={{ marginRight: 4 }}>{s.skill}</span>)
                : <small style={{ color: "var(--muted)" }}>None matched</small>}</td>
              <td className="opt">{item.experience_years == null ? "–" : `${item.experience_years} yrs`}</td>
              <td className="opt">{item.location || "–"}</td>
              <td className="opt">{item.notice_days == null ? "–" : `${item.notice_days} days`}</td>
              <td><span className={`chip ${stageChip(item.stage)}`}>{item.stage}</span></td>
              <td><div className="act" style={{ opacity: 1 }}>
                <button data-ui="button" type="button" className="ibtn" aria-label={`View ${item.name}`} title="View match" onClick={() => setSelected(item.id)}><HvIcon name="eye" /></button>
                <button data-ui="button" type="button" className={`ibtn ${item.stage === "Shortlisted" ? styles.starOn : ""}`} aria-label={item.stage === "Shortlisted" ? `Remove ${item.name} from shortlist` : `Shortlist ${item.name}`} title="Shortlist"
                  aria-pressed={item.stage === "Shortlisted"} disabled={WORKFLOW.includes(item.stage)} style={WORKFLOW.includes(item.stage) ? { opacity: .35, cursor: "not-allowed" } : undefined} onClick={() => void toggleShortlist(item)}><HvIcon name="star" /></button>
                <Link className="ibtn" aria-label={`Open full profile of ${item.name}`} title="Full profile" href={profileHref(item.id)}><HvIcon name="more" /></Link>
              </div></td>
            </tr>)}</tbody>
          </table></div>}
        {data && data.total > 0 && <div className="pager">
          <span>Showing {page * PAGE + 1} – {Math.min(data.total, (page + 1) * PAGE)} of {data.total} applicants{data.pool_truncated ? " (newest 2,000 only)" : ""}</span>
          <div className="pg"><button data-ui="button" type="button" aria-label="Previous page" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>
            {Array.from({ length: pages }, (_, i) => i).filter(i => i < 2 || i >= pages - 2 || Math.abs(i - page) <= 1).map((i, index, list) => <span key={i} style={{ display: "flex", gap: 4 }}>
              {index > 0 && i - list[index - 1]! > 1 && <span style={{ padding: "0 4px", alignSelf: "center" }}>…</span>}
              <button data-ui="button" type="button" className={i === page ? "on" : ""} aria-current={i === page ? "page" : undefined} onClick={() => setPage(i)}>{i + 1}</button></span>)}
            <button data-ui="button" type="button" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>›</button></div>
        </div>}
        {data && <p style={{ fontSize: 11, color: "var(--muted)", padding: "0 20px 16px" }}>AI match combines resume skill evidence with experience, location, notice period and expected pay against this job. It guides review; recruiters make every decision. “AI matched” shows {data.matched_at}%+.</p>}
      </section>
    </div>}

    {selected != null && <>
      <div className={`scrim open ${styles.scrim}`} aria-hidden="true" onClick={() => setSelected(null)} />
      <aside ref={drawer} className={`drawer open ${styles.drawer}`} role="dialog" aria-modal="true" aria-label="Applicant match" tabIndex={-1} style={{ width: "min(580px,calc(100vw - 24px))" }}>
        <ApplicantPanel key={selected} alias={alias} id={selected} jobTitle={job?.title ?? ""} onClose={() => setSelected(null)} onChanged={refresh} />
      </aside>
    </>}
  </div>;
}

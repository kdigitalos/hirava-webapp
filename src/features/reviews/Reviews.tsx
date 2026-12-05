"use client";

// Performance reviews. Markup follows the approved prototype (new screens/reviews.html: pill tabs, feedback list,
// team table, cycle cards, drawers with star ratings); tasks, nominations, ratings, cycle actions and API calls
// are unchanged.
import { useCallback, useEffect, useMemo, useState } from "react";
import { hasRole, type RoleCarrier } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";
import { useGrow } from "@/features/hv/primitives";
import { Empty, HvDialog, HvTabs, Notice, PhotoAvatar } from "@/features/hr-operations/hv-kit";
import styles from "./Reviews.module.css";

type Question = { id: string; title: string; description: string };
type Person = { id: string; name: string; employeeCode: string };
type Cycle = { id: string; name: string; period_start: string; period_end: string; feedback_due: string; manager_due: string; questions: Question[];
  min_peers: number; max_peers: number; include_direct_reports: boolean; status: string; released_at: string | null;
  progress: { participants: number; finalized: number; requests: number; submitted: number; pending: number } };
type Answer = { rating: number | null; comment: string };
type Task = { id: string; relation: string; status: string; answers: Record<string, Answer>; subject: Person | null; cycle: { id: string; name: string; feedback_due: string; questions: Question[]; status: string } };
type Section = { responses: number; hidden: boolean; questions: { id: string; title: string; average: number | null; comments: string[] }[] };
type Results = { sections: Record<string, Section>; pending: number; final_rating: number | null; summary: string | null; status: string; employee: Person | null; cycle: { id: string; name: string } };
type Mine = { id: string; status: string; cycle: Cycle; peers: { employee: Person | null; status: string }[]; results: Results | null };
type Participant = { id: string; employee: Person | null; status: string; final_rating: number | null; self_done: boolean; peers: number; submitted: number; requests: number };

const RELATION: Record<string, string> = { self: "Self-review", peer: "Peer feedback", direct_report: "Upward feedback", manager: "Manager" };
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const STATUS: Record<string, string> = { draft: "grey", active: "green", closed: "amber", in_progress: "blue", finalized: "green", pending: "amber", submitted: "green" };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/reviews${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => (d.msg ?? "").replace(/^Value error, /, "")).join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "This could not be saved. Check the details and try again.");
  }
  return value as T;
}

function Pill({ status, label }: { status: string; label?: string }) {
  return <span className={`chip dot ${STATUS[status] ?? "grey"}`}>{label ?? status.replace("_", " ")}</span>;
}

function Track({ percent }: { percent: number }) {
  const w = useGrow(percent);
  return <div className="track"><i style={{ width: `${w}%` }} /></div>;
}

function Stars({ value, onChange, disabled }: { value: number | null; onChange: (value: number) => void; disabled?: boolean }) {
  return <div className={`stars ${styles.stars}`} role="radiogroup">{[1, 2, 3, 4, 5].map(n => <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} of 5`} disabled={disabled} onClick={() => onChange(n)}
    className={value && n <= value ? "on" : undefined}><HvIcon name="star" size={22} /></button>)}</div>;
}

function FeedbackForm({ task, onDone, onClose }: { task: Task; onDone: (message: string) => void; onClose: () => void }) {
  const [answers, setAnswers] = useState<Record<string, Answer>>(() => Object.fromEntries(task.cycle.questions.map(q => [q.id, task.answers[q.id] ?? { rating: null, comment: "" }])));
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const set = (id: string, patch: Partial<Answer>) => setAnswers(a => ({ ...a, [id]: { ...a[id], ...patch } }));
  const complete = task.cycle.questions.every(q => answers[q.id]?.rating);
  async function send(submit: boolean) {
    setBusy(true); setError("");
    try {
      if (submit) await api(`/requests/${task.id}/submit`, "POST", { answers }); else await api(`/requests/${task.id}`, "PUT", { answers });
      onDone(submit ? "Feedback submitted. Thank you." : "Draft saved.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function decline() {
    const reason = window.prompt("Why can't you give feedback? (for example, we have not worked together)") ?? "";
    if (reason.trim().length < 3) return;
    setBusy(true); setError("");
    try { await api(`/requests/${task.id}/decline`, "POST", { reason }); onDone("Request declined."); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const self = task.relation === "self";
  return <HvDialog kind="drawer" page="reviews" icon="star" label="Feedback form" onClose={onClose}
    title={self ? "Your self-review" : `Feedback for ${task.subject?.name}`}
    sub={<>{task.cycle.name} · due {day(task.cycle.feedback_due)}{!self && " · your name is not shown to them"}</>}
    footer={<>
      {!self && <button type="button" disabled={busy} onClick={() => void decline()} className={`btn ${styles.left}`}>I can&apos;t give feedback</button>}
      <button type="button" disabled={busy} onClick={() => void send(false)} className="btn">Save draft</button>
      <button type="button" disabled={busy || !complete} onClick={() => void send(true)} className="btn primary"><HvIcon name="check" />Submit</button>
    </>}>
    <div className={styles.stack}>
      <Notice error={error} />
      <p className={styles.muted}>1 = needs significant improvement · 3 = meets expectations · 5 = outstanding</p>
      <div>{task.cycle.questions.map(q => <section key={q.id} className="qq">
        <div className={styles.qHead}><div><b className={styles.qTitle}>{q.title}</b><p className={styles.muted}>{q.description}</p></div>
          <Stars value={answers[q.id]?.rating ?? null} onChange={rating => set(q.id, { rating })} /></div>
        <textarea rows={2} maxLength={2000} className={`input ${styles.comment}`} aria-label={`${q.title} comment`} placeholder={self ? "Examples from this period" : "Specific examples help most"} value={answers[q.id]?.comment ?? ""} onChange={e => set(q.id, { comment: e.target.value })} />
      </section>)}</div>
    </div>
  </HvDialog>;
}

function ResultsView({ results }: { results: Results }) {
  const order = ["self", "peer", "direct_report", "manager"];
  return <div className={styles.stack}>
    {results.final_rating != null && <div className={styles.final}>
      <div className={styles.finalNum}><b>{Number(results.final_rating).toFixed(1)}</b><small>final rating</small></div>
      {results.summary && <p>{results.summary}</p>}</div>}
    <div className={`tw ${styles.box}`}><table>
      <thead><tr><th>Competency</th>{order.filter(r => results.sections[r]).map(r => <th key={r} className={styles.right}>{RELATION[r]}<span className={styles.thSub}>{results.sections[r].responses} response{results.sections[r].responses === 1 ? "" : "s"}</span></th>)}</tr></thead>
      <tbody>{(results.sections.self?.questions.length ? results.sections.self.questions : Object.values(results.sections).find(s => s.questions.length)?.questions ?? []).map(q => <tr key={q.id}>
        <td><b>{q.title}</b></td>
        {order.filter(r => results.sections[r]).map(r => { const s = results.sections[r]; const v = s.questions.find(x => x.id === q.id)?.average;
          return <td key={r} className={`${styles.right} ${styles.num}`}>{s.hidden ? <span className={styles.hidden}><HvIcon name="lock" size={12} />{r === "manager" ? "final rating" : "too few"}</span> : v != null ? v.toFixed(1) : "—"}</td>; })}</tr>)}</tbody></table></div>
    {order.filter(r => results.sections[r] && !results.sections[r].hidden && results.sections[r].questions.some(q => q.comments.length)).map(r => <section key={r} className={styles.stackSm}>
      <p className="sect">{RELATION[r]} comments</p>
      {results.sections[r].questions.filter(q => q.comments.length).map(q => <div key={q.id}><p className={styles.muted}>{q.title}</p>
        <ul className={styles.comments}>{q.comments.map((c, i) => <li key={i}>{c}</li>)}</ul></div>)}</section>)}
    {Object.entries(results.sections).some(([r, s]) => s.hidden && r !== "manager" && s.responses > 0) && <p className={styles.muted}>Groups with fewer than two responses are hidden so nobody can be identified.</p>}
  </div>;
}

function MyWork({ onNotice }: { onNotice: (message: string) => void }) {
  const [tasks, setTasks] = useState<Task[] | null>(null), [mine, setMine] = useState<Mine[]>([]), [people, setPeople] = useState<Person[]>([]);
  const [open, setOpen] = useState<Task | null>(null), [nominating, setNominating] = useState<string | null>(null), [picked, setPicked] = useState<string[]>([]), [error, setError] = useState("");
  const fetchAll = useCallback(() => Promise.all([api<Task[]>("/my-tasks"), api<Mine[]>("/mine"), api<Person[]>("/colleagues")]), []);
  const reload = useCallback(async () => { const [t, m, p] = await fetchAll(); setTasks(t); setMine(m); setPeople(p); }, [fetchAll]);
  useEffect(() => { let active = true; fetchAll().then(([t, m, p]) => { if (active) { setTasks(t); setMine(m); setPeople(p); } }).catch(e => { if (active) { setError((e as Error).message); setTasks([]); } }); return () => { active = false; }; }, [fetchAll]);
  async function savePeers(participant: string) {
    setError("");
    try { await api(`/participants/${participant}/peers`, "POST", { employee_ids: picked }); setNominating(null); onNotice("Peers nominated. They have been asked for feedback."); await reload(); }
    catch (e) { setError((e as Error).message); }
  }
  if (tasks === null) return <Empty icon="clock">Loading your reviews…</Empty>;
  const pending = tasks.filter(t => t.status === "pending");
  return <>
    <Notice error={error} />
    <div className={styles.pair}>
    <section aria-label="Feedback to give" className="card"><div className="ch"><h3>Feedback to give</h3></div>
      {!pending.length ? <Empty icon="check">You have no feedback to give right now.</Empty> :
        <div className="list">{pending.map(t => <article key={t.id} className="li">
          {t.relation === "self" ? <span className="sq"><HvIcon name="star" /></span> : <PhotoAvatar name={t.subject?.name ?? "?"} />}
          <div className="t"><b>{t.relation === "self" ? "Your self-review" : t.subject?.name}</b><small>{RELATION[t.relation]} · {t.cycle.name} · due {day(t.cycle.feedback_due)}</small></div>
          <button type="button" className={Object.keys(t.answers ?? {}).length ? "btn sm" : "btn sm primary"} onClick={() => setOpen(t)}>{Object.keys(t.answers ?? {}).length ? "Continue" : "Start"}</button></article>)}</div>}
    </section>
    {mine.map(m => <section key={m.id} aria-label={`My review ${m.cycle.name}`} className="card">
      <div className="ch"><h3>My review · {m.cycle.name}</h3><div className="r"><Pill status={m.status} label={m.status === "finalized" ? "Rated" : "In progress"} /></div>
        <p>{day(m.cycle.period_start)} – {day(m.cycle.period_end)}</p></div>
      {m.results ? <ResultsView results={m.results} /> : <div className={styles.stack}>
        <div><p className={styles.peersTitle}>Peers giving feedback <span className={styles.muted}>({m.cycle.min_peers === m.cycle.max_peers ? m.cycle.max_peers : `${m.cycle.min_peers}–${m.cycle.max_peers}`} recommended)</span></p>
          {m.peers.length ? <ul className={styles.tags}>{m.peers.map((p, i) => <li key={i} className="tag">{p.employee?.name}{p.status === "declined" ? " · declined" : ""}</li>)}</ul> : <p className={styles.warn}>No peers nominated yet.</p>}
          {m.cycle.status === "active" && (nominating === m.id ? <div className={styles.nominate}>
            <div className={styles.pickList}>{people.map(p => <label key={p.id} className={styles.pick}><input type="checkbox" className="chk" checked={picked.includes(p.id)} onChange={e => setPicked(c => e.target.checked ? [...c, p.id] : c.filter(x => x !== p.id))} />{p.name} <span className={styles.muted}>{p.employeeCode}</span></label>)}</div>
            <div className={styles.row}><button type="button" className="btn sm primary" disabled={picked.length > m.cycle.max_peers} onClick={() => void savePeers(m.id)}>Save {picked.length} peer{picked.length === 1 ? "" : "s"}</button><button type="button" className="btn sm" onClick={() => setNominating(null)}>Cancel</button></div>
            {picked.length > m.cycle.max_peers && <p className={styles.err}>Choose at most {m.cycle.max_peers}.</p>}</div>
            : <button type="button" className={`btn sm ${styles.choose}`} onClick={() => { setNominating(m.id); setPicked(m.peers.map(p => p.employee?.id).filter((id): id is string => !!id)); }}><HvIcon name="users" />Choose peers</button>)}</div>
        <Empty icon="lock">Your results appear here when HR releases them.</Empty></div>}
    </section>)}
    </div>
    {open && <FeedbackForm task={open} onClose={() => setOpen(null)} onDone={async message => { setOpen(null); onNotice(message); await reload(); }} />}
  </>;
}

function TeamReviews({ cycles, onNotice }: { cycles: Cycle[]; onNotice: (message: string) => void }) {
  const usable = cycles.filter(c => c.status !== "draft");
  const [cycleId, setCycleId] = useState(usable[0]?.id ?? ""), [rows, setRows] = useState<Participant[] | null>(null), [results, setResults] = useState<(Results & { id: string }) | null>(null);
  const [rating, setRating] = useState(""), [summary, setSummary] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => cycleId ? api<Participant[]>(`/cycles/${cycleId}/participants`) : Promise.resolve([]), [cycleId]);
  useEffect(() => { let active = true; load().then(v => { if (active) setRows(v); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } }); return () => { active = false; }; }, [load]);
  async function openResults(id: string) {
    setError("");
    try { const r = await api<Results>(`/participants/${id}/results`); setResults({ ...r, id }); setRating(r.final_rating != null ? String(r.final_rating) : ""); setSummary(r.summary ?? ""); } catch (e) { setError((e as Error).message); }
  }
  async function finalize() {
    if (!results) return;
    setBusy(true); setError("");
    try { await api(`/participants/${results.id}/finalize`, "POST", { final_rating: Number(rating), summary }); setResults(null); onNotice("Final rating saved."); setRows(await load()); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (!usable.length) return <section className="card"><Empty icon="cal">No review cycle has started yet.</Empty></section>;
  return <>
    <Notice error={error} />
    <section aria-label="My team" className="card flush">
    <div className="toolbar"><label className={styles.inlineLabel}>Cycle<select className="input" value={cycleId} onChange={e => { setCycleId(e.target.value); setRows(null); }}>{usable.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label></div>
    {rows === null ? <div className={styles.pad}><Empty icon="clock">Loading…</Empty></div> : !rows.length ? <div className={styles.pad}><Empty icon="users">Nobody in this cycle reports to you.</Empty></div> :
      <div className="tw"><table>
        <thead><tr><th>Employee</th><th>Self-review</th><th>Peers</th><th>Feedback in</th><th>Status</th><th /></tr></thead>
        <tbody>{rows.map(r => <tr key={r.id}><td><div className="who"><PhotoAvatar name={r.employee?.name ?? "?"} size="xs" /><b>{r.employee?.name}</b></div></td>
          <td>{r.self_done ? <span className="chip green">Done</span> : <span className="chip amber">Pending</span>}</td><td>{r.peers}</td>
          <td><div className={styles.feedIn}><span className={styles.miniTrack}><Track percent={r.requests ? (r.submitted / r.requests) * 100 : 0} /></span><span className={styles.num}>{r.submitted}/{r.requests}</span></div></td>
          <td><Pill status={r.status} label={r.status === "finalized" ? `Rated ${Number(r.final_rating).toFixed(1)}` : "In progress"} /></td>
          <td className={styles.right}><button type="button" className="btn sm" onClick={() => void openResults(r.id)}>{r.status === "finalized" ? "View" : "Review"}</button></td></tr>)}</tbody></table></div>}
    </section>
    {results && <HvDialog kind="drawer" page="reviews" wide icon="star" label="Review results" onClose={() => setResults(null)}
      avatar={<PhotoAvatar name={results.employee?.name ?? "?"} size="" />}
      title={results.employee?.name} sub={<>{results.cycle.name}{results.pending ? ` · ${results.pending} feedback still pending` : ""}</>}
      footer={<button type="button" className="btn primary" disabled={busy || !(Number(rating) >= 1 && Number(rating) <= 5) || summary.trim().length < 10} onClick={() => void finalize()}><HvIcon name="check" />Save final rating</button>}>
      <div className={styles.stack}>
        <ResultsView results={{ ...results, final_rating: null }} />
        <section className={styles.rate}><p className="sect">Your final rating</p>
          <div className={styles.rateGrid}><div className="f"><label htmlFor="rv-rating">Rating (1–5)</label><input id="rv-rating" type="number" min={1} max={5} step={0.1} className="input" value={rating} onChange={e => setRating(e.target.value)} /></div>
            <div className="f"><label htmlFor="rv-summary">Summary for the employee</label><textarea id="rv-summary" rows={4} maxLength={5000} value={summary} onChange={e => setSummary(e.target.value)} placeholder="Strengths, what to focus on next, and support you will give" /></div></div>
        </section>
      </div>
    </HvDialog>}
  </>;
}

function CycleAdmin({ cycles, reload, onNotice }: { cycles: Cycle[]; reload: () => Promise<void>; onNotice: (message: string) => void }) {
  const today = new Date().toISOString().slice(0, 10);
  const plus = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
  const [form, setForm] = useState<{ name: string; period_start: string; period_end: string; feedback_due: string; manager_due: string; max_peers: number; include_direct_reports: boolean } | null>(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function act(work: () => Promise<unknown>, message: string) {
    setBusy(true); setError("");
    try { await work(); onNotice(message); await reload(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <>
    <Notice error={error} />
    <section aria-label="Review cycles" className="card">
    <div className="ch"><h3>Review cycles</h3><p>Uses six standard competencies: quality, ownership, collaboration, communication, problem solving and growth.</p>
      <div className="r"><button type="button" className="btn sm primary" onClick={() => setForm({ name: "", period_start: plus(-180), period_end: today, feedback_due: plus(10), manager_due: plus(20), max_peers: 5, include_direct_reports: true })}><HvIcon name="plus" />New cycle</button></div></div>
    {form && <HvDialog kind="drawer" page="reviews" icon="chart" title="New review cycle" label="New review cycle" onClose={() => setForm(null)}
      footer={<><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>
        <button type="button" className="btn primary" disabled={busy || form.name.trim().length < 3} onClick={() => void act(async () => { await api("/cycles", "POST", { ...form, min_peers: Math.min(3, form.max_peers) }); setForm(null); }, "Cycle saved as a draft. Launch it when ready.")}>Save draft</button></>}>
      <div className="form">
        <div className="f full"><label htmlFor="cy-name">Name</label><input id="cy-name" className="input" maxLength={160} value={form.name} placeholder="H2 2026 performance review" onChange={e => setForm({ ...form, name: e.target.value })} /></div>
        <div className="f"><label htmlFor="cy-from">Period from</label><input id="cy-from" type="date" className="input" value={form.period_start} onChange={e => setForm({ ...form, period_start: e.target.value })} /></div>
        <div className="f"><label htmlFor="cy-to">Period to</label><input id="cy-to" type="date" className="input" value={form.period_end} onChange={e => setForm({ ...form, period_end: e.target.value })} /></div>
        <div className="f"><label htmlFor="cy-fb">Feedback due</label><input id="cy-fb" type="date" className="input" value={form.feedback_due} onChange={e => setForm({ ...form, feedback_due: e.target.value })} /></div>
        <div className="f"><label htmlFor="cy-mgr">Manager ratings due</label><input id="cy-mgr" type="date" className="input" value={form.manager_due} onChange={e => setForm({ ...form, manager_due: e.target.value })} /></div>
        <div className="f"><label htmlFor="cy-peers">Peers per person (max)</label><input id="cy-peers" type="number" min={0} max={15} className="input" value={form.max_peers} onChange={e => setForm({ ...form, max_peers: Number(e.target.value) })} /></div>
        <label className={`f ${styles.check}`}><input type="checkbox" className="chk" checked={form.include_direct_reports} onChange={e => setForm({ ...form, include_direct_reports: e.target.checked })} /><span>Include upward feedback from direct reports</span></label>
        <div className="info full"><HvIcon name="help" />Uses six standard competencies: quality, ownership, collaboration, communication, problem solving and growth.</div>
      </div>
    </HvDialog>}
    {!cycles.length ? <Empty icon="cal">No review cycles yet.</Empty> :
      <div>{cycles.map(c => { const p = c.progress; const pct = p.requests ? Math.round((p.submitted / p.requests) * 100) : 0;
        return <article key={c.id} className="cyc">
          <div className={styles.cycHead}><b>{c.name}</b><Pill status={c.status} label={c.released_at ? "released" : c.status} />
            <div className={styles.cycleActions}>
              {c.status === "draft" && <button type="button" className="btn sm primary" disabled={busy} onClick={() => { if (window.confirm(`Launch ${c.name} for all active employees?`)) void act(() => api(`/cycles/${c.id}/launch`, "POST", {}), "Cycle launched. Employees have been notified."); }}>Launch for everyone</button>}
              {c.status === "active" && <button type="button" className="btn sm no" disabled={busy} onClick={() => { if (window.confirm("Close the cycle? Pending feedback will expire.")) void act(() => api(`/cycles/${c.id}/close`, "POST"), "Cycle closed."); }}>Close cycle</button>}
              {c.status === "closed" && !c.released_at && <button type="button" className="btn sm primary" disabled={busy} onClick={() => { if (window.confirm(p.finalized < p.participants ? `Only ${p.finalized} of ${p.participants} employees have a final rating. The other ${p.participants - p.finalized} will not receive results, and results can be released only once. Release anyway?` : "Release results to employees?")) void act(() => api(`/cycles/${c.id}/release`, "POST"), "Results released to employees."); }}>Release results</button>}
            </div></div>
          <div className="m">{day(c.period_start)} – {day(c.period_end)} · feedback due {day(c.feedback_due)} · ratings due {day(c.manager_due)}</div>
          {c.status !== "draft" && <><div className={styles.progress}><span>{p.submitted}/{p.requests} feedback · {p.finalized}/{p.participants} rated</span><span>{pct}%</span></div><Track percent={pct} /></>}
        </article>; })}</div>}
    </section>
  </>;
}

/** Performance reviews: my feedback tasks and review, my team's reviews (managers), and cycles (HR). */
export function Reviews() {
  const [me, setMe] = useState<RoleCarrier | null>(null), [cycles, setCycles] = useState<Cycle[] | null>(null), [tab, setTab] = useState<"mine" | "team" | "cycles">("mine");
  const [notice, setNotice] = useState(""), [error, setError] = useState("");
  const loadCycles = useCallback(async () => setCycles(await api<Cycle[]>("/cycles")), []);
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null), api<Cycle[]>("/cycles")])
      .then(([user, list]) => { if (active) { setMe(user); setCycles(list); } }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const tabs = useMemo(() => [["mine", "My reviews"] as const, ...(hasRole(me, "manager", "hr", "admin") ? [["team", "My team"] as const] : []), ...(hasRole(me, "hr", "admin") ? [["cycles", "Cycles"] as const] : [])], [me]);
  return <div className="hv" data-page="reviews">
    <div className="ph"><div><h1>Performance Reviews</h1>
      <p>360° reviews: a self-review, feedback from peers and direct reports, and a final rating from the manager. Peer feedback is anonymous.</p></div></div>
    <Notice error={error} notice={notice} />
    {tabs.length > 1 && <HvTabs label="Review areas" items={tabs} value={tab} onChange={key => { setTab(key); setNotice(""); }} />}
    {cycles === null ? !error && <Empty icon="clock">Loading…</Empty> : <>
      {tab === "mine" && <MyWork onNotice={setNotice} />}
      {tab === "team" && <TeamReviews cycles={cycles} onNotice={setNotice} />}
      {tab === "cycles" && <CycleAdmin cycles={cycles} reload={loadCycles} onNotice={setNotice} />}
    </>}
  </div>;
}

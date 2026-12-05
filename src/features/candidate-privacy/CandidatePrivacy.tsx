"use client";

import { useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

type Settings = { retention_days: number; statuses: string[]; automatic: boolean; version: number | null; updated_at: string | null };
type Eligible = { id: number; job_alias: number | null; status: string; updated_at: string };
type Erasure = { id: string; candidate_id: number; job_alias: number | null; kind: string; reason: string; erased_at: string; resume_deleted: boolean };
type Overview = { settings: Settings; eligible: Eligible[]; register: Erasure[] };

const STATUSES = ["Rejected", "Withdrawn", "Unassessed"];
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/v1/rms/data-retention${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => d.msg ?? "").join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "This could not be saved.");
  }
  return value as T;
}

/** Retention settings, candidates due for removal, a manual run and the erasure register. */
export function CandidatePrivacy() {
  const [data, setData] = useState<Overview | null>(null), [form, setForm] = useState<Settings | null>(null), [admin, setAdmin] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const adopt = (value: Overview) => { setData(value); setForm(value.settings); };
  useEffect(() => {
    let active = true;
    Promise.all([api<Overview>(""), fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null)])
      .then(([value, me]) => { if (active) { adopt(value); setAdmin(Boolean(me?.roles?.includes("admin"))); } }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const dirty = !!data && !!form && JSON.stringify({ ...data.settings }) !== JSON.stringify({ ...form });
  async function act(work: () => Promise<string>) {
    setBusy(true); setError(""); setNotice("");
    try { const message = await work(); adopt(await api<Overview>("")); setNotice(message); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const save = () => act(async () => { await api("/settings", "PUT", { retention_days: form!.retention_days, statuses: form!.statuses, automatic: form!.automatic, expected_version: data!.settings.version }); return "Retention settings saved."; });
  const run = () => { if (window.confirm(`Remove personal data of ${data!.eligible.length} candidate(s) now? This cannot be undone.`)) void act(async () => `Removed personal data of ${(await api<{ erased: number }>("/run", "POST")).erased} candidate(s).`); };
  // Markup and classes follow the approved prototype (new screens/data-privacy.html); the component carries its own .hv root
  // so the screen is styled wherever the route renders it.
  return <div className="hv" data-page="data-privacy">
    <div className="ph"><div><h1 data-ui="title">Candidate data privacy</h1>
      <p>Under India&apos;s data protection law (DPDP Act) personal data of unsuccessful candidates should not be kept longer than needed. Removed candidates stay in reports as &ldquo;Removed candidate&rdquo;. Hired candidates and talent-pool members are never removed automatically.</p></div></div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {!form || !data ? !error && <div className="empty"><HvIcon name="clock" />Loading retention settings…</div> : <div className="grid g12">
      <section aria-label="Retention settings" className="card s6">
        <div className="ch"><span className="sq"><HvIcon name="shield" /></span><div><h3>Retention rule</h3><p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{admin ? "Only administrators can change this." : "Set by your administrator."}</p></div></div>
        <fieldset disabled={!admin || busy} style={{ border: 0, padding: 0, margin: 0 }}>
          <label className="keep">Keep personal data for <input className="input" type="number" min={30} max={3650} value={form.retention_days} onChange={e => setForm({ ...form, retention_days: Number(e.target.value) })} style={{ width: 90 }} /> days after the last update</label>
          <p style={{ fontSize: 12.5, margin: "14px 0 8px" }}>For candidates who are</p>
          <div className="chips">{STATUSES.map(status => { const on = form.statuses.includes(status); return <button key={status} type="button" aria-pressed={on} className={on ? "on" : ""}
            onClick={() => setForm({ ...form, statuses: on ? form.statuses.filter(s => s !== status) : [...form.statuses, status] })}>{status}</button>; })}</div>
          <label className="sw" style={{ marginTop: 10, cursor: "pointer" }}><div><b>Remove automatically every day</b><small>When off, use &ldquo;Remove now&rdquo; below.</small></div>
            <input type="checkbox" className="chk" checked={form.automatic} onChange={e => setForm({ ...form, automatic: e.target.checked })} /></label>
          {admin && <button type="button" disabled={!dirty || busy || !form.statuses.length} onClick={() => void save()} className="btn primary"><HvIcon name="check" />Save rule</button>}
        </fieldset>
      </section>
      <section aria-label="Due for removal" className="card s6">
        <div className="ch"><span className="sq"><HvIcon name="users" /></span><div><h3>Due for removal</h3><p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>Candidates the current rule would remove.</p></div><div className="r"><span className="chip amber">{data.eligible.length}</span></div></div>
        {!data.eligible.length ? <div className="empty"><HvIcon name="check" />Nobody is due for removal.</div> :
          <div className="list" style={{ maxHeight: 224, overflowY: "auto" }}>{data.eligible.map(row => <div key={row.id} className="li"><span className="sq"><HvIcon name="users" /></span><div className="t"><b>Candidate #{row.id}{row.job_alias ? ` · job #${row.job_alias}` : ""} · {row.status}</b><small>last updated {day(row.updated_at)}</small></div></div>)}</div>}
        {admin && data.eligible.length > 0 && <button type="button" disabled={busy || dirty} onClick={run} className="btn no" style={{ marginTop: 12 }}><HvIcon name="trash" />Remove now</button>}
        {dirty && <p style={{ fontSize: 11.5, color: "var(--amber)", marginTop: 6 }}>Save the rule first to see who it would remove.</p>}
      </section>
    </div>}
    {data && <section aria-label="Erasure register" className="card flush">
      <div className="ch"><h3>Erasure register</h3><p>A record of every removal, kept for compliance. It holds no personal data.</p></div>
      {!data.register.length ? <div className="empty" style={{ margin: "14px 20px 20px" }}><HvIcon name="inbox" />No removals yet.</div> :
        <div className="tw" style={{ marginTop: 14 }}><table><thead><tr><th>When</th><th>Candidate</th><th>Why</th><th>Resume file</th></tr></thead>
          <tbody>{data.register.map(row => <tr key={row.id}><td>{day(row.erased_at)}</td><td>#{row.candidate_id}{row.job_alias ? ` · job #${row.job_alias}` : ""}</td>
            <td style={{ whiteSpace: "normal" }}><span className={`chip ${row.kind === "request" ? "" : "blue"}`} style={{ marginRight: 8 }}>{row.kind === "request" ? "On request" : "Retention"}</span>{row.reason}</td>
            <td>{row.resume_deleted ? <span className="chip green">Deleted</span> : <span className="chip amber">Delete failed, retry</span>}</td></tr>)}</tbody></table></div>}
    </section>}
  </div>;
}

/** Candidate page action: remove this candidate's personal data when they ask. */
export function EraseCandidate({ candidateId, onErased }: { candidateId: number; onErased: () => void }) {
  const [open, setOpen] = useState(false), [reason, setReason] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function erase() {
    setBusy(true); setError("");
    try { await api(`/candidates/${candidateId}/erase`, "POST", { reason }); setOpen(false); onErased(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="btn sm no" style={{ alignSelf: "flex-start" }}><HvIcon name="trash" />Erase personal data</button>;
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <div className="info red"><HvIcon name="alert" />Removes name, contact details, resume, screening and interview notes for good. Use this when the candidate asks.</div>
    {error && <p role="alert" style={{ fontSize: 12, color: "var(--red)" }}>{error}</p>}
    <input aria-label="Reason" className="input" style={{ width: "100%" }} placeholder="Reason, e.g. candidate asked by email on 23 Oct" maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} />
    <div style={{ display: "flex", gap: 8 }}><button type="button" disabled={busy || reason.trim().length < 5} onClick={() => void erase()} className="btn sm no">{busy ? "Erasing…" : "Erase now"}</button>
      <button type="button" onClick={() => setOpen(false)} className="btn sm">Cancel</button></div>
  </div>;
}

"use client";

// Statutory rules tab. Markup follows the approved prototype (new screens/payroll.html, "Statutory rules");
// rule versions, approvals, prompts and API calls are unchanged.
import { useCallback, useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty } from "@/features/hr-operations/hv-kit";
import ui from "./payroll-ui.module.css";

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };
type Params = Record<string, Json>;
type RuleType = { type: string; label: string; state_specific: boolean; fields: { properties?: Record<string, { default?: Json; type?: string; anyOf?: unknown[] }> } };
type Rule = { id: string; rule_key: string; rule_type: string; type_label: string; name: string; state: string | null; params: Params; effective_from: string;
  effective_to: string | null; rule_version: number; status: string; source_reference: string; change_reason: string; self_approved: boolean; version: number };

const F = { className: "input" } as const;
const L = `f ${ui.lf}`;
const badge: Record<string, string> = { draft: "amber", active: "green", inactive: "grey", rejected: "red" };
const statusLabel: Record<string, string> = { draft: "Waiting for approval", active: "Approved", inactive: "Inactive", rejected: "Rejected" };
const label = (key: string) => key.replaceAll("_", " ").replace(/^./, c => c.toUpperCase());

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/payroll/${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The rule could not be saved. Check the values and try again.");
  return value as T;
}

// Settings that are lists of rows, with their columns for when the list is still empty.
const TABLES: Record<string, string[]> = { slabs: ["min", "max", "amount", "gender", "month_amounts"], surcharge: ["upto", "rate"] };

/** Edits any rule's settings: plain values as inputs, month lists as comma lists, slab lists as tables. */
function ParamsEditor({ value, onChange }: { value: Params; onChange: (next: Params) => void }) {
  const set = (key: string, next: Json) => onChange({ ...value, [key]: next });
  return <div className="form three">{Object.entries(value).map(([key, item]) => {
    if (Array.isArray(item) && !(key in TABLES) && (item.length === 0 || typeof item[0] !== "object")) {
      return <label key={key} className={L}><span>{label(key)} <span className="hint">(comma separated)</span></span>
        <input {...F} value={item.join(", ")} onChange={e => set(key, e.target.value.split(",").map(v => v.trim()).filter(Boolean).map(Number).filter(n => !Number.isNaN(n)))} /></label>;
    }
    if (Array.isArray(item)) {
      const rows = item as Params[];
      const columns = rows.length ? [...new Set(rows.flatMap(row => Object.keys(row)))] : TABLES[key];
      return <div key={key} className={`${L} full`}><span>{label(key)}</span>
        <div className={`tw ${ui.paramTable}`}><table><thead><tr>{columns.map(c => <th key={c}>{label(c)}</th>)}<th /></tr></thead>
          <tbody>{rows.map((row, index) => <tr key={index}>{columns.map(c => <td key={c}>
            <input className={`input ${ui.cellInput}`} value={row[c] == null ? "" : typeof row[c] === "object" ? JSON.stringify(row[c]) : String(row[c])}
              placeholder={c === "max" || c === "upto" ? "No limit" : ""}
              onChange={e => { const raw = e.target.value; let next: Json = raw === "" ? null : raw; if (raw.startsWith("{")) { try { next = JSON.parse(raw); } catch { next = raw; } }
                set(key, rows.map((r, i) => i === index ? { ...r, [c]: next } : r)); }} /></td>)}
            <td><button type="button" className="btn sm no" onClick={() => set(key, rows.filter((_, i) => i !== index))}>Remove</button></td></tr>)}</tbody></table></div>
        <div><button type="button" className="btn sm" onClick={() => set(key, [...rows, Object.fromEntries(columns.map(c => [c, null]))])}><HvIcon name="plus" /> Add row</button></div></div>;
    }
    if (typeof item === "boolean") {
      return <label key={key} className={`${L} ${ui.check}`}><input type="checkbox" className="chk" checked={item} onChange={e => set(key, e.target.checked)} />{label(key)}</label>;
    }
    return <label key={key} className={L}>{label(key)}<input {...F} value={item == null ? "" : String(item)} onChange={e => set(key, e.target.value === "" ? null : e.target.value)} /></label>;
  })}</div>;
}

// Empty cells in table rows mean "not set" (for example no upper limit), so leave them out.
const clean = (params: Params): Params => Object.fromEntries(Object.entries(params).map(([key, item]) => [key, Array.isArray(item)
  ? item.map(row => row && typeof row === "object" && !Array.isArray(row) ? Object.fromEntries(Object.entries(row).filter(([, v]) => v !== null && v !== "")) : row)
  : item]));

function blankParams(type: RuleType | undefined): Params {
  if (type?.type === "TDS") return { ...blankParams({ ...type, type: "" }), slabs: [{ upto: null, rate: "0" }] };
  return Object.fromEntries(Object.entries(type?.fields.properties ?? {}).map(([key, spec]) =>
    [key, spec.default ?? (spec.type === "array" ? [] : spec.type === "boolean" ? false : null)]));
}

type Draft = { mode: "new" | "revise" | "edit"; rule?: Rule; type: string; name: string; state: string; params: Params; effective_from: string; source_reference: string; change_reason: string };

export function StatutoryRules({ canManage }: { canManage: boolean }) {
  const [rules, setRules] = useState<Rule[] | null>(null), [types, setTypes] = useState<RuleType[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null), [open, setOpen] = useState<string | null>(null), [filter, setFilter] = useState("");
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Rule[]>("rules"), []);
  useEffect(() => {
    let active = true;
    Promise.all([load(), api<RuleType[]>("rules/types")]).then(([r, t]) => { if (active) { setRules(r); setTypes(t); } })
      .catch(e => { if (active) { setError((e as Error).message); setRules([]); } });
    return () => { active = false; };
  }, [load]);
  async function act(work: () => Promise<unknown>, done: string) {
    setBusy(true); setError(""); setNotice("");
    try { await work(); setNotice(done); setDraft(null); setRules(await load()); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function decide(rule: Rule, action: "approve" | "reject" | "deactivate") {
    let reason = "";
    if (action !== "approve") { reason = window.prompt(action === "reject" ? "Why is this rule rejected?" : "Why is this rule being deactivated?") ?? ""; if (reason.trim().length < 3) return; }
    await act(() => api(`rules/${rule.id}/${action}`, "POST", { reason }), action === "approve" ? "Rule approved. Payroll will use it from its effective date." : action === "reject" ? "Rule rejected." : "Rule deactivated.");
  }
  function save() {
    if (!draft) return;
    const common = { params: clean(draft.params), effective_from: draft.effective_from, source_reference: draft.source_reference, change_reason: draft.change_reason };
    if (draft.mode === "new") void act(() => api("rules", "POST", { ...common, rule_type: draft.type, name: draft.name, state: draft.state || null }), "Rule saved as a draft. Another Payroll Manager or an admin must approve it.");
    else if (draft.mode === "revise") void act(() => api(`rules/${draft.rule!.id}/revise`, "POST", common), "New version saved as a draft for approval.");
    else void act(() => api(`rules/${draft.rule!.id}`, "PATCH", common), "Draft updated.");
  }
  if (rules === null) return <Empty icon="clock">Loading statutory rules…</Empty>;
  const shown = rules.filter(rule => !filter || rule.rule_type === filter);
  const typeOf = (code: string) => types.find(t => t.type === code);
  return <section className="col" aria-label="Statutory rules">
    <div className="info amber"><HvIcon name="alert" />
      <span>Rates, ceilings and slabs live here instead of in code. Every change is a new version with an effective date, a source and a reason, and needs a second person to approve it. Earlier months keep the version that was in force. Have your payroll or compliance professional review these values before the first live payroll.</span></div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {draft && <div className={`card ${ui.panel}`}>
      <div className="ch"><h3>{draft.mode === "new" ? "New rule" : draft.mode === "revise" ? `New version of ${draft.rule!.name}` : `Edit draft: ${draft.rule!.name}`}</h3></div>
      <div className={ui.stack}>
        {draft.mode === "new" && <div className="form three">
          <label className={L}>Type<select {...F} value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value, params: blankParams(typeOf(e.target.value)) })}>{types.map(t => <option key={t.type} value={t.type}>{t.label}</option>)}</select></label>
          <label className={L}>Name<input {...F} maxLength={160} value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} /></label>
          <label className={L}>State {typeOf(draft.type)?.state_specific ? "(required)" : "(optional)"}<input {...F} maxLength={60} value={draft.state} onChange={e => setDraft({ ...draft, state: e.target.value })} placeholder="e.g. Telangana" /></label></div>}
        <p className="sect">Settings</p>
        <ParamsEditor value={draft.params} onChange={params => setDraft({ ...draft, params })} />
        <p className="sect">Version details</p>
        <div className="form three">
          <label className={L}>Effective from<input {...F} type="date" value={draft.effective_from} onChange={e => setDraft({ ...draft, effective_from: e.target.value })} /></label>
          <label className={L}>Source / reference<input {...F} maxLength={500} value={draft.source_reference} onChange={e => setDraft({ ...draft, source_reference: e.target.value })} placeholder="Act, notification or circular" /></label>
          <label className={L}>Change reason<input {...F} maxLength={1000} value={draft.change_reason} onChange={e => setDraft({ ...draft, change_reason: e.target.value })} /></label></div>
        <div className={ui.acts}><button type="button" className="btn" onClick={() => setDraft(null)}>Cancel</button>
          <button type="button" className="btn primary" disabled={busy || !draft.effective_from || draft.source_reference.trim().length < 3 || draft.change_reason.trim().length < 3 || (draft.mode === "new" && draft.name.trim().length < 2)} onClick={save}>Save draft</button></div>
      </div>
    </div>}
    <div className="card flush">
      <div className="toolbar">
        <select {...F} aria-label="Rule type" value={filter} onChange={e => setFilter(e.target.value)}><option value="">All types</option>{types.map(t => <option key={t.type} value={t.type}>{t.label}</option>)}</select>
        <span className={ui.toolbarText}><b>{shown.length}</b> rule{shown.length === 1 ? "" : "s"}</span>
        {canManage && <div className={ui.end}><button type="button" disabled={busy} className="btn" onClick={() => void act(async () => { const r = await api<{ created: number }>("rules/load-defaults", "POST"); if (!r.created) throw new Error("All standard rules already exist."); }, "Standard Indian rules added as drafts. Review the values, then approve them.")}>Load standard Indian rules</button>
          <button type="button" disabled={busy} className="btn primary" onClick={() => { const t = types[0]; setDraft({ mode: "new", type: t.type, name: "", state: "", params: blankParams(t), effective_from: "", source_reference: "", change_reason: "" }); }}><HvIcon name="plus" /> New rule</button></div>}
      </div>
      <div className="tw"><table className={ui.top}>
        <thead><tr><th>Rule</th><th>State</th><th>Version</th><th>In force</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>{!shown.length ? <tr><td colSpan={6}><Empty icon="shield">No rules yet.{canManage ? " Start with “Load standard Indian rules”." : ""}</Empty></td></tr> : shown.map(rule => <tr key={rule.id}>
          <td><button type="button" className={`more ${ui.link}`} onClick={() => setOpen(open === rule.id ? null : rule.id)}>{rule.name}</button><p className={ui.muted}>{rule.type_label}</p>
            {open === rule.id && <div className={ui.details}><pre className={ui.code}>{JSON.stringify(rule.params, null, 2)}</pre><p>Source: {rule.source_reference}</p><p>Reason: {rule.change_reason}</p>{rule.self_approved && <p>Approved by its author (administrator).</p>}</div>}</td>
          <td>{rule.state ?? "All"}</td><td><span className="tag">v{rule.rule_version}</span></td>
          <td className={ui.nowrap}>{rule.effective_from} → {rule.effective_to ?? "onwards"}</td>
          <td><span className={`chip dot ${badge[rule.status] ?? ""}`}>{statusLabel[rule.status] ?? rule.status}</span></td>
          <td>{canManage && <div className={`${ui.acts} ${ui.actsStart}`}>
            {rule.status === "draft" && <><button type="button" disabled={busy} className="btn sm ok" onClick={() => void decide(rule, "approve")}>Approve</button>
              <button type="button" disabled={busy} className="btn sm no" onClick={() => void decide(rule, "reject")}>Reject</button>
              <button type="button" className="btn sm" onClick={() => setDraft({ mode: "edit", rule, type: rule.rule_type, name: rule.name, state: rule.state ?? "", params: rule.params, effective_from: rule.effective_from, source_reference: rule.source_reference, change_reason: rule.change_reason })}>Edit</button></>}
            {rule.status === "active" && <><button type="button" className="btn sm" onClick={() => setDraft({ mode: "revise", rule, type: rule.rule_type, name: rule.name, state: rule.state ?? "", params: rule.params, effective_from: "", source_reference: "", change_reason: "" })}>New version</button>
              <button type="button" disabled={busy} className="btn sm no" onClick={() => void decide(rule, "deactivate")}>Deactivate</button></>}
          </div>}</td></tr>)}</tbody></table></div>
    </div>
  </section>;
}

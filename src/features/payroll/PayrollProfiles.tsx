"use client";

// Employee payroll setup tab. Markup follows the approved prototype (new screens/payroll.html,
// "Employee payroll setup"); fields, masking, validation and API calls are unchanged.
import { useCallback, useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, PhotoAvatar } from "@/features/hr-operations/hv-kit";
import ui from "./payroll-ui.module.css";

type Profile = Record<string, string | boolean | number | null> & { version: number };
type Row = { employee_id: string; code: string; name: string; status: string; hire_date: string | null; profile: Profile | null; warnings: string[] };

const F = { className: "input" } as const;
const L = `f ${ui.lf}`;
/** Columns per section, chosen so every row of the editor is filled. */
const COLUMNS: Record<string, string> = { Employment: "three", Salary: "three", Statutory: ui.five, "Identity and bank": ui.four };

type Input = { key: string; label: string; type?: "text" | "date" | "number" | "select" | "check" | "secret"; options?: [string, string][]; hint?: string; upper?: boolean };
const SECTIONS: { title: string; fields: Input[] }[] = [
  { title: "Employment", fields: [
    { key: "employment_type", label: "Employment type", type: "select", options: [["permanent", "Permanent"], ["fixed_term", "Fixed term"], ["contract", "Contractual employee"], ["module_contract", "Module-based contract"], ["consultant", "Consultant"]] },
    { key: "state", label: "State (work location)", hint: "e.g. Telangana" }, { key: "work_location", label: "Work location" },
    { key: "project", label: "Project" }, { key: "client", label: "Client" }, { key: "payroll_group", label: "Pay group", hint: "Set from the Pay groups tab" },
    { key: "confirmation_date", label: "Date of confirmation", type: "date" }, { key: "gender", label: "Gender", type: "select", options: [["", "Not set"], ["female", "Female"], ["male", "Male"], ["other", "Other"]] },
    { key: "date_of_birth", label: "Date of birth", type: "date" }] },
  { title: "Salary", fields: [
    { key: "structure_code", label: "Salary structure code", upper: true },
    { key: "pay_basis", label: "Calculation method", type: "select", options: [["ctc", "Annual CTC"], ["fixed", "Annual fixed"], ["gross", "Monthly gross"], ["basic", "Monthly basic"]] },
    { key: "pay_amount", label: "Amount (₹)", type: "number" }] },
  { title: "Statutory", fields: [
    { key: "pf_applicable", label: "PF applicable", type: "check" }, { key: "pf_wage_mode", label: "PF wage", type: "select", options: [["ceiling", "Capped at the wage ceiling"], ["full", "Full wage (higher contribution)"]] },
    { key: "eps_applicable", label: "EPS applicable", type: "check" }, { key: "international_worker", label: "International worker", type: "check" },
    { key: "esi_applicable", label: "ESI applicable", type: "check" }, { key: "pt_applicable", label: "Professional tax applicable", type: "check" },
    { key: "pt_state", label: "PT state (if different)" }, { key: "lwf_applicable", label: "Labour welfare fund applicable", type: "check" },
    { key: "gratuity_applicable", label: "Gratuity applicable", type: "check" }, { key: "tds_applicable", label: "TDS applicable", type: "check" }] },
  { title: "Identity and bank", fields: [
    { key: "pan", label: "PAN", type: "secret", upper: true, hint: "ABCDE1234F" }, { key: "aadhaar_status", label: "Aadhaar", type: "select", options: [["", "Not set"], ["linked", "Linked"], ["not_linked", "Not linked"], ["not_provided", "Not provided"]] },
    { key: "uan", label: "UAN (12 digits)" }, { key: "esic_number", label: "ESIC IP number" },
    { key: "bank_name", label: "Bank name" }, { key: "account_holder", label: "Account holder name" },
    { key: "bank_account", label: "Account number", type: "secret" }, { key: "ifsc", label: "IFSC", upper: true, hint: "HDFC0001234" }] },
];
const DEFAULTS: Record<string, string | boolean> = { employment_type: "permanent", pay_basis: "gross", pf_wage_mode: "ceiling", pf_applicable: true, eps_applicable: true,
  esi_applicable: true, pt_applicable: true, lwf_applicable: true, gratuity_applicable: true, tds_applicable: true, international_worker: false };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/payroll/${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { loc?: string[]; msg?: string }) => `${d.loc?.at(-1) ?? ""}: ${d.msg ?? ""}`).join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "The payroll profile could not be saved.");
  }
  return value as T;
}

function Editor({ row, onSaved, onClose }: { row: Row; onSaved: () => void; onClose: () => void }) {
  const stored = row.profile;
  const [values, setValues] = useState<Record<string, string | boolean>>(() => {
    const start: Record<string, string | boolean> = { ...DEFAULTS };
    SECTIONS.flatMap(s => s.fields).forEach(f => { const v = stored?.[f.key]; if (f.type === "secret") start[f.key] = ""; else if (v != null) start[f.key] = typeof v === "boolean" ? v : String(v); });
    return start;
  });
  const [reason, setReason] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  async function save() {
    setBusy(true); setError("");
    try {
      const body: Record<string, unknown> = { reason, expected_version: stored?.version };
      SECTIONS.flatMap(s => s.fields).forEach(f => {
        const v = values[f.key];
        if (f.type === "secret" && v === "") return; // blank keeps the stored PAN or account number
        body[f.key] = typeof v === "boolean" ? v : v === undefined || v === "" ? null : v;
      });
      await api(`employees/${row.employee_id}/profile`, "PUT", body);
      onSaved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <div className={`card ${ui.panel}`}>
    <div className="ch"><h3>{row.name} ({row.code})</h3><span className="chip">Payroll profile</span>
      <div className="r"><button type="button" className="btn sm" onClick={onClose}><HvIcon name="x" /> Close</button></div></div>
    <div className={ui.stack}>
      {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
      {SECTIONS.map(section => <fieldset key={section.title} disabled={busy} className={ui.fieldset}><legend className="sect" style={{ width: "100%", marginBottom: 12 }}>{section.title}</legend>
        <div className={`form ${COLUMNS[section.title] ?? "three"}`}>{section.fields.map(f => f.type === "check"
          ? <label key={f.key} className={`${L} ${ui.check}`}><input type="checkbox" className="chk" checked={Boolean(values[f.key])} onChange={e => setValues(c => ({ ...c, [f.key]: e.target.checked }))} />{f.label}</label>
          : <label key={f.key} className={L}>{f.label}
            {f.type === "select" ? <select {...F} value={String(values[f.key] ?? "")} onChange={e => setValues(c => ({ ...c, [f.key]: e.target.value }))}>{f.options!.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              : <input {...F} type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined}
                readOnly={(f.key === "structure_code" || f.key === "payroll_group") && Boolean(stored?.payroll_group)}
                title={(f.key === "structure_code" || f.key === "payroll_group") && stored?.payroll_group ? "Set by the employee's pay group — change it under Pay groups" : undefined}
                value={String(values[f.key] ?? "")} placeholder={f.type === "secret" ? (stored?.[f.key] ? `${stored[f.key]} (leave blank to keep)` : f.hint) : f.hint}
                onChange={e => setValues(c => ({ ...c, [f.key]: f.upper ? e.target.value.toUpperCase() : e.target.value }))} />}</label>)}</div></fieldset>)}
      <div className={ui.saveRow}>
        <label className={L}>Reason for this change<input {...F} maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. Joining setup, bank change request" /></label>
        <button type="button" className="btn primary" disabled={busy || reason.trim().length < 3} onClick={() => void save()}><HvIcon name="check" /> {busy ? "Saving…" : "Save payroll profile"}</button>
      </div>
    </div>
  </div>;
}

export function PayrollProfiles({ canManage }: { canManage: boolean }) {
  const [rows, setRows] = useState<Row[] | null>(null), [editing, setEditing] = useState<Row | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [search, setSearch] = useState("");
  const load = useCallback(() => api<Row[]>("employees"), []);
  useEffect(() => { let active = true; load().then(r => { if (active) setRows(r); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } }); return () => { active = false; }; }, [load]);
  if (rows === null) return <Empty icon="clock">Loading employees…</Empty>;
  const term = search.trim().toLowerCase();
  const shown = rows.filter(r => !term || `${r.name} ${r.code}`.toLowerCase().includes(term));
  const ready = rows.filter(r => !r.warnings.length).length;
  return <section className="col" aria-label="Employee payroll setup">
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {editing && <Editor key={editing.employee_id} row={editing} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); setNotice("Payroll profile saved."); setRows(await load()); }} />}
    <div className="card flush">
      <div className="toolbar">
        <span className={ui.toolbarText}><b>{ready} of {rows.length}</b> employees are ready for payroll. PAN and bank account numbers are always shown masked.</span>
        <div className={`in-ico ${ui.end}`}><HvIcon name="search" />
          <input {...F} style={{ width: 260 }} aria-label="Search employees" placeholder="Search by name or employee code" value={search} onChange={e => setSearch(e.target.value)} /></div>
      </div>
      <div className="tw"><table className={ui.top}>
        <thead><tr><th>Employee</th><th>State</th><th>Salary</th><th>Bank</th><th>Needs attention</th><th /></tr></thead>
        <tbody>{!shown.length ? <tr><td colSpan={6}><Empty icon="search">No matching employees.</Empty></td></tr> : shown.map(row => <tr key={row.employee_id}>
          <td><div className="who"><PhotoAvatar name={row.name} /><div><b>{row.name}</b><small>{row.code}</small></div></div></td>
          <td>{row.profile?.state ?? "—"}</td>
          <td>{row.profile?.structure_code ? `${row.profile.structure_code} · ${row.profile.pay_basis} ₹${row.profile.pay_amount ?? "—"}` : "—"}</td>
          <td>{row.profile?.bank_account ?? "—"}</td>
          <td>{row.warnings.length ? <ul className={ui.warnList}>{row.warnings.map(w => <li key={w}>{w}</li>)}</ul> : <span className="chip dot green">Ready</span>}</td>
          <td className={ui.right}>{canManage && <button type="button" className={row.profile ? "btn sm" : "btn sm primary"} onClick={() => { setNotice(""); setEditing(row); }}>{row.profile ? "Edit" : "Set up"}</button>}</td>
        </tr>)}</tbody></table></div>
    </div>
  </section>;
}

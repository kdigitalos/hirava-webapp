"use client";

// Promotions & Transfers. Markup follows the approved prototype (new screens/job-changes.html); options, approvals,
// prompts, letters and API calls are unchanged. MyCareerHistory is also shown on the employee profile.
import { useCallback, useEffect, useMemo, useState } from "react";
import styles from "./JobChanges.module.css";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvDialog, HvTabs, Notice, PhotoAvatar } from "@/features/hr-operations/hv-kit";

type Option = { id: string; name: string; employeeCode?: string };
type Options = { people: Option[]; managers: Option[]; departments: Option[]; jobTitles: Option[]; branches: Option[]; canSeePay: boolean; canDecide: boolean };
type Salary = { structure_code?: string | null; pay_basis?: string | null; pay_amount?: string | null; changed?: boolean } | null;
type Change = {
  id: string; employee_id: string; employee: { name: string; employeeCode: string } | null; change_type: string; type_label: string;
  effective_date: string; status: string; reason: string; changes_named: Record<string, string | null>; previous_named: Record<string, string | null>;
  salary: Salary; previous_salary: Salary; decision_note: string | null; self_approved: boolean; requested_by: string;
};
type Current = { job: Record<string, string | null>; named: Record<string, string | null>; salary: Salary; hireDate: string | null };

const TYPES = [
  { key: "promotion", label: "Promotion", icon: "trend", tone: "green" },
  { key: "transfer", label: "Transfer", icon: "pin", tone: "blue" },
  { key: "role_change", label: "Role change", icon: "brief", tone: "" },
  { key: "manager_change", label: "Manager change", icon: "users", tone: "amber" },
  { key: "salary_revision", label: "Salary revision", icon: "wallet", tone: "red" },
] as const;
const FIELD_LABELS: Record<string, string> = { departmentId: "Department", jobTitleId: "Job title", branchId: "Branch", workLocation: "Work location", reportsToEmployeeId: "Reports to", employmentType: "Employment type" };
const STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "Waiting for approval", tone: "amber" }, approved: { label: "Scheduled", tone: "blue" },
  applied: { label: "In effect", tone: "green" }, rejected: { label: "Rejected", tone: "red" },
  cancelled: { label: "Cancelled", tone: "grey" },
};
const FILTERS = [["pending", "Waiting"], ["approved", "Scheduled"], ["applied", "In effect"], ["", "All"]] as const;
const inr = (value?: string | null) => value ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value)) : "—";
const day = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/job-changes${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => (d.msg ?? "").replace(/^Value error, /, "")).join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "The change could not be saved. Check the details and try again.");
  }
  return value as T;
}

function NewChange({ options, onClose, onSaved }: { options: Options; onClose: () => void; onSaved: (message: string) => void }) {
  const [employee, setEmployee] = useState(""), [type, setType] = useState<string>("promotion"), [effective, setEffective] = useState(new Date().toISOString().slice(0, 10));
  const [current, setCurrent] = useState<Current | null>(null), [values, setValues] = useState<Record<string, string>>({});
  const [basis, setBasis] = useState("gross"), [amount, setAmount] = useState(""), [reason, setReason] = useState("");
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!employee) return;
    let active = true;
    api<Current>(`/current/${employee}`).then(c => { if (active) { setCurrent(c); setValues({}); setBasis(c.salary?.pay_basis ?? "gross"); setAmount(""); } }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [employee]);
  // Employment types match the employee record screens.
  const employmentTypes = ["Full-time", "Part-time", "Contract", "Intern"].map(name => ({ id: name, name }));
  const lists: Record<string, Option[]> = { departmentId: options.departments, jobTitleId: options.jobTitles, branchId: options.branches,
    reportsToEmployeeId: options.managers.filter(m => m.id !== employee), employmentType: employmentTypes };
  const fields = type === "salary_revision" ? [] : type === "manager_change" ? ["reportsToEmployeeId"] : type === "transfer" ? ["departmentId", "branchId", "workLocation", "reportsToEmployeeId"] : ["jobTitleId", "departmentId", "reportsToEmployeeId", "employmentType"];
  const showPay = options.canSeePay && (type === "salary_revision" || type === "promotion");
  async function submit() {
    setBusy(true); setError("");
    try {
      const body: Record<string, unknown> = { employee_id: employee, change_type: type, effective_date: effective, reason };
      for (const field of fields) if (values[field] !== undefined && values[field] !== "") body[field] = values[field];
      if (showPay && amount) body.salary = { pay_basis: basis, pay_amount: amount };
      await api("", "POST", body);
      onSaved("Change sent for approval. It takes effect on its date once approved.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <HvDialog kind="drawer" page="job-changes" icon="trend" title="New job change" sub="A different person approves it before it takes effect." label="New job change" onClose={onClose}
    footer={<>
      <button type="button" onClick={onClose} className="btn">Cancel</button>
      <button type="button" disabled={busy || !employee || !current || reason.trim().length < 5} onClick={() => void submit()} className="btn primary">{busy ? "Sending…" : "Send for approval"}</button>
    </>}>
    <div className="form">
      {error && <div className="full"><Notice error={error} /></div>}
      <div className="f full"><label htmlFor="jc-employee">Employee</label>
        <select id="jc-employee" className="input" value={employee} onChange={e => { setEmployee(e.target.value); setCurrent(null); }}>
          <option value="">Select employee</option>{options.people.map(p => <option key={p.id} value={p.id}>{p.name} ({p.employeeCode})</option>)}</select></div>
      <div className="f full"><label>Type of change</label>
        <div className="types">{TYPES.filter(t => t.key !== "salary_revision" || options.canSeePay).map(t => <button key={t.key} type="button" aria-pressed={type === t.key} onClick={() => { setType(t.key); setValues({}); }}
          className={type === t.key ? `on ${styles.type}` : styles.type}><HvIcon name={t.icon} size={15} />{t.label}</button>)}</div></div>
      <div className="f"><label htmlFor="jc-effective">Effective from</label><input id="jc-effective" type="date" className="input" value={effective} min={current?.hireDate ?? undefined} onChange={e => setEffective(e.target.value)} /></div>
      {employee && !current ? <div className="full"><Empty icon="clock">Loading…</Empty></div> : current && <>
        {fields.map(field => <div key={field} className="f"><label htmlFor={`jc-${field}`}>{FIELD_LABELS[field]} <span className="hint">Now: {current.named[field] || "—"}</span></label>
          {lists[field] ? <select id={`jc-${field}`} className="input" value={values[field] ?? ""} onChange={e => setValues(v => ({ ...v, [field]: e.target.value }))}>
            <option value="">No change</option>{lists[field].filter(o => o.id !== current.job[field]).map(o => <option key={o.id} value={o.id}>{o.name}{o.employeeCode ? ` (${o.employeeCode})` : ""}</option>)}</select>
            : <input id={`jc-${field}`} className="input" maxLength={255} value={values[field] ?? ""} placeholder="No change" onChange={e => setValues(v => ({ ...v, [field]: e.target.value }))} />}
          {lists[field] && !lists[field].length && <span className={`hint ${styles.warn}`}>Nothing to choose yet. Add these in Organization Setup.</span>}</div>)}
        {showPay && <><p className="sect">Salary <span className={styles.sectHint}>Now: {current.salary?.pay_amount ? `${inr(current.salary.pay_amount)} (${current.salary.pay_basis})` : "not set"}</span></p>
          <div className="f"><label htmlFor="jc-basis">Basis</label><select id="jc-basis" className="input" value={basis} onChange={e => setBasis(e.target.value)}><option value="gross">Monthly gross</option><option value="ctc">Annual CTC</option><option value="basic">Monthly basic</option></select></div>
          <div className="f"><label htmlFor="jc-amount">New amount (INR)</label><input id="jc-amount" type="number" min={1} className="input" value={amount} onChange={e => setAmount(e.target.value)} placeholder={type === "promotion" ? "Optional" : ""} /></div></>}
        {!options.canSeePay && type === "promotion" && <p className={`full ${styles.note}`}>Salary for promotions is set by Finance or a Payroll Manager as a separate salary revision.</p>}
      </>}
      <div className="f full"><label htmlFor="jc-reason">Reason</label><textarea id="jc-reason" rows={3} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} placeholder="Why is this change being made?" /></div>
    </div>
  </HvDialog>;
}

function ChangeRow({ change, options, me, admin, busy, onAct }: { change: Change; options: Options; me: string; admin: boolean; busy: boolean; onAct: (change: Change, action: "approve" | "reject" | "cancel") => void }) {
  const type = TYPES.find(t => t.key === change.change_type) ?? TYPES[0], status = STATUS[change.status] ?? STATUS.pending;
  const fields = Object.keys(change.changes_named ?? {});
  const mine = change.requested_by === me;
  // Requesters wait for someone else; an administrator may approve their own request, which is recorded.
  const canApprove = change.status === "pending" && options.canDecide && (!mine || admin);
  return <article className={`jc ${styles.row}`}>
    <PhotoAvatar name={change.employee?.name ?? "?"} size="" />
    <div className={styles.body}>
      <div className={styles.head}><b>{change.employee?.name ?? "Employee"}</b><small className={styles.muted}>{change.employee?.employeeCode}</small>
        <span className={`chip ${type.tone}`.trim()}><HvIcon name={type.icon} size={12} />{change.type_label}</span>
        <span className={`chip dot ${status.tone}`}>{status.label}</span></div>
      {(fields.length > 0 || change.salary) && <ul className={`chg ${styles.chg}`}>{fields.map(field => <li key={field}>
        <span>{FIELD_LABELS[field]}: {change.previous_named?.[field] || "—"} → <b>{change.changes_named[field] || "—"}</b></span></li>)}
        {change.salary && <li><span>Salary: {change.salary.pay_amount ? <>{inr(change.previous_salary?.pay_amount)} → <b>{inr(change.salary.pay_amount)}</b></> : "revised (visible to Finance)"}</span></li>}</ul>}
      <div className="m">Effective {day(change.effective_date)} · {change.reason}{change.decision_note ? ` · Note: ${change.decision_note}` : ""}{change.self_approved ? " · Approved by the requester (administrator)" : ""}</div>
    </div>
    <div className={styles.actions}>
      {canApprove && <><button type="button" disabled={busy} onClick={() => onAct(change, "approve")} className="btn sm ok"><HvIcon name="check" />{mine ? "Approve (your request)" : "Approve"}</button>
        <button type="button" disabled={busy} onClick={() => onAct(change, "reject")} className="btn sm no">Reject</button></>}
      {change.status === "pending" && mine && !canApprove && <span className={styles.muted}>Waiting for another approver</span>}
      {(change.status === "pending" || change.status === "approved") && <button type="button" disabled={busy} onClick={() => onAct(change, "cancel")} className="btn sm">Cancel</button>}
      {change.status === "applied" && <a href={`/api/job-changes/${change.id}/letter`} className="btn sm"><HvIcon name="file" />Letter</a>}
    </div>
  </article>;
}

/** Promotions, transfers, role and manager changes and salary revisions with approval and effective dates. */
export function JobChanges() {
  const [options, setOptions] = useState<Options | null>(null), [changes, setChanges] = useState<Change[] | null>(null), [me, setMe] = useState(""), [admin, setAdmin] = useState(false);
  const [filter, setFilter] = useState<string>("pending"), [creating, setCreating] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Change[]>(""), []);
  useEffect(() => {
    let active = true;
    Promise.all([api<Options>("/form-options"), load(), fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null)])
      .then(([o, c, user]) => { if (active) { setOptions(o); setChanges(c); setMe(user?.id ?? ""); setAdmin(Boolean(user?.roles?.includes("admin"))); } }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [load]);
  const counts = useMemo(() => Object.fromEntries(FILTERS.map(([key]) => [key, (changes ?? []).filter(c => !key || c.status === key).length])), [changes]);
  async function act(change: Change, action: "approve" | "reject" | "cancel") {
    let note = "";
    if (action !== "approve") { note = window.prompt(action === "reject" ? "Why is this change rejected?" : "Reason for cancelling (optional)") ?? ""; if (action === "reject" && note.trim().length < 3) return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await api<Change>(`/${change.id}/${action}`, "POST", { note });
      setNotice(action === "approve" ? (result.status === "applied" ? "Approved and now in effect." : `Approved. It takes effect on ${day(result.effective_date)}.`) : action === "reject" ? "Change rejected." : "Change cancelled.");
      setChanges(await load());
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const shown = (changes ?? []).filter(c => !filter || c.status === filter);
  return <div className="hv" data-page="job-changes">
    <div className="ph">
      <div><h1>Promotions &amp; Transfers</h1>
        <p>Raise promotions, transfers, role or manager changes and salary revisions. Each is approved by someone other than the requester and takes effect on its date.</p></div>
      {options && options.people.length > 0 && <div className="actions"><button type="button" onClick={() => { setNotice(""); setCreating(true); }} className="btn primary"><HvIcon name="plus" />New change</button></div>}
    </div>
    <Notice error={error} notice={notice} />
    <HvTabs label="Filter changes" value={filter} onChange={setFilter} items={FILTERS.map(([key, label]) => [key, <>{label} ({counts[key] ?? 0})</>] as const)} />
    {changes === null || !options ? !error && <section aria-label="Job changes" aria-busy="true" className="card"><Empty icon="clock">Loading changes…</Empty></section>
      : <section aria-label="Job changes" className="card">{!shown.length ? <Empty icon="trend"><span><b className={styles.emptyTitle}>No changes here</b> Use “New change” to raise a promotion, transfer or revision.</span></Empty>
      : <div>{shown.map(change => <ChangeRow key={change.id} change={change} options={options} me={me} admin={admin} busy={busy} onAct={(c, a) => void act(c, a)} />)}</div>}</section>}
    {creating && options && <NewChange options={options} onClose={() => setCreating(false)} onSaved={async message => { setCreating(false); setNotice(message); setFilter("pending"); setChanges(await load()); }} />}
  </div>;
}

/** The signed-in employee's career history with letters. */
export function MyCareerHistory() {
  const [changes, setChanges] = useState<Change[] | null>(null);
  useEffect(() => { let active = true; api<Change[]>("/mine").then(v => { if (active) setChanges(v); }).catch(() => { if (active) setChanges([]); }); return () => { active = false; }; }, []);
  if (!changes?.length) return null;
  return <div className="hv" data-page="job-changes"><section aria-label="Career history" className="card">
    <div className="ch"><h3>Career history</h3></div>
    <div className="list">{changes.map(change => { const type = TYPES.find(t => t.key === change.change_type) ?? TYPES[0]; return <div key={change.id} className="li">
      <span className={`sq ${type.tone ? styles[type.tone] : ""}`}><HvIcon name={type.icon} /></span>
      <div className="t"><b>{change.type_label} · {day(change.effective_date)}</b>
        <small>{Object.entries(change.changes_named ?? {}).map(([field, value]) => `${FIELD_LABELS[field]}: ${value || "—"}`).join(" · ")}{change.salary?.pay_amount ? `${Object.keys(change.changes_named ?? {}).length ? " · " : ""}Salary: ${inr(change.salary.pay_amount)}` : ""}</small></div>
      <a href={`/api/job-changes/${change.id}/letter`} className="more"><HvIcon name="file" />Letter</a></div>; })}</div>
  </section></div>;
}

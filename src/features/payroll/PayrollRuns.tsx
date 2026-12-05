"use client";

// Payroll runs: calculate a month's pay, review each payslip, adjust, send for approval, approve (a second payroll
// manager) and publish payslips to employees.
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvDialog } from "@/features/hr-operations/hv-kit";

type Status = "draft" | "in_review" | "approved" | "published" | "cancelled";
type Totals = { employees?: number; excluded?: number; gross?: string; deductions?: string; reimbursements?: string; employer_contributions?: string;
  net_pay?: string; employer_cost?: string; lop_days?: number; with_warnings?: number };
export type Line = { code: string; name: string; kind: string; amount: string; full?: string; source?: string; basis?: string };
type Adjustment = { kind: "earning" | "deduction"; label: string; amount: string; reason: string };
export type Slip = { id: string; employee_id: string; employee_code: string | null; employee_name: string; status: "ready" | "excluded"; exclusion_reason: string | null;
  days_in_period: number; employed_days: number; lop_days_auto: number; lop_days_manual: number | null; paid_days: number; structure_name: string | null;
  tax_regime: string | null; lines: Line[]; adjustments: Adjustment[]; full_gross: string; gross: string; deductions: string; reimbursements: string;
  employer_contributions: string; net_pay: string; warnings: string[]; payment: { bank_name?: string | null; account?: string | null; ifsc?: string | null; pan?: string | null; uan?: string | null };
  note: string | null; label?: string };
type Run = { id: string; month: string; label: string; scope_name: string; status: Status; totals: Totals; note: string | null; review_note: string | null;
  calculated_at: string | null; submitted_at: string | null; approved_at: string | null; published_at: string | null; self_approved: boolean; payslips?: Slip[] };

const STATUS: Record<Status, [string, string]> = { draft: ["Draft", "grey"], in_review: ["Waiting for approval", "amber"], approved: ["Approved", "blue"],
  published: ["Published", "green"], cancelled: ["Cancelled", "red"] };
export const inr = (value: string | number | undefined) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value || 0));
const when = (iso: string | null) => iso ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "";
const thisMonth = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/payroll/${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const first = Array.isArray(data.detail) ? data.detail[0] : null;
    throw new Error(typeof data.detail === "string" ? data.detail : first ? `${String((first.loc ?? []).slice(-1)[0] ?? "")}: ${first.msg}`.replace(/_/g, " ") : "The payroll action did not complete.");
  }
  return data as T;
}

export function PayrollRuns({ canManage }: { canManage: boolean }) {
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [month, setMonth] = useState(thisMonth()), [scope, setScope] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ runs: Run[]; pay_groups: { id: string; name: string }[] }>("runs")
    .then(v => { setRuns(v.runs); setGroups(v.pay_groups); setError(""); })
    .catch(e => { setRuns([]); setError(e instanceof Error ? e.message : "Payroll runs could not be loaded."); }), []);
  useEffect(() => {
    // A notification link (?run=…) opens that payroll once the list has loaded.
    const wanted = new URLSearchParams(window.location.search).get("run");
    void load().then(() => { if (wanted) setOpen(wanted); });
  }, [load]);

  async function create(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      const run = await api<Run>("runs", "POST", { month, pay_group_id: scope || null });
      setNotice(`Payroll for ${run.label} calculated for ${run.totals.employees ?? 0} employee(s).`); await load(); setOpen(run.id);
    } catch (e) { setError(e instanceof Error ? e.message : "Payroll could not be calculated."); }
    finally { setBusy(false); }
  }

  if (open) return <RunDetail id={open} canManage={canManage} onBack={() => { setOpen(null); void load(); }} />;
  return <>
    {canManage && <section className="card" aria-label="Run payroll">
      <div className="ch"><h3>Run payroll</h3><p>Calculates each employee&apos;s pay for the month from their salary structure, approved unpaid leave and the approved statutory rules. Nothing reaches employees until the payroll is approved and published.</p></div>
      <form onSubmit={create} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, alignItems: "end" }}>
        <div className="f"><label htmlFor="run-month">Month</label><input id="run-month" data-ui="field" className="input" type="month" value={month} onChange={e => setMonth(e.target.value)} required /></div>
        <div className="f"><label htmlFor="run-scope">Employees</label><select id="run-scope" data-ui="field" className="input" value={scope} onChange={e => setScope(e.target.value)}>
          <option value="">All employees</option>{groups.map(g => <option key={g.id} value={g.id}>Pay group: {g.name}</option>)}</select></div>
        <button type="submit" data-ui="button" className="btn primary" disabled={busy || !month}><HvIcon name="spark" />{busy ? "Calculating…" : "Calculate payroll"}</button>
      </form>
    </section>}
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    <section className="card flush" aria-label="Payroll runs">
      <div className="toolbar"><div><h3 style={{ margin: 0 }}>Payroll runs</h3><small style={{ color: "var(--muted)" }}>Every month&apos;s payroll with its approval status.</small></div></div>
      {!runs ? <div className="empty" style={{ margin: 20 }}><HvIcon name="clock" />Loading…</div>
        : !runs.length ? <div style={{ margin: 20 }}><Empty icon="wallet">No payroll has been run yet.{canManage ? " Choose a month above and click Calculate payroll." : ""}</Empty></div>
        : <div className="tw"><table data-ui="table"><thead><tr><th>Month</th><th>Employees</th><th>Status</th><th>Paid</th><th className="opt">Gross</th><th>Net pay</th><th className="opt">Updated</th><th>Actions</th></tr></thead>
          <tbody>{runs.map(r => <tr key={r.id}>
            <td><button type="button" data-ui="button" className="namebtn" onClick={() => setOpen(r.id)}>{r.label}</button></td>
            <td>{r.scope_name}</td>
            <td><span className={`chip ${STATUS[r.status][1]}`}>{STATUS[r.status][0]}</span></td>
            <td>{r.totals.employees ?? 0}{r.totals.excluded ? <small style={{ display: "block", color: "var(--muted)" }}>{r.totals.excluded} not paid</small> : null}</td>
            <td className="opt">{inr(r.totals.gross)}</td><td><b>{inr(r.totals.net_pay)}</b></td>
            <td className="opt"><small>{when(r.published_at || r.approved_at || r.submitted_at || r.calculated_at)}</small></td>
            <td><button type="button" data-ui="button" className="btn sm" onClick={() => setOpen(r.id)}><HvIcon name="eye" />Open</button></td>
          </tr>)}</tbody></table></div>}
    </section>
  </>;
}

function RunDetail({ id, canManage, onBack }: { id: string; canManage: boolean; onBack: () => void }) {
  const [run, setRun] = useState<Run | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState("");
  const [slip, setSlip] = useState<Slip | null>(null);
  const [filter, setFilter] = useState<"all" | "warnings" | "excluded">("all");
  const [returning, setReturning] = useState(false), [note, setNote] = useState("");
  const load = useCallback(() => api<Run>(`runs/${id}`).then(v => { setRun(v); setError(""); }).catch(e => setError(e instanceof Error ? e.message : "Could not load the payroll.")), [id]);
  useEffect(() => { void load(); }, [load]);

  async function act(action: string, label: string, body: unknown = {}) {
    if (action === "publish" && !window.confirm("Publish payslips to employees? They will be notified and the payroll can no longer be changed.")) return;
    if (action === "cancel" && !window.confirm("Cancel this payroll? A new one can then be run for the month.")) return;
    setBusy(action); setError(""); setNotice("");
    try { await api(`runs/${id}/${action}`, "POST", body); setNotice(label); setReturning(false); setNote(""); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : "The action did not complete."); }
    finally { setBusy(""); }
  }
  const slips = useMemo(() => (run?.payslips ?? []).filter(s => filter === "all" || (filter === "excluded" ? s.status === "excluded" : s.status === "ready" && s.warnings.length > 0)), [run, filter]);
  if (!run) return <section className="card">{error ? <div role="alert" className="info red"><HvIcon name="alert" />{error}</div> : <div className="empty"><HvIcon name="clock" />Loading…</div>}</section>;
  const t = run.totals;
  const steps: [Status, string, string | null][] = [["draft", "Calculated", run.calculated_at], ["in_review", "Sent for approval", run.submitted_at],
    ["approved", run.self_approved ? "Approved (by the same person)" : "Approved", run.approved_at], ["published", "Published to employees", run.published_at]];
  const order: Status[] = ["draft", "in_review", "approved", "published"];
  const reached = order.indexOf(run.status);
  return <>
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
      <button type="button" data-ui="button" className="btn sm" onClick={onBack}><HvIcon name="list" />All payroll runs</button>
      <h2 style={{ margin: 0, fontSize: 20 }}>Payroll · {run.label}</h2><span className="tag">{run.scope_name}</span>
      <span className={`chip ${STATUS[run.status][1]}`}>{STATUS[run.status][0]}</span>
      <a className="btn sm" style={{ marginLeft: "auto" }} href={`/api/payroll/runs/${run.id}/register.csv`}><HvIcon name="download" />Salary register (CSV)</a>
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {run.review_note && run.status === "draft" && <div role="status" className="info amber"><HvIcon name="alert" />Returned for changes: {run.review_note}</div>}
    <div className="kpis">
      {([["Employees paid", String(t.employees ?? 0), "users", ""], ["Gross pay", inr(t.gross), "wallet", ""], ["Deductions", inr(t.deductions), "receipt", "ic-amber"],
        ["Net pay", inr(t.net_pay), "check", "ic-green"], ["Employer cost", inr(t.employer_cost), "building", ""]] as const).map(([label, value, icon, tone]) =>
        <div key={label} className="card kpi lift"><div className="k-top"><span className={`k-ico ${tone}`}><HvIcon name={icon} /></span>{label}</div><div className="k-val">{value}</div></div>)}
    </div>
    {run.status !== "cancelled" && <section className="card" aria-label="Approval">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,minmax(0,1fr))", gap: 10 }}>
        {steps.map(([key, label, at], i) => <div key={key} style={{ padding: 10, borderRadius: 12, border: "1px solid var(--line,#e5e7eb)", background: i <= reached ? "var(--violet-50,#f5f3ff)" : undefined }}>
          <small style={{ color: "var(--muted)" }}>Step {i + 1}</small><div style={{ fontWeight: 600 }}>{i <= reached ? "✓ " : ""}{label}</div><small style={{ color: "var(--muted)" }}>{at ? when(at) : "—"}</small></div>)}
      </div>
      {canManage && <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
        {run.status === "draft" && <>
          <button type="button" data-ui="button" className="btn" disabled={!!busy} onClick={() => void act("recalculate", "Recalculated with the latest profiles, leave and rules.")}><HvIcon name="refresh" />{busy === "recalculate" ? "Recalculating…" : "Recalculate"}</button>
          <button type="button" data-ui="button" className="btn primary" disabled={!!busy} onClick={() => void act("submit", "Sent for approval. Other payroll managers have been notified.")}><HvIcon name="send" />Send for approval</button></>}
        {run.status === "in_review" && <button type="button" data-ui="button" className="btn primary" disabled={!!busy} onClick={() => void act("approve", "Payroll approved. Publish it to release payslips.")}><HvIcon name="check" />Approve</button>}
        {(run.status === "in_review" || run.status === "approved") && <button type="button" data-ui="button" className="btn" disabled={!!busy} onClick={() => setReturning(true)}><HvIcon name="refresh" />Return for changes</button>}
        {run.status === "approved" && <button type="button" data-ui="button" className="btn primary" disabled={!!busy} onClick={() => void act("publish", "Payslips published. Employees have been notified.")}><HvIcon name="send" />Publish payslips</button>}
        {(run.status === "draft" || run.status === "in_review") && <button type="button" data-ui="button" className="btn no" disabled={!!busy} onClick={() => void act("cancel", "Payroll cancelled.")}><HvIcon name="x" />Cancel payroll</button>}
        <small style={{ color: "var(--muted)", alignSelf: "center", flex: 1, minWidth: 220 }}>{run.status === "in_review" ? "A payroll manager other than the one who sent it approves it." : run.status === "draft" ? "Open a payslip to change loss-of-pay days or add a bonus, arrears or a recovery." : ""}</small>
      </div>}
    </section>}
    <section className="card flush" aria-label="Payslips">
      <div className="toolbar" style={{ justifyContent: "space-between" }}>
        <div><h3 style={{ margin: 0 }}>Payslips</h3><small style={{ color: "var(--muted)" }}>{t.lop_days ? `${t.lop_days} loss-of-pay day(s) in total · ` : ""}{t.with_warnings ? `${t.with_warnings} to check · ` : ""}{t.excluded ? `${t.excluded} cannot be paid yet` : "Everyone in scope can be paid"}</small></div>
        <div className="tabs" role="tablist" aria-label="Filter payslips">{([["all", "All"], ["warnings", "To check"], ["excluded", "Not paid"]] as const).map(([k, label]) =>
          <button key={k} type="button" role="tab" data-ui="button" aria-selected={filter === k} className={filter === k ? "on" : ""} onClick={() => setFilter(k)}>{label}</button>)}</div>
      </div>
      {!slips.length ? <div style={{ margin: 20 }}><Empty icon="check">Nothing here.</Empty></div>
        : <div className="tw"><table data-ui="table"><thead><tr><th>Employee</th><th>Paid days</th><th className="opt">Gross</th><th className="opt">Deductions</th><th>Net pay</th><th>Notes</th><th>Actions</th></tr></thead>
          <tbody>{slips.map(s => <tr key={s.id}>
            <td><button type="button" data-ui="button" className="namebtn" onClick={() => setSlip(s)}>{s.employee_name}</button><small style={{ display: "block", color: "var(--muted)" }}>{s.employee_code || ""}{s.structure_name ? ` · ${s.structure_name}` : ""}</small></td>
            <td>{s.status === "ready" ? `${s.paid_days} / ${s.days_in_period}` : "–"}{s.status === "ready" && (s.lop_days_manual ?? s.lop_days_auto) > 0 && <small style={{ display: "block", color: "var(--muted)" }}>{s.lop_days_manual ?? s.lop_days_auto} LOP</small>}</td>
            <td className="opt">{s.status === "ready" ? inr(s.gross) : "–"}</td><td className="opt">{s.status === "ready" ? inr(s.deductions) : "–"}</td>
            <td><b>{s.status === "ready" ? inr(s.net_pay) : "–"}</b></td>
            <td>{s.status === "excluded" ? <span className="chip red">{s.exclusion_reason}</span> : s.warnings.length ? <span className="chip amber" title={s.warnings.join("\n")}>{s.warnings.length} to check</span> : s.adjustments.length ? <span className="chip blue">Adjusted</span> : <span className="chip green">OK</span>}</td>
            <td><button type="button" data-ui="button" className="btn sm" onClick={() => setSlip(s)}><HvIcon name="eye" />{s.status === "ready" ? "Payslip" : "Why"}</button></td>
          </tr>)}</tbody></table></div>}
    </section>
    {slip && <SlipDialog slip={slip} run={run} editable={canManage && run.status === "draft"} onClose={() => setSlip(null)}
      onSaved={async msg => { setSlip(null); setNotice(msg); await load(); }} />}
    {returning && <HvDialog page="payroll" title="Return for changes" icon="refresh" narrow onClose={() => setReturning(false)}
      footer={<><button type="button" data-ui="button" className="btn" onClick={() => setReturning(false)}>Cancel</button>
        <button type="button" data-ui="button" className="btn primary" disabled={note.trim().length < 3 || !!busy} onClick={() => void act("reject", "Returned to draft with your note.", { note })}>Return</button></>}>
      <div className="f"><label htmlFor="return-note">What needs to change?</label><textarea id="return-note" data-ui="field" className="input" rows={3} value={note} onChange={e => setNote(e.target.value)} /></div>
    </HvDialog>}
  </>;
}

export function PayslipBody({ slip }: { slip: Slip }) {
  const earnings = slip.lines.filter(l => l.kind === "earning" || l.kind === "reimbursement" || l.kind === "adjustment_earning");
  const deductions = slip.lines.filter(l => l.kind === "deduction" || l.kind === "adjustment_deduction");
  const employer = slip.lines.filter(l => l.kind === "employer" && Number(l.amount) > 0);
  const lop = slip.lop_days_manual ?? slip.lop_days_auto;
  const table = (title: string, rows: Line[], total: string, totalLabel: string) => <div style={{ border: "1px solid var(--line,#e5e7eb)", borderRadius: 12, padding: 12, display: "flex", flexDirection: "column" }}>
    <p className="sect" style={{ marginBottom: 8 }}>{title}</p>
    {rows.length ? rows.map((l, i) => <div key={`${l.code}-${i}`} style={{ display: "flex", justifyContent: "space-between", gap: 10, fontSize: 13, padding: "4px 0", borderBottom: "1px dashed var(--line,#eee)" }}>
      <span>{l.name}{l.basis && <small style={{ display: "block", color: "var(--muted)" }}>{l.basis}</small>}</span><span style={{ whiteSpace: "nowrap" }}>{inr(l.amount)}</span></div>)
      : <small style={{ color: "var(--muted)" }}>None this month</small>}
    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, paddingTop: 8, marginTop: "auto" }}><span>{totalLabel}</span><span>{inr(total)}</span></div>
  </div>;
  const earned = String(Number(slip.gross) + Number(slip.reimbursements));
  return <div style={{ display: "grid", gap: 12 }}>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: 8 }}>
      {([["Days paid", `${slip.paid_days} of ${slip.days_in_period}`], ["Loss of pay", `${lop} day(s)`], ["Tax regime", slip.tax_regime ? `${slip.tax_regime === "new" ? "New" : "Old"} regime` : "—"],
        ["Bank", [slip.payment.bank_name, slip.payment.account].filter(Boolean).join(" · ") || "Not on file"]] as const).map(([label, value]) =>
        <div key={label} className="card" style={{ padding: 10 }}><small style={{ color: "var(--muted)" }}>{label}</small><div style={{ fontWeight: 600, overflowWrap: "anywhere" }}>{value}</div></div>)}
    </div>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12, alignItems: "stretch" }}>
      {table("Earnings", earnings, earned, "Total earnings")}
      {table("Deductions", deductions, slip.deductions, "Total deductions")}
    </div>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderRadius: 12, background: "var(--violet-50,#f5f3ff)", fontSize: 16 }}>
      <b>Net pay</b><b>{inr(slip.net_pay)}</b></div>
    {employer.length > 0 && <div style={{ fontSize: 12.5, color: "var(--muted)" }}>Paid by the company in addition: {employer.map(l => `${l.name} ${inr(l.amount)}`).join(" · ")}</div>}
  </div>;
}

function SlipDialog({ slip, run, editable, onClose, onSaved }: { slip: Slip; run: Run; editable: boolean; onClose: () => void; onSaved: (msg: string) => void }) {
  const [lop, setLop] = useState(slip.lop_days_manual == null ? "" : String(slip.lop_days_manual));
  const [items, setItems] = useState<Adjustment[]>(slip.adjustments);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function save() {
    setBusy(true); setError("");
    try {
      await api(`runs/${run.id}/payslips/${slip.id}`, "PATCH", { ...(lop === "" ? { clear_lop_override: true } : { lop_days: Number(lop) }),
        adjustments: items.filter(i => i.label.trim() && Number(i.amount) > 0) });
      onSaved(`${slip.employee_name}'s payslip updated.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save."); }
    finally { setBusy(false); }
  }
  const set = (i: number, patch: Partial<Adjustment>) => setItems(list => list.map((item, j) => j === i ? { ...item, ...patch } : item));
  return <HvDialog page="payroll" title={`${slip.employee_name} · ${run.label}`} sub={slip.structure_name || undefined} icon="receipt" wide onClose={onClose}
    footer={<><button type="button" data-ui="button" className="btn" onClick={onClose}>Close</button>
      {editable && slip.status === "ready" && <button type="button" data-ui="button" className="btn primary" disabled={busy} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save changes"}</button>}</>}>
    {slip.status === "excluded" ? <div role="alert" className="info red"><HvIcon name="alert" />Not paid in this run: {slip.exclusion_reason}. Fix it under Employee payroll setup, then recalculate.</div>
      : <div style={{ display: "grid", gap: 14 }}>
        {slip.warnings.length > 0 && <div className="info amber"><HvIcon name="alert" /><span>{slip.warnings.join(" · ")}</span></div>}
        <PayslipBody slip={slip} />
        {editable && <div className="card" style={{ padding: 14 }}>
          <p className="sect" style={{ marginBottom: 8 }}>Adjust this payslip</p>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(160px,220px) 1fr", gap: 12, alignItems: "end" }}>
            <div className="f"><label htmlFor="lop">Loss-of-pay days</label><input id="lop" data-ui="field" className="input" type="number" min={0} max={31} step={0.5} value={lop}
              placeholder={`${slip.lop_days_auto} from approved leave`} onChange={e => setLop(e.target.value)} /></div>
            <small style={{ color: "var(--muted)" }}>Leave blank to use approved unpaid leave ({slip.lop_days_auto} day(s)). Enter a number to override it, for example for unapproved absence.</small>
          </div>
          {items.map((item, i) => <div key={i} style={{ display: "grid", gridTemplateColumns: "130px 1fr 130px 1.4fr auto", gap: 8, marginTop: 10, alignItems: "end" }}>
            <div className="f"><label htmlFor={`adj-k-${i}`}>Type</label><select id={`adj-k-${i}`} data-ui="field" className="input" value={item.kind} onChange={e => set(i, { kind: e.target.value as Adjustment["kind"] })}>
              <option value="earning">Add to pay</option><option value="deduction">Deduct</option></select></div>
            <div className="f"><label htmlFor={`adj-l-${i}`}>Name</label><input id={`adj-l-${i}`} data-ui="field" className="input" value={item.label} placeholder="e.g. Arrears, Bonus, Advance recovery" onChange={e => set(i, { label: e.target.value })} /></div>
            <div className="f"><label htmlFor={`adj-a-${i}`}>Amount (₹)</label><input id={`adj-a-${i}`} data-ui="field" className="input" type="number" min={1} value={item.amount} onChange={e => set(i, { amount: e.target.value })} /></div>
            <div className="f"><label htmlFor={`adj-r-${i}`}>Reason</label><input id={`adj-r-${i}`} data-ui="field" className="input" value={item.reason} onChange={e => set(i, { reason: e.target.value })} /></div>
            <button type="button" data-ui="button" className="ibtn" aria-label="Remove adjustment" onClick={() => setItems(list => list.filter((_, j) => j !== i))}><HvIcon name="trash" /></button>
          </div>)}
          <button type="button" data-ui="button" className="btn sm" style={{ marginTop: 10 }} onClick={() => setItems(list => [...list, { kind: "earning", label: "", amount: "", reason: "" }])}><HvIcon name="plus" />Add a bonus, arrears or recovery</button>
        </div>}
        {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
      </div>}
  </HvDialog>;
}

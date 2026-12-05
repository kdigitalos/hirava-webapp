"use client";

// Salary structure builder. Markup follows the approved prototype (new screens/payroll.html, "Salary structures");
// the calculation, validation, preview and save logic below is unchanged.
import { useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import styles from "./payroll.module.css";

type Flag = "yes" | "no" | "conditional";
type Kind = "earning" | "employer" | "deduction" | "variable" | "reimbursement" | "benefit";
type CalcType = "fixed" | "pct_basic" | "pct_gross" | "pct_fixed" | "pct_variable" | "balance" | "formula";
type Calc = { type: CalcType; value: string; period: "monthly" | "annual" };
type Settings = { taxable?: "yes" | "no" | "partial"; in_gross?: boolean; in_ctc?: boolean; wage?: "included" | "excluded" | "conditional"; pf?: Flag; esi?: Flag; gratuity?: Flag;
  min_amount?: string | null; max_amount?: string | null; rounding?: "none" | "rupee" | "half" };
type Row = Settings & { key: string; name: string; code: string; kind: Kind; enabled: boolean; calc: Calc; formula: string };
type SavedComponent = Settings & { code: string; name: string; kind: Kind; formula: string; enabled?: boolean; calc?: { type: CalcType; value: string | null; period: "monthly" | "annual" } | null };
type Structure = { id: string; code: string; name: string; effective_from: string; components: SavedComponent[] };
type Line = { code: string; name: string; kind: Kind; amount: string };
type Preview = { lines: Line[]; gross: string; annual_gross: string; deductions: string; net_take_home: string; monthly_fixed: string; annual_fixed: string;
  monthly_variable: string; annual_variable: string; monthly_ctc: string; annual_ctc: string; fixed_difference?: string; variable_difference?: string; notice: string };
type Ctc = { annual: string; fixed: string; variable: string; percent: string };

const KINDS: [Kind, string][] = [["earning", "Earning"], ["employer", "Employer contribution"], ["deduction", "Employee deduction"], ["variable", "Variable pay"],
  ["reimbursement", "Reimbursement"], ["benefit", "Benefit (CTC only)"]];
const CALCS: Record<CalcType, string> = { fixed: "Fixed amount", pct_basic: "% of Basic", pct_gross: "% of Gross", pct_fixed: "% of Fixed CTC",
  pct_variable: "% of Variable CTC", balance: "Balancing (rest of gross)", formula: "Custom formula" };
const CALCS_FOR: Record<Kind, CalcType[]> = {
  earning: ["fixed", "pct_basic", "pct_gross", "pct_fixed", "balance", "formula"], employer: ["fixed", "pct_basic", "pct_gross", "pct_fixed", "formula"],
  deduction: ["fixed", "pct_basic", "pct_gross", "formula"], variable: ["pct_variable", "fixed", "formula"], reimbursement: ["fixed", "formula"], benefit: ["fixed", "formula"],
};
const RESERVED = ["GROSS", "CTC", "FIXED", "VARIABLE", "BASIC_INPUT", "MIN", "MAX", "ROUND", "CEILING", "FLOOR"];
const codeOf = (value: string) => value.toUpperCase().replace(/[\s-]+/g, "_").replace(/[^A-Z0-9_]/g, "");
const money = (amount: string | number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount));
const num = (value: string) => (value.trim() === "" ? NaN : Number(value));
const trim2 = (value: number) => String(Math.round(value * 100) / 100);
let counter = 0;
const keyOf = () => `c${++counter}`;
const row = (name: string, code: string, kind: Kind, type: CalcType, value = "", extra: Partial<Row> = {}): Row =>
  ({ key: keyOf(), name, code, kind, enabled: true, calc: { type, value, period: "monthly" }, formula: "", ...extra });

/** The client's default list: switch on what applies, change any amount or percentage, add your own. */
const DEFAULTS = (): Row[] => [
  row("Basic salary", "BASIC", "earning", "pct_gross", "40"),
  row("House rent allowance", "HRA", "earning", "pct_basic", "50"),
  row("Conveyance allowance", "CONVEYANCE", "earning", "fixed", "1600"),
  row("Health / medical allowance", "HEALTH", "earning", "fixed", "5000"),
  row("Management allowance", "MANAGEMENT", "earning", "fixed", "0", { enabled: false }),
  row("Other allowances", "OTHER_ALLOWANCE", "earning", "fixed", "0", { enabled: false }),
  row("Special allowance", "SPECIAL", "earning", "balance"),
  row("Employer PF", "EMPLOYER_PF", "employer", "formula", "", { formula: "MIN(BASIC, 15000) * 12 / 100", rounding: "rupee" }),
  row("Employer ESI", "EMPLOYER_ESI", "employer", "pct_gross", "3.25", { enabled: false }),
  row("Gratuity", "GRATUITY", "employer", "pct_basic", "4.81", { enabled: false }),
  row("Employee PF", "EMPLOYEE_PF", "deduction", "formula", "", { formula: "MIN(BASIC, 15000) * 12 / 100", rounding: "rupee" }),
  row("Employee ESI", "EMPLOYEE_ESI", "deduction", "pct_gross", "0.75", { enabled: false }),
  row("Professional tax", "PT", "deduction", "fixed", "200"),
  row("TDS", "TDS", "deduction", "fixed", "0", { enabled: false }),
  row("Other deductions", "OTHER_DEDUCTION", "deduction", "fixed", "0", { enabled: false }),
  row("Performance incentive", "INCENTIVE", "variable", "pct_variable", "100"),
  row("Annual bonus", "BONUS", "variable", "pct_variable", "0", { enabled: false }),
];

/** Earlier enabled earnings that count in gross: what a balancing component subtracts. */
function earlierEarnings(rows: Row[], index: number) {
  return rows.slice(0, index).filter(item => item.enabled && item.kind === "earning" && item.in_gross !== false && item.code);
}

function formulaOf(rows: Row[], index: number) {
  const item = rows[index], v = item.calc.value.trim() || "0";
  switch (item.calc.type) {
    case "fixed": return item.calc.period === "annual" ? `${v} / 12` : v;
    case "pct_basic": return `BASIC * ${v} / 100`;
    case "pct_gross": return `GROSS * ${v} / 100`;
    case "pct_fixed": return `FIXED * ${v} / 100 / 12`;
    case "pct_variable": return `VARIABLE * ${v} / 100 / 12`;
    case "balance": return ["GROSS", ...earlierEarnings(rows, index).map(other => other.code)].join(" - ");
    default: return item.formula;
  }
}

function problemsOf(rows: Row[], ctc: Ctc) {
  const problems: { key?: string; text: string }[] = [];
  const annual = num(ctc.annual), fixed = num(ctc.fixed), variable = num(ctc.variable);
  if (!(annual > 0)) problems.push({ text: "Enter the Annual CTC." });
  else if (!(fixed > 0)) problems.push({ text: "Fixed CTC must be more than zero." });
  else if (!(variable >= 0)) problems.push({ text: "Variable CTC cannot be negative." });
  else if (Math.abs(fixed + variable - annual) > 1) problems.push({ text: "Fixed CTC + Variable CTC must equal Annual CTC." });
  const seen = new Map<string, string>();
  rows.forEach((item, index) => {
    const label = `${item.name.trim() || `Component ${index + 1}`}`;
    if (!item.name.trim()) problems.push({ key: item.key, text: `Component ${index + 1}: enter a name.` });
    if (!item.code) problems.push({ key: item.key, text: `${label}: enter a code, e.g. HRA (capital letters, digits, underscores).` });
    else if (!/^[A-Z]/.test(item.code)) problems.push({ key: item.key, text: `${label}: the code must start with a letter.` });
    else if (RESERVED.includes(item.code)) problems.push({ key: item.key, text: `${label}: ${item.code} is a reserved word; choose another code.` });
    else if (seen.has(item.code)) problems.push({ key: item.key, text: `${label}: the code ${item.code} is already used by ${seen.get(item.code)}.` });
    if (item.code && !seen.has(item.code)) seen.set(item.code, label);
    if (!item.enabled) return;
    const { type, value } = item.calc;
    if (type === "formula" && !item.formula.trim()) problems.push({ key: item.key, text: `${label}: enter a formula, e.g. BASIC * 50 / 100.` });
    if (!["formula", "balance"].includes(type) && !(num(value) >= 0)) problems.push({ key: item.key, text: `${label}: enter ${type === "fixed" ? "an amount" : "a percentage"}.` });
    if (type === "pct_basic" && !rows.slice(0, index).some(other => other.enabled && other.code === "BASIC"))
      problems.push({ key: item.key, text: `${label}: “% of Basic” needs a switched-on BASIC component above it.` });
    if (type === "balance") {
      const later = rows.slice(index + 1).find(other => other.enabled && other.kind === "earning" && other.in_gross !== false);
      if (later) problems.push({ key: item.key, text: `${label} balances the gross, so it must be the last earning: move ${later.name || later.code} above it.` });
    }
  });
  if (rows.filter(item => item.enabled && item.calc.type === "balance").length > 1) problems.push({ text: "Only one component can be the balancing one." });
  if (!rows.some(item => item.enabled && item.kind === "earning")) problems.push({ text: "Switch on at least one earning." });
  return problems;
}

function plainError(message: string) {
  const reference = message.match(/^(\w+): Unknown or forward reference: (\w+)/);
  if (reference) return `${reference[1]}: the formula uses “${reference[2]}”, which is not the code of a component above it. Check the spelling, or move that component higher up.`;
  if (/Invalid formula syntax/i.test(message)) return `${message.split(":")[0]}: the formula is not written correctly. Use codes, numbers, + - * / and brackets.`;
  return message;
}

async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/payroll/${path}`, { method: body ? "POST" : "GET", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const first = Array.isArray(data.detail) ? data.detail[0] : null;
    throw new Error(typeof data.detail === "string" ? plainError(data.detail)
      : first ? `${String((first.loc ?? []).filter((part: unknown) => part !== "body").join(" › ")).replace(/_/g, " ")}: ${String(first.msg ?? "invalid value").replace(/^Value error, /, "")}`
      : "The salary structure could not be calculated. Check the amounts and components.");
  }
  return data as T;
}

function toApi(rows: Row[]) {
  return rows.map((item, index) => {
    const { key: _key, calc, formula: _formula, ...rest } = item;
    void _key; void _formula;
    return { ...rest, formula: formulaOf(rows, index), calc: { type: calc.type, value: ["formula", "balance"].includes(calc.type) ? null : calc.value || "0", period: calc.period } };
  });
}

function fromSaved(components: SavedComponent[]): Row[] {
  return components.map(item => ({ ...item, key: keyOf(), enabled: item.enabled !== false, formula: item.formula,
    calc: item.calc ? { type: item.calc.type, value: item.calc.value ?? "", period: item.calc.period ?? "monthly" } : { type: "formula", value: "", period: "monthly" } }));
}

export function StructureBuilder() {
  const [saved, setSaved] = useState<Structure[]>([]), [loading, setLoading] = useState(true);
  const [name, setName] = useState(""), [code, setCode] = useState(""), [effective, setEffective] = useState(""), [reason, setReason] = useState("");
  const [ctc, setCtc] = useState<Ctc>({ annual: "1200000", fixed: "1080000", variable: "120000", percent: "10" });
  const [rows, setRows] = useState<Row[]>(DEFAULTS);
  const [preview, setPreview] = useState<Preview | null>(null), [error, setError] = useState(""), [message, setMessage] = useState(""), [busy, setBusy] = useState(false);
  const problems = useMemo(() => problemsOf(rows, ctc), [rows, ctc]);
  const badKeys = new Set(problems.map(item => item.key).filter(Boolean));
  const amountOf = new Map(preview?.lines.map(line => [line.code, line.amount]));

  useEffect(() => {
    let active = true;
    request<Structure[]>("structures").then(data => { if (active) setSaved(data); }).catch(e => { if (active) setError(e.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Real-time preview: recalculate shortly after any change once the form is complete.
  useEffect(() => {
    if (problems.length) return;
    let active = true;
    const timer = setTimeout(() => {
      request<Preview>("preview", { components: toApi(rows), basis: "split", annual_ctc: ctc.annual, fixed_ctc: ctc.fixed, variable_ctc: ctc.variable })
        .then(result => { if (active) { setPreview(result); setError(""); } })
        .catch(e => { if (active) { setPreview(null); setError(e.message); } });
    }, 450);
    return () => { active = false; clearTimeout(timer); };
  }, [rows, ctc, problems.length]);

  /** Annual = Fixed + Variable: change one and the others follow (Annual or Variable or % changes Fixed; Fixed changes Variable). */
  function setCtcField(field: keyof Ctc, value: string) {
    setMessage("");
    setCtc(current => {
      const next = { ...current, [field]: value };
      const annual = num(next.annual);
      if (field === "percent" && annual >= 0 && num(value) >= 0) next.variable = trim2(annual * num(value) / 100);
      if (field === "fixed") { if (annual >= 0 && num(value) >= 0) next.variable = trim2(annual - num(value)); }
      else if (annual >= 0 && num(next.variable) >= 0) next.fixed = trim2(annual - num(next.variable));
      if (field !== "percent" && annual > 0 && num(next.variable) >= 0) next.percent = trim2(num(next.variable) / annual * 100);
      return next;
    });
  }
  function update(key: string, patch: Partial<Row>) { setMessage(""); setRows(items => items.map(item => item.key === key ? { ...item, ...patch } : item)); }
  function updateCalc(key: string, patch: Partial<Calc>) { setMessage(""); setRows(items => items.map(item => item.key === key ? { ...item, calc: { ...item.calc, ...patch } } : item)); }
  function move(index: number, by: number) {
    setRows(items => { const next = [...items]; const [item] = next.splice(index, 1); next.splice(index + by, 0, item); return next; });
  }
  async function save() {
    if (problems.length) { setError("Fix the items listed above before saving."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const created = await request<Structure>("structures", { components: toApi(rows), basis: "split", annual_ctc: ctc.annual, fixed_ctc: ctc.fixed, variable_ctc: ctc.variable,
        name, code, effective_from: effective, reason });
      setSaved(items => [created, ...items]);
      setMessage(`Saved ${created.name} (${created.code}) from ${created.effective_from}. It can now be used by pay groups; salaries already set are not changed.`);
    } catch (e) { setError(e instanceof Error ? e.message : "The structure could not be saved."); } finally { setBusy(false); }
  }
  function load(item: Structure) {
    setRows(fromSaved(item.components)); setName(item.name); setCode(item.code); setEffective(""); setReason("");
    setMessage("Loaded. Change what you need, then enter a new effective date and reason to save another version.");
  }
  async function copy() {
    if (!preview) return;
    const lines = preview.lines.map(line => `${line.name}\t${money(line.amount)}\t${money(Number(line.amount) * 12)}`);
    const text = [`Component\tMonthly\tAnnual`, ...lines, `Gross fixed salary\t${money(preview.gross)}\t${money(preview.annual_gross)}`,
      `Fixed CTC\t${money(preview.monthly_fixed)}\t${money(preview.annual_fixed)}`, `Variable CTC (reference)\t${money(preview.monthly_variable)}\t${money(preview.annual_variable)}`,
      `Total CTC\t${money(preview.monthly_ctc)}\t${money(preview.annual_ctc)}`].join("\n");
    try { await navigator.clipboard.writeText(text); setMessage("Salary breakdown copied."); } catch { setError("Copy is not available in this browser."); }
  }

  const section = (kind: Kind) => preview?.lines.filter(line => line.kind === kind) ?? [];
  const tableRows = (lines: Line[], note?: string) => lines.map(line => <tr key={line.code}>
    <td>{line.name}{note ? <span className={styles.star}> {note}</span> : null}</td>
    <td>{money(line.amount)}</td><td>{money(Number(line.amount) * 12)}</td></tr>);
  const totalRow = (label: string, monthly: string, annual: string, strong = true) => <tr className={strong ? "tot" : undefined}>
    <td>{label}</td><td>{money(monthly)}</td><td>{money(annual)}</td></tr>;
  const locked = busy || loading;

  return <div className="col">
    {error && <div role="alert" className={`info red ${styles.pre}`}><HvIcon name="alert" />{error}</div>}
    {message && <div role="status" className={`info green ${styles.pre}`}><HvIcon name="check" />{message}</div>}

    <section className="card" aria-label="Salary structure builder">
      <div className="ch">
        <h3>Salary structure</h3>
        <div className={`r ${styles.saved}`} aria-label="Saved structures">
          <span className={styles.savedLabel}>Saved structures</span>
          {loading ? <span role="status" className={styles.muted}>Loading structures…</span> : !saved.length ? <span className={styles.muted}>No salary structures saved yet.</span> :
            saved.map(item => <button key={item.id} disabled={busy} type="button" className={`btn sm ${styles.savedBtn}`} title={`${item.code} · From ${item.effective_from}`} onClick={() => load(item)}>
              <HvIcon name="file" /><span>{item.name} · Load as a template</span></button>)}
        </div>
      </div>
      <fieldset disabled={locked} className={styles.fieldset}>
        <div className="form three">
          <div className="f"><label htmlFor="ss-name">Structure name</label><input id="ss-name" className="input" maxLength={160} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Standard salary structure" /></div>
          <div className="f"><label htmlFor="ss-code">Structure code</label><input id="ss-code" className="input" maxLength={40} value={code} onChange={e => setCode(codeOf(e.target.value))} placeholder="e.g. STANDARD" /></div>
          <div className="f"><label htmlFor="ss-from">Effective from</label><input id="ss-from" className="input" type="date" value={effective} onChange={e => setEffective(e.target.value)} /></div>
        </div>
      </fieldset>
    </section>

    <div className="grid g12">
      <section className="card s7" aria-label="CTC details">
        <div className="ch"><h3>CTC details</h3>
          <p>Annual CTC = Fixed CTC + Variable CTC. Enter the Annual CTC with either the Variable CTC (or its %) or the Fixed CTC; the other is calculated.</p></div>
        <fieldset disabled={locked} className={styles.fieldset}>
          <div className="ctc" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div className="f"><label htmlFor="ss-ctc">Annual CTC (₹)</label><input id="ss-ctc" className="input" type="number" min="0" value={ctc.annual} onChange={e => setCtcField("annual", e.target.value)} /></div>
            <div className="f"><label htmlFor="ss-vctc">Variable CTC (₹)</label><input id="ss-vctc" className="input" type="number" min="0" value={ctc.variable} onChange={e => setCtcField("variable", e.target.value)} /></div>
            <div className="f"><label htmlFor="ss-vpct">Variable pay (%)</label><input id="ss-vpct" className="input" type="number" min="0" max="100" step="0.01" value={ctc.percent} onChange={e => setCtcField("percent", e.target.value)} /></div>
            <div className="f"><label htmlFor="ss-fctc">Fixed CTC (₹)</label><input id="ss-fctc" className="input" type="number" min="0" value={ctc.fixed} onChange={e => setCtcField("fixed", e.target.value)} /></div>
          </div>
          <p className={styles.line}>Monthly Fixed CTC: <strong>{num(ctc.fixed) > 0 ? money(num(ctc.fixed) / 12) : "—"}</strong> · Monthly Variable CTC (reference): <strong>{num(ctc.variable) >= 0 ? money(num(ctc.variable) / 12) : "—"}</strong></p>
        </fieldset>
      </section>

      <section className="card s5" aria-live="polite" aria-label="Salary breakdown">
        <div className="ch"><h3>Salary breakdown</h3>
          {preview && <div className="r"><button className="btn sm" type="button" onClick={() => void copy()}><HvIcon name="copy" /> Copy</button></div>}</div>
        {!preview ? <div className="empty"><HvIcon name="chart" />{problems.length ? "Complete the items in red to see the breakdown." : "Calculating…"}</div> :
          <div className="bk" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
            {([["Annual CTC", preview.annual_ctc], ["Fixed CTC", preview.annual_fixed], ["Variable CTC", preview.annual_variable], ["Monthly gross", preview.gross],
              ["Employee deductions", preview.deductions], ["Est. net take-home", preview.net_take_home]] as [string, string][]).map(([label, value]) =>
              <div key={label} className={`${styles.tile} ${label === "Annual CTC" || label === "Est. net take-home" ? "hl" : ""}`}><b key={value} className="flash">{money(value)}</b>
                <small>{label}{["Monthly gross", "Employee deductions", "Est. net take-home"].includes(label) ? " / mo" : " / yr"}</small></div>)}
          </div>}
      </section>
    </div>

    <section className="card" aria-label="Salary components">
      <div className="ch"><h3>Salary components</h3>
        <div className="r"><button className="btn sm" type="button" disabled={locked} onClick={() => { setRows(DEFAULTS()); setMessage("Default components loaded. Switch on what applies and change any amount."); }}>Load default components</button></div>
        <p>Switch components on or off, choose how each is calculated, and change any amount or percentage. Earnings add up to the gross; the balancing component takes whatever is left.</p></div>
      <fieldset disabled={locked} className={styles.fieldset}>
        <div className={styles.compHead} aria-hidden="true"><span>On</span><span>Name</span><span>Code</span><span>Type</span><span>Calculation</span><span>Value</span><span>Amount is</span><span>Monthly</span><span /></div>
        {rows.map((item, index) => {
          const types = CALCS_FOR[item.kind];
          const bad = badKeys.has(item.key);
          return <div key={item.key} className={`${styles.comp} ${item.enabled ? "" : styles.compOff}`} aria-invalid={bad || undefined} aria-label={`Component ${item.name || index + 1}`}
            style={{ animationDelay: `${Math.min(index, 20) * 40}ms`, ...(bad ? { borderColor: "#dc2626", boxShadow: "0 0 0 2px #fecaca" } : {}) }}>
            <div className={styles.compRow}>
              <label className={`${styles.cell} ${styles.toggleCell}`}><span className={styles.cellLabel}>{item.enabled ? "On" : "Off"}</span>
                <input type="checkbox" className={styles.toggle} checked={item.enabled} onChange={e => update(item.key, { enabled: e.target.checked })} aria-label={`Use ${item.name || "component"}`} /></label>
              <label className={styles.cell}><span className={styles.cellLabel}>Name</span><input className="input" maxLength={120} value={item.name} onChange={e => update(item.key, { name: e.target.value })} /></label>
              <label className={styles.cell}><span className={styles.cellLabel}>Code</span><input className="input" maxLength={40} value={item.code} onChange={e => update(item.key, { code: codeOf(e.target.value) })} /></label>
              <label className={styles.cell}><span className={styles.cellLabel}>Type</span><select className="input" value={item.kind} onChange={e => { const kind = e.target.value as Kind; update(item.key, { kind, calc: { ...item.calc, type: CALCS_FOR[kind].includes(item.calc.type) ? item.calc.type : CALCS_FOR[kind][0] } }); }}>
                {KINDS.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
              <label className={styles.cell}><span className={styles.cellLabel}>Calculation</span><select className="input" value={item.calc.type} onChange={e => updateCalc(item.key, { type: e.target.value as CalcType })}>
                {types.map(type => <option key={type} value={type}>{CALCS[type]}</option>)}</select></label>
              {item.calc.type === "formula" ? <label className={styles.cell}><span className={styles.cellLabel}>Formula</span><input className="input" maxLength={300} value={item.formula} onChange={e => update(item.key, { formula: e.target.value })} placeholder="e.g. MIN(BASIC, 15000) * 12 / 100" /></label>
                : item.calc.type === "balance" ? <label className={styles.cell}><span className={styles.cellLabel}>Formula</span><input className="input" readOnly value={formulaOf(rows, index)} /></label>
                : <label className={styles.cell}><span className={styles.cellLabel}>{item.calc.type === "fixed" ? "Amount (₹)" : "Percentage (%)"}</span><input className="input" type="number" min="0" step="0.01" value={item.calc.value} onChange={e => updateCalc(item.key, { value: e.target.value })} /></label>}
              {item.calc.type === "fixed" ? <label className={styles.cell}><span className={styles.cellLabel}>Amount is</span><select className="input" value={item.calc.period} onChange={e => updateCalc(item.key, { period: e.target.value as Calc["period"] })}><option value="monthly">Monthly</option><option value="annual">Annual (paid monthly ÷ 12)</option></select></label>
                : <span className={styles.cell} />}
              <span className={`${styles.amt} flash`} key={`${item.enabled}-${amountOf.get(item.code) ?? ""}`}>{item.enabled && amountOf.has(item.code) ? <>{money(amountOf.get(item.code)!)}<small>/ month · {money(Number(amountOf.get(item.code)) * 12)} / year</small></> : item.enabled ? "" : <small>Not used</small>}</span>
              <div className={styles.ctl}>
                <button type="button" aria-label="Move up" disabled={index === 0} className={`ibtn ${styles.icon}`} onClick={() => move(index, -1)}><HvIcon name="arrowup" /></button>
                <button type="button" aria-label="Move down" disabled={index === rows.length - 1} className={`ibtn ${styles.icon}`} onClick={() => move(index, 1)}><HvIcon name="down" /></button>
                <button type="button" aria-label={`Remove ${item.name || "component"}`} className={`ibtn ${styles.icon}`} onClick={() => setRows(items => items.filter(other => other.key !== item.key))}><HvIcon name="trash" /></button>
              </div>
            </div>
            <details className={styles.more}><summary>More settings (tax, PF, ESI, gratuity, CTC, limits, rounding)</summary><div className={styles.moreGrid}>
              <label>Taxable<select className="input" value={item.taxable ?? "yes"} onChange={e => update(item.key, { taxable: e.target.value as Settings["taxable"] })}><option value="yes">Yes</option><option value="no">No</option><option value="partial">Partly</option></select></label>
              {(["pf", "esi", "gratuity"] as const).map(flag => <label key={flag}>{flag === "pf" ? "Counts for PF" : flag === "esi" ? "Counts for ESI" : "Counts for gratuity"}<select className="input" value={item[flag] ?? (flag === "esi" ? "yes" : "conditional")} onChange={e => update(item.key, { [flag]: e.target.value as Flag })}><option value="yes">Yes</option><option value="no">No</option><option value="conditional">Follow wage definition</option></select></label>)}
              <label>Rounding<select className="input" value={item.rounding ?? "none"} onChange={e => update(item.key, { rounding: e.target.value as Settings["rounding"] })}><option value="none">Paise</option><option value="rupee">Nearest rupee</option><option value="half">Nearest 0.50</option></select></label>
              <label>Minimum (₹)<input className="input" type="number" min="0" value={item.min_amount ?? ""} onChange={e => update(item.key, { min_amount: e.target.value || null })} /></label>
              <label>Maximum (₹)<input className="input" type="number" min="0" value={item.max_amount ?? ""} onChange={e => update(item.key, { max_amount: e.target.value || null })} /></label>
              {item.kind === "earning" && <label className={styles.checkCell}><input type="checkbox" className="chk" checked={item.in_gross ?? true} onChange={e => update(item.key, { in_gross: e.target.checked })} />Included in gross</label>}
              {(item.kind === "employer" || item.kind === "benefit") && <label className={styles.checkCell}><input type="checkbox" className="chk" checked={item.in_ctc ?? true} onChange={e => update(item.key, { in_ctc: e.target.checked })} />Included in CTC</label>}
              <p className={styles.formulaUsed}>Formula used: <code>{formulaOf(rows, index) || "—"}</code></p>
            </div></details>
          </div>;
        })}
        <div className={styles.compFoot}>
          <button className="btn sm" type="button" disabled={rows.length >= 40} onClick={() => setRows(items => [...items, row("", "", "earning", "fixed", "0")])}><HvIcon name="plus" /> Add component</button>
        </div>

        {problems.length > 0 && <ul role="alert" className={styles.problems}>{problems.map((item, index) => <li key={index}>• {item.text}</li>)}</ul>}
        <div className={styles.saveRow}>
          <div className="f"><label htmlFor="ss-reason">Change reason</label><input id="ss-reason" className="input" maxLength={1000} value={reason} onChange={e => setReason(e.target.value)} placeholder="Why are you creating this structure or version?" /></div>
          {(!name || !code || !effective || reason.trim().length < 3) && <span className={styles.saveHint}>To save, enter the structure name, code, effective date and a reason.</span>}
          <button className="btn primary" type="button" disabled={busy || !name || !code || !effective || reason.trim().length < 3 || problems.length > 0} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save structure"}</button>
        </div>
      </fieldset>
    </section>

    {preview && <section className="card flush" aria-label="Monthly and annual breakdown">
      <div className="ch"><h3>Monthly and annual breakdown</h3></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table className="bt"><thead><tr><th>Component</th><th>Monthly</th><th>Annual</th></tr></thead>
          <tbody>
            {tableRows(section("earning"))}
            {totalRow("Gross fixed salary", preview.gross, preview.annual_gross)}
            {tableRows(section("employer"))}
            {tableRows(section("benefit"))}
            {totalRow("Total fixed CTC", preview.monthly_fixed, preview.annual_fixed)}
            {section("variable").length ? tableRows(section("variable"), "*") : <tr><td>Variable CTC <span className={styles.star}>*</span></td><td>{money(preview.monthly_variable)}</td><td>{money(preview.annual_variable)}</td></tr>}
            {totalRow("Total CTC", preview.monthly_ctc, preview.annual_ctc)}
            {section("deduction").length > 0 && <>{tableRows(section("deduction"))}{totalRow("Estimated net take-home", preview.net_take_home, String(Number(preview.net_take_home) * 12))}</>}
            {section("reimbursement").length > 0 && tableRows(section("reimbursement"))}
          </tbody></table>
      </div>
      <div className={styles.notes}>
        <p>* Variable pay is for reference; it is paid only when earned. {preview.notice}</p>
        {preview.variable_difference && <p className={styles.warn}>The variable components add up to {money(Number(preview.annual_variable) - Number(preview.variable_difference))} a year, not the Variable CTC of {money(preview.annual_variable)}. Adjust their percentages.</p>}
        {preview.fixed_difference && Math.abs(Number(preview.fixed_difference)) >= 1 && <p>Rounding difference from Fixed CTC: {money(preview.fixed_difference)} a year.</p>}
      </div>
    </section>}
  </div>;
}

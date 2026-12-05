"use client";

// Tax declarations. Markup follows the approved prototype (new screens/tax-declarations.html); regime choice,
// investments, proofs, Finance review and API calls are unchanged.
import { useCallback, useEffect, useState } from "react";
import { hasRole, type RoleCarrier } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, Notice } from "@/features/hr-operations/hv-kit";
import css from "./tax.module.css";

type Section = { code: string; label: string; limit: number | null };
type Item = { id: string; section: string; description: string; declared: string; approved?: string | null; proof_document_id?: string | null };
type Declaration = { id: string; financial_year: string; regime: string; items: Item[]; status: string; version: number; review_note: string | null;
  totals: Record<string, string>; over_limit: Record<string, string>; employee?: { code: string; name: string } };

const statusChip: Record<string, string> = { draft: "grey", submitted: "blue", verified: "green" };
const inr = (value: string | number | null | undefined) => value == null || value === "" ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value));
const statusText: Record<string, string> = { draft: "Draft", submitted: "Submitted — with Finance", verified: "Verified by Finance" };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/v1/tax-declarations${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The declaration could not be saved. Check the amounts and try again.");
  return value as T;
}

function MyDeclaration({ sections, year }: { sections: Section[]; year: string }) {
  const [declaration, setDeclaration] = useState<Declaration | null>(null);
  const [regime, setRegime] = useState("new");
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false), [loaded, setLoaded] = useState(false);
  const adopt = (value: Declaration | undefined) => { setDeclaration(value ?? null); setRegime(value?.regime ?? "new"); setItems(value?.items ?? []); };
  useEffect(() => {
    let active = true;
    api<Declaration[]>("/mine").then(rows => { if (active) { adopt(rows.find(row => row.financial_year === year)); setLoaded(true); } })
      .catch(e => { if (active) { setError((e as Error).message); setLoaded(true); } });
    return () => { active = false; };
  }, [year]);
  const locked = declaration?.status === "submitted" || declaration?.status === "verified";
  async function uploadProof(index: number, file: File) {
    setBusy(true); setError("");
    try {
      const form = new FormData(); form.append("file", file);
      const response = await fetch("/api/v1/documents?domain=hrms", { method: "POST", body: form });
      if (!response.ok) throw new Error("The proof could not be uploaded.");
      const document = await response.json();
      setItems(current => current.map((item, i) => i === index ? { ...item, proof_document_id: document.id } : item));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function save(submit: boolean) {
    setBusy(true); setError(""); setNotice("");
    try {
      let saved = await api<Declaration>("/mine", "PUT", { financial_year: year, regime, expected_version: declaration?.version,
        items: items.map(item => ({ id: item.id, section: item.section, description: item.description, declared: item.declared || "0", proof_document_id: item.proof_document_id || null })) });
      if (submit) saved = await api<Declaration>(`/mine/${saved.id}/submit`, "POST");
      adopt(saved); setNotice(submit ? "Submitted to Finance for verification." : "Draft saved.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (!loaded) return <Empty icon="clock">Loading your declaration…</Empty>;
  const status = declaration?.status ?? "draft";
  return <section className="card" aria-label="My tax declaration">
    <div className="ch"><h3>My declaration · FY {year}</h3>
      <div className="r"><span className={`chip dot ${statusChip[status] ?? ""}`}>{statusText[status] ?? declaration?.status}</span></div></div>
    <div className={css.stack}>
      {declaration?.review_note && <div className="info amber"><HvIcon name="msg" />Finance: {declaration.review_note}</div>}
      <Notice error={error} notice={notice} />
      <fieldset disabled={locked || busy} className={css.fieldset}>
        <div role="radiogroup" aria-label="Tax regime"><span className={css.lbl}>Tax regime</span>
          <div className={`regime ${css.regimeBox}`}>{[["new", "New regime (fewer deductions, lower rates)"], ["old", "Old regime (claim deductions)"]].map(([value, label]) =>
            <span key={value} style={{ display: "contents" }}><input id={`regime-${value}`} type="radio" name="regime" checked={regime === value} onChange={() => setRegime(value)} /><label htmlFor={`regime-${value}`}>{label}</label></span>)}</div></div>
        {regime === "new" && <p className={css.hint}>Under the new regime most investment deductions do not apply. You can still record them for reference.</p>}
        <p className="sect">Investments</p>
        {items.length > 0 && <div className={css.invHead} aria-hidden="true"><span>Section</span><span>Description</span><span>Amount (₹)</span><span>Proof</span><span /></div>}
        {!items.length ? <Empty icon="file">No investments declared yet.{locked ? "" : " Use “Add investment” to add one."}</Empty> : <div className={css.invList}>{items.map((item, index) => {
          const section = sections.find(s => s.code === item.section);
          return <div key={item.id || index} className={`inv ${css.invRow}`}>
            <label className={css.cell}><span className={css.cellLabel}>Section</span><select className="input" value={item.section} onChange={e => setItems(c => c.map((x, i) => i === index ? { ...x, section: e.target.value } : x))}>
              {sections.map(s => <option key={s.code} value={s.code}>{s.code}</option>)}</select><span className={css.cellHint}>{section?.label}{section?.limit ? ` · limit ${inr(section.limit)}` : ""}</span></label>
            <label className={css.cell}><span className={css.cellLabel}>Description</span><input className="input" value={item.description} maxLength={300} onChange={e => setItems(c => c.map((x, i) => i === index ? { ...x, description: e.target.value } : x))} /></label>
            <label className={css.cell}><span className={css.cellLabel}>Amount (₹)</span><input className="input" type="number" min={0} step="1" value={item.declared} onChange={e => setItems(c => c.map((x, i) => i === index ? { ...x, declared: e.target.value } : x))} />
              {item.approved != null && <span className={css.cellOk}>Approved {inr(item.approved)}</span>}</label>
            <div>
              {item.proof_document_id ? <span className="chip green" style={{ justifyContent: "center" }}>Proof attached</span> : <label className={`btn sm ${css.attach}`}><HvIcon name="upload" />Attach proof<input type="file" accept=".pdf,.png,.jpg,.jpeg" className={css.sr} onChange={e => { const file = e.target.files?.[0]; if (file) void uploadProof(index, file); }} /></label>}
            </div>
            <div>{!locked && <button type="button" className={`ibtn ${css.del}`} aria-label="Remove" title="Remove" onClick={() => setItems(c => c.filter((_, i) => i !== index))}><HvIcon name="trash" /></button>}</div>
          </div>;
        })}</div>}
        {declaration && Object.keys(declaration.over_limit).length > 0 && <div className="info amber"><HvIcon name="alert" />Over the guidance limit: {Object.entries(declaration.over_limit).map(([code, total]) => `${code} ${inr(total)}`).join(", ")}. Only the allowed amount is likely to count.</div>}
        {!locked && <div className={css.foot}>
          <button type="button" className="btn sm" onClick={() => setItems(c => [...c, { id: "", section: "80C", description: "", declared: "" }])}><HvIcon name="plus" /> Add investment</button>
          <span className={css.spacer} />
          <button type="button" className="btn" onClick={() => void save(false)}>Save draft</button>
          <button type="button" className="btn primary" disabled={items.some(item => item.description.trim().length < 2)} onClick={() => void save(true)}><HvIcon name="send" /> Submit to Finance</button></div>}
      </fieldset>
    </div>
  </section>;
}

function FinanceReview({ year }: { year: string }) {
  const [rows, setRows] = useState<Declaration[] | null>(null);
  const [approved, setApproved] = useState<Record<string, string>>({});
  const [note, setNote] = useState<Record<string, string>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Declaration[]>(`?financial_year=${year}`), [year]);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } }); return () => { active = false; }; }, [load]);
  async function decide(row: Declaration, action: "verify" | "return") {
    setBusy(true); setError(""); setNotice("");
    try {
      const amounts = Object.fromEntries(row.items.filter(item => approved[item.id] !== undefined && approved[item.id] !== "").map(item => [item.id, approved[item.id]]));
      await api(`/${row.id}/review`, "POST", { action, approved: amounts, note: note[row.id] ?? "", expected_version: row.version });
      setNotice(action === "verify" ? "Declaration verified." : "Returned to the employee."); setRows(await load());
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (rows === null) return <Empty icon="clock">Loading declarations…</Empty>;
  return <section className="card" aria-label="Finance review">
    <div className="ch"><h3>Finance review · FY {year}</h3>{rows.length > 0 && <div className="r"><span className="tag">{rows.length} declaration{rows.length === 1 ? "" : "s"}</span></div>}</div>
    <div className={css.stack}>
      <Notice error={error} notice={notice} />
      {!rows.length ? <Empty icon="inbox">No submitted declarations.</Empty> : <div className={css.review}>{rows.map(row => <article key={row.id} className={`fr ${css.fr}`}>
        <div className={css.frHead}><b>{row.employee?.name} ({row.employee?.code})</b><span className="tag">{row.regime === "old" ? "Old" : "New"} regime</span><span className={`chip dot ${statusChip[row.status] ?? ""}`}>{statusText[row.status] ?? row.status}</span></div>
        <div className={`tw ${css.twBox}`}><table><thead><tr><th>Section</th><th>Description</th><th>Declared</th><th>Approved</th><th>Proof</th></tr></thead>
          <tbody>{row.items.map(item => <tr key={item.id}><td>{item.section}</td><td>{item.description}</td><td>{inr(item.declared)}</td>
            <td>{row.status === "submitted" ? <input className={`input ${css.cellInput}`} type="number" min={0} max={Number(item.declared)} placeholder={item.declared} aria-label={`Approved amount for ${item.description}`} value={approved[item.id] ?? ""} onChange={e => setApproved(c => ({ ...c, [item.id]: e.target.value }))} /> : inr(item.approved)}</td>
            <td>{item.proof_document_id ? <a className="more" href={`/api/v1/tax-declarations/${row.id}/proofs/${item.proof_document_id}`}>Open</a> : "—"}</td></tr>)}</tbody></table></div>
        {row.status === "submitted" && <div className={css.decide}>
          <div className="f"><label htmlFor={`tax-note-${row.id}`}>Note (required to return)</label><input id={`tax-note-${row.id}`} className="input" value={note[row.id] ?? ""} onChange={e => setNote(c => ({ ...c, [row.id]: e.target.value }))} maxLength={2000} /></div>
          <button type="button" disabled={busy} className="btn ok" onClick={() => void decide(row, "verify")}>Verify</button>
          <button type="button" disabled={busy || (note[row.id] ?? "").trim().length < 3} className="btn no" onClick={() => void decide(row, "return")}>Return</button>
        </div>}
      </article>)}</div>}
    </div>
  </section>;
}

export function TaxDeclarations() {
  const [actor, setActor] = useState<RoleCarrier | null>(null);
  const [sections, setSections] = useState<Section[]>([]), [year, setYear] = useState("");
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null), api<{ financial_year: string; sections: Section[] }>("/sections")])
      .then(([me, info]) => { if (active) { setActor(me); setSections(info.sections); setYear(info.financial_year); } }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  if (!year) return <div className="hv" data-page="tax-declarations"><Empty icon="clock">Loading…</Empty></div>;
  // The prototype puts the two cards side by side; here each is full width so neither is left half empty
  // when only one role applies or their heights differ.
  return <div className="hv" data-page="tax-declarations">
    <div className="ph"><div><h1>Tax declarations</h1>
      <p>Choose your income-tax regime and declare investments with proofs. Finance verifies them before payroll uses them for TDS.</p></div></div>
    {hasRole(actor, "employee") && <MyDeclaration sections={sections} year={year} />}
    {hasRole(actor, "finance", "admin") && <FinanceReview year={year} />}
  </div>;
}

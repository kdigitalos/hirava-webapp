"use client";

// Reimbursements & Claims. Markup follows the approved prototype (new screens/claims.html); props, API calls,
// permissions and every action are unchanged. Also embedded by the employee self-service claims pages.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { hasRole } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvTabs, Notice, kit } from "@/features/hr-operations/hv-kit";
import cs from "./claims.module.css";

type Claim = { id: string; requester_id: string; requester_name?: string; category: string; expense_type: string; expense_date: string;
  amount: string; currency: string; description: string; receipt_id: string | null; status: string;
  decision_reason: string | null; manager_name?: string | null; manager_reason?: string | null; payment_reference?: string | null; version: number };
export const claimStatus: Record<string, string> = { draft: "Draft", pending_manager: "Waiting for manager", pending: "Waiting for Finance / HR",
  approved: "Approved — awaiting payment", paid: "Paid", rejected: "Rejected" };
type Actor = { id: string; role: string; roles?: string[] };
const claimTone: Record<string, string> = { draft: "grey", pending_manager: "amber", pending: "amber", approved: "blue", paid: "green", rejected: "red" };
async function api<T>(path: string, body?: unknown, method = "GET"): Promise<T> {
  const res = await fetch(`/api/v1${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined });
  const value = await res.json();
  if (!res.ok) throw new Error(typeof value.detail === "string" ? value.detail : "Check the claim fields and try again.");
  return value;
}

export default function ClaimsWorkspace({ initialScope = "mine" }: { initialScope?: "mine" | "review" }) {
  const [actor, setActor] = useState<Actor>();
  const [claims, setClaims] = useState<Claim[]>([]);
  const [scope, setScope] = useState<string>(initialScope);
  const [tab, setTab] = useState("My Claims");
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<Claim | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reason, setReason] = useState("");
  const [reference, setReference] = useState("");
  const [receipt, setReceipt] = useState<string | null>(null);
  const canReview = hasRole(actor, "hr", "admin", "finance");
  const canPay = hasRole(actor, "finance", "admin");
  // Logins without an employee record (for example a finance-only account) only review claims.
  const reviewOnly = Boolean(actor) && !hasRole(actor, "employee") && canReview;
  const load = useCallback(async () => {
    try { setClaims(await api<Claim[]>(`/hrms/claims?scope=${scope}&offset=${offset}&limit=50`)); }
    catch (e) { setError((e as Error).message); }
  }, [scope, offset]);
  useEffect(() => { void api<Actor>("/auth/me").then(setActor).catch(e => setError(e.message)); }, []);
  useEffect(() => {
    let cancelled = false;
    void api<Claim[]>(`/hrms/claims?scope=${scope}&offset=${offset}&limit=50`)
      .then(rows => { if (!cancelled) setClaims(rows); })
      .catch(error => { if (!cancelled) setError(error.message); });
    return () => { cancelled = true; };
  }, [scope, offset]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = new FormData(event.currentTarget);
    try {
      let receiptId = receipt;
      const file = form.get("receipt") as File;
      if (file?.size) {
        const upload = new FormData(); upload.append("file", file);
        const response = await fetch("/api/v1/documents?domain=hrms", { method: "POST", body: upload });
        if (!response.ok) throw new Error("Receipt upload failed. Your claim was not submitted.");
        receiptId = (await response.json()).id; setReceipt(receiptId);
      }
      const body = { category: form.get("category"), expense_type: form.get("expense_type"), expense_date: form.get("expense_date"),
        amount: form.get("amount"), currency: form.get("currency"), description: form.get("description"), receipt_id: receiptId,
        ...(selected ? { expected_version: selected.version } : {}) };
      await api<Claim>(`/hrms/claims${selected ? `/${selected.id}` : ""}`, body, selected ? "PATCH" : "POST");
      setSelected(null); setReceipt(null); setTab("My Claims"); setScope("mine"); setNotice("Draft saved. Submit it when it is ready for review."); await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  async function action(claim: Claim, command: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      await api(`/hrms/claims/${claim.id}/actions`, { action: command, expected_version: claim.version, reason, payment_reference: reference }, "POST");
      setReason(""); setReference(""); setNotice(command === "pay" ? "Payment recorded." : "Claim updated."); await load();
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  const tabs = reviewOnly ? ["My Claims", "Policy & Limits"] : ["New Claims", "My Claims", "Policy & Limits"];
  return <div className="hv" data-page="claims">
    <div className="ph"><div>
      <h1>Reimbursements &amp; Claims</h1>
      <p>Save an expense draft, attach a receipt and submit it. Your reporting manager approves it first, then Finance or HR, and Finance records the payment.</p>
    </div></div>
    <div className={`card ${cs.flowCard}`}>
      <ol className={`flow ${cs.flowList}`} aria-label="Claim approval steps">
        {["Save draft", "Reporting manager", "Finance or HR", "Finance records payment"].map((label, index) => <li key={label}>
          {index > 0 && <span className="line" aria-hidden />}
          <span className="s"><i>{index + 1}</i>{label}</span>
        </li>)}
      </ol>
    </div>
    <HvTabs label="Claim sections" items={tabs.map(name => [name, reviewOnly && name === "My Claims" ? "Claims to review" : name] as const)} value={tab} disabled={busy}
      onChange={name => { setTab(name); setError(""); if(name === "New Claims") { setSelected(null); setReceipt(null); } }} />
    <Notice error={error} notice={notice} />
    {tab === "Policy & Limits" && <section className="card"><Empty icon="help">No reimbursement limits are configured in this workflow. Confirm the applicable company policy with HR before submitting an expense; no automatic eligibility or payment is implied.</Empty></section>}
    {tab === "New Claims" && <form key={selected?.id ?? "new"} onSubmit={save} className="card">
      <div className="ch"><h3>{selected ? "Edit draft" : "New expense draft"}</h3><p>Fields marked * are required.</p></div>
      <fieldset disabled={busy} className={`form three ${kit.fieldset}`}>
        <legend className={kit.sr}>{selected ? "Edit draft" : "New expense draft"}</legend>
        <div className="f"><label htmlFor="claim-category">Category <i>*</i></label><select id="claim-category" className="input" name="category" defaultValue={selected?.category ?? "Travel & Transportation"}>{["Travel & Transportation", "Meals & Entertainment", "Office Supplies", "Training & Development", "Medical", "Other"].map(x => <option key={x}>{x}</option>)}</select></div>
        <div className="f"><label htmlFor="claim-type">Expense type <i>*</i></label><input id="claim-type" className="input" name="expense_type" required maxLength={150} defaultValue={selected?.expense_type} /></div>
        <div className="f"><label htmlFor="claim-date">Expense date <i>*</i></label><input id="claim-date" className="input" type="date" name="expense_date" required defaultValue={selected?.expense_date} /></div>
        <div className="f"><label htmlFor="claim-amount">Amount <i>*</i></label><input id="claim-amount" className="input" type="number" name="amount" required min="0.01" step="0.01" defaultValue={selected?.amount} /></div>
        <div className="f"><label htmlFor="claim-currency">Currency (3-letter code) <i>*</i></label><input id="claim-currency" className="input" name="currency" required pattern="[A-Z]{3}" maxLength={3} defaultValue={selected?.currency ?? "INR"} /></div>
        <div className="f"><label htmlFor="claim-receipt">Receipt (optional)</label><div className={`file ${cs.fileBox}`}><span className="fi"><HvIcon name="upload" /></span><input id="claim-receipt" className={cs.fileInput} type="file" name="receipt" /></div></div>
        <div className="f full"><label htmlFor="claim-desc">Description <i>*</i></label><textarea id="claim-desc" name="description" required minLength={3} maxLength={5000} defaultValue={selected?.description} /></div>
        <div className={kit.formEnd}>
          {receipt && <span className={`chip green ${cs.attached}`}><HvIcon name="link" />Receipt attached. <button type="button" className={cs.linkBtn} onClick={() => setReceipt(null)}>Remove from claim</button></span>}
          <button className="btn primary">Save draft</button>
        </div>
      </fieldset>
    </form>}
    {tab === "My Claims" && <section className="card">
      <div className="ch"><h3>{reviewOnly ? "Claims to review" : "Claims"}</h3>
        {canReview && !reviewOnly && <div className="r"><label className={cs.show}>Show<select className="input" value={scope} onChange={e => { setScope(e.target.value); setOffset(0); }}><option value="mine">My claims</option><option value="review">Finance / HR review</option></select></label></div>}
      </div>
      {scope === "review" && <div className={`review-in ${cs.reviewIn} ${canPay ? "" : cs.reviewOne}`} style={{ marginBottom: 14 }}>
        <div className="f"><label htmlFor="claim-reason">Review reason <span className="hint">(needed to reject)</span></label><input id="claim-reason" className="input" value={reason} onChange={e => setReason(e.target.value)} maxLength={2000} /></div>
        {canPay && <div className="f"><label htmlFor="claim-ref">Payment reference (for Mark paid)</label><input id="claim-ref" className="input" value={reference} onChange={e => setReference(e.target.value)} maxLength={100} placeholder="e.g. NEFT or UTR number" /></div>}
      </div>}
      {!claims.length && <Empty icon="receipt">No claims found.</Empty>}
      <div>{claims.map(claim => <article key={claim.id} className={`claim ${cs.claim}`}>
        <span className={`sq ${claim.status === "paid" ? cs.sqGreen : claim.status === "rejected" ? cs.sqRed : ""}`}><HvIcon name={claim.status === "paid" ? "check" : "receipt"} /></span>
        <div>
          <h4>{claim.expense_type} — {claim.currency} {claim.amount}</h4>
          <div className="meta">{claim.category} · {claim.expense_date} · <span className={`chip dot ${claimTone[claim.status] ?? "grey"}`}>{claimStatus[claim.status] ?? claim.status}</span></div>
          <p className={cs.desc}>{claim.description}</p>
          <div className="lines">
            {scope === "review" && <span><b>Requested by:</b> {claim.requester_name ?? "Name unavailable"}</span>}
            {claim.manager_reason && <span><b>Manager{claim.manager_name ? ` (${claim.manager_name})` : ""}:</b> {claim.manager_reason}</span>}
            {claim.decision_reason && <span><b>Review:</b> {claim.decision_reason}</span>}
            {claim.payment_reference && <span><b>Paid</b> · reference {claim.payment_reference}</span>}
            {claim.receipt_id && <a className="more" href={`/api/v1/documents/${claim.receipt_id}`}><HvIcon name="download" />Download receipt</a>}
          </div>
        </div>
        <div className="btns">
          {claim.requester_id === actor?.id && claim.status === "draft" && <><button className="btn sm" disabled={busy} onClick={() => { setSelected(claim); setReceipt(claim.receipt_id); setTab("New Claims"); }}>Edit draft</button><button className="btn sm primary" disabled={busy} onClick={() => void action(claim, "submit")}>Submit</button></>}
          {claim.requester_id === actor?.id && ["pending", "pending_manager"].includes(claim.status) && <button className="btn sm" disabled={busy} onClick={() => void action(claim, "withdraw")}>Withdraw to draft</button>}
          {canPay && scope === "review" && claim.requester_id !== actor?.id && claim.status === "approved" && <button className="btn sm" disabled={busy || reference.trim().length < 3} onClick={() => void action(claim, "pay")}>Mark paid</button>}
          {canReview && scope === "review" && claim.requester_id !== actor?.id && (claim.status === "pending" || (claim.status === "pending_manager" && hasRole(actor, "hr", "admin"))) && ["approve", "reject"].map(command => <button key={command} className={`btn sm ${command === "approve" ? "ok" : "no"}`} disabled={busy || (command === "reject" && reason.trim().length < 3)} title={command === "reject" ? "Enter a reason to reject" : undefined} onClick={() => void action(claim, command)}>{command === "approve" ? "Approve" : "Reject"}</button>)}
        </div>
      </article>)}</div>
      <div className={`pager ${cs.pager}`}><button className="btn sm" disabled={offset === 0 || busy} onClick={() => setOffset(Math.max(0, offset-50))}>Previous</button><button className="btn sm" disabled={claims.length < 50 || busy} onClick={() => setOffset(offset+50)}>Next</button></div>
    </section>}
  </div>;
}

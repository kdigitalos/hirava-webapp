"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { hasRole, type RoleCarrier } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";

export type CandidateOffer = { id: string; status: string; designation: string; department: string | null; annual_ctc: string; currency: string;
  joining_date: string; terms: string | null; created_by: string; employee_id: string | null; response: { signed_name?: string; note?: string; withdrawn_reason?: string } | null };

const labels: Record<string, string> = { draft: "Draft — needs approval", approved: "Approved — ready to send", sent: "Sent — waiting for the candidate",
  accepted: "Accepted by the candidate", declined: "Declined by the candidate", withdrawn: "Withdrawn", hired: "Hired" };
const tone: Record<string, string> = { draft: "amber", approved: "blue", sent: "blue", accepted: "green", declined: "red", withdrawn: "grey", hired: "green" };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/v1/rms/candidate-offers${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The offer could not be updated. Check the details and try again.");
  return value as T;
}
const money = (amount: string, currency: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));

/** Offer for a Selected candidate: create, approve, send a private link, then convert the accepted offer into an employee. */
export function OfferPanel({ candidateId, stage, onChanged }: { candidateId: number; stage: string; onChanged: () => void }) {
  const [actor, setActor] = useState<RoleCarrier & { id?: string } | null>(null);
  const [offers, setOffers] = useState<CandidateOffer[] | null>(null);
  const [link, setLink] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<CandidateOffer[]>(`?candidate_id=${candidateId}`), [candidateId]);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/auth/me", { cache: "no-store" }).then(response => response.ok ? response.json() : null).then(value => { if (active) setActor(value); }).catch(() => undefined);
    load().then(value => { if (active) setOffers(value); }).catch(e => { if (active) { setError((e as Error).message); setOffers([]); } });
    return () => { active = false; };
  }, [load]);
  async function run(action: () => Promise<{ response_path?: string } | unknown>, message: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await action() as { response_path?: string };
      if (result?.response_path) setLink(`${window.location.origin}${result.response_path}`);
      setNotice(message); setOffers(await load()); onChanged();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(() => api("", "POST", { candidate_id: candidateId, designation: data.get("designation"), department: data.get("department") || "",
      annual_ctc: data.get("annual_ctc"), currency: data.get("currency"), joining_date: data.get("joining_date"), terms: data.get("terms") || "" }),
      "Offer drafted. HR or Finance must approve it before it is sent.");
  }
  const current = offers?.find(offer => !["withdrawn", "declined"].includes(offer.status));
  const canWrite = hasRole(actor, "admin", "recruiter");
  const canApprove = hasRole(actor, "admin", "hr", "finance") && current && (current.created_by !== actor?.id || hasRole(actor, "admin"));
  const canHire = hasRole(actor, "admin", "hr");
  if (offers === null) return <div className="empty"><HvIcon name="clock" />Loading offer…</div>;
  if (!current && stage !== "Selected") {
    const canSelect = hasRole(actor, "admin", "hr", "recruiter") && !["Rejected", "Offered", "Hired"].includes(stage);
    // Selecting here is the same stage move as on the pipeline board, so recruiters need not leave the profile.
    const select = () => run(async () => {
      const response = await fetch(`/api/candidate?id=${candidateId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "Selected" }) });
      if (!response.ok) throw new Error("The candidate could not be moved to Selected.");
      return {};
    }, "Candidate moved to Selected. You can now prepare the offer.");
    return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div className="info"><HvIcon name="brief" /><p>Move the candidate to <strong>Selected</strong> to prepare an offer.{offers.length ? ` Previous offer: ${labels[offers[0]!.status] ?? offers[0]!.status}.` : ""}</p></div>
      {canSelect && <button data-ui="button" type="button" disabled={busy} className="btn primary sm" style={{ alignSelf: "flex-start" }} onClick={() => void select()}>Mark as Selected</button>}
      {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    </div>;
  }
  const today = new Date().toISOString().slice(0, 10);
  return <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {!current ? canWrite ? <form onSubmit={create} className="form three">
      <div className="f"><label htmlFor="offer-designation">Designation <i>*</i></label><input id="offer-designation" className="input" name="designation" required minLength={2} maxLength={200} /></div>
      <div className="f"><label htmlFor="offer-department">Department</label><input id="offer-department" className="input" name="department" maxLength={200} /></div>
      <div className="f"><label htmlFor="offer-ctc">Annual CTC <i>*</i></label><input id="offer-ctc" className="input" name="annual_ctc" type="number" required min="1" step="0.01" /></div>
      <div className="f"><label htmlFor="offer-currency">Currency <i>*</i></label><input id="offer-currency" className="input" name="currency" required defaultValue="INR" pattern="[A-Z]{3}" maxLength={3} /></div>
      <div className="f"><label htmlFor="offer-joining">Joining date <i>*</i></label><input id="offer-joining" className="input" name="joining_date" type="date" required min={today} /></div>
      <div className="f full"><label htmlFor="offer-terms">Additional terms (optional)</label><textarea id="offer-terms" name="terms" maxLength={10000} rows={2} style={{ minHeight: 60 }} /></div>
      <div className="full" style={{ textAlign: "right" }}><button disabled={busy} className="btn primary">Draft offer</button></div>
    </form> : <div className="empty"><HvIcon name="brief" />A recruiter can prepare the offer for this candidate.</div>
    : <>
      <div className="ostat"><span className={`chip dot ${tone[current.status] ?? ""}`}>{labels[current.status] ?? current.status}</span></div>
      <div className="kv2">
        <div><small>Designation</small><b>{current.designation}{current.department ? ` · ${current.department}` : ""}</b></div>
        <div><small>Annual CTC</small><b>{money(current.annual_ctc, current.currency)} per year</b></div>
        <div><small>Joining</small><b>{new Date(`${current.joining_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</b></div>
        {current.response?.signed_name && <div><small>Signed by</small><b>{current.response.signed_name}{current.response.note ? ` — “${current.response.note}”` : ""}</b></div>}
      </div>
      {link && <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        <p style={{ fontSize: 12, fontWeight: 600 }}>Private offer link (valid 14 days)</p>
        <div className="linkbox"><input className="input" readOnly value={link} aria-label="Private offer link" onFocus={e => e.currentTarget.select()} />
          <button type="button" className="btn sm" onClick={() => void navigator.clipboard.writeText(link).then(() => setNotice("Link copied. Share it with the candidate."))}><HvIcon name="copy" />Copy link</button></div>
        <small style={{ color: "var(--muted)", fontSize: 11 }}>Email sending is not set up yet, so share this link with the candidate yourself. It is shown only now.</small></div>}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
        {current.status === "draft" && canApprove && <button type="button" disabled={busy} className="btn sm primary" onClick={() => void run(() => api(`/${current.id}/approve`, "POST"), "Offer approved.")}>Approve offer</button>}
        {current.status === "draft" && !canApprove && <p style={{ fontSize: 12, color: "var(--muted)" }}>Waiting for a different HR or Finance user to approve.</p>}
        {["approved", "sent"].includes(current.status) && canWrite && <button type="button" disabled={busy} className="btn sm primary" onClick={() => void run(() => api(`/${current.id}/send`, "POST"), current.status === "sent" ? "A new link was created; the old link no longer works." : "Offer sent. Share the link with the candidate.")}><HvIcon name="send" />{current.status === "sent" ? "Create new link" : "Send offer"}</button>}
        {current.status !== "draft" && <a className="btn sm" href={`/api/v1/rms/candidate-offers/${current.id}/letter`}><HvIcon name="download" />Offer letter (PDF)</a>}
        {["draft", "approved", "sent"].includes(current.status) && canWrite && <button type="button" disabled={busy} className="btn sm no" onClick={() => {
          const reason = window.prompt("Why is this offer being withdrawn?");
          if (reason && reason.trim().length >= 3) void run(() => api(`/${current.id}/withdraw`, "POST", { reason }), "Offer withdrawn; the candidate is back to Selected.");
        }}>Withdraw</button>}
      </div>
      {current.status === "accepted" && canHire && <form onSubmit={event => { event.preventDefault(); const code = new FormData(event.currentTarget).get("employee_code");
        void run(() => api(`/${current.id}/hire`, "POST", { employee_code: code }), "Employee record created in HRMS. Invite them from Account Access to give them a login."); }} className="form">
        <div className="info green full"><HvIcon name="check" />The candidate accepted. Create their employee record:</div>
        <div className="f"><label htmlFor="offer-employee-code">Employee code <i>*</i></label><input id="offer-employee-code" className="input" name="employee_code" required maxLength={100} /></div>
        <div style={{ display: "flex", alignItems: "flex-end" }}><button disabled={busy} className="btn primary">Convert to employee</button></div>
      </form>}
      {current.status === "hired" && <div className="info green" style={{ alignItems: "center", flexWrap: "wrap" }}><HvIcon name="check" /><p style={{ flex: 1, minWidth: 200 }}>Hired. The employee record is in HRMS → Employee Management, on probation from the joining date.</p><a className="btn sm" href={`/api/v1/rms/candidate-offers/${current.id}/appointment-letter`}><HvIcon name="download" />Appointment letter (PDF)</a></div>}
    </>}
  </div>;
}

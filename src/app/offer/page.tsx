"use client";

import { useEffect, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { CareersTop } from "../careers/CareersTop";

type Offer = { company: string; candidate_name: string; designation: string; department: string | null; annual_ctc: string; currency: string;
  joining_date: string; terms: string | null; status: string; responded_at: string | null };

const money = (amount: string, currency: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(Number(amount));
const longDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

/** Public offer response page. The private token travels in the URL fragment, so it never reaches server logs. */
export default function OfferResponsePage() {
  const [token, setToken] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = window.location.hash.slice(1);
    let active = true;
    queueMicrotask(() => { if (active) setToken(value); });
    if (!value) return () => { active = false; };
    fetch(`/api/v1/careers/offer-links/${encodeURIComponent(value)}`, { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error(response.status === 410 ? "This offer link has expired. Please contact the recruiter for a new link." : "This offer link is not valid. Please check the link you received.");
        return response.json();
      })
      .then(value => { if (active) setOffer(value); })
      .catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);

  async function respond(accept: boolean, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    const data = new FormData(event.currentTarget);
    if (!accept && !window.confirm("Decline this offer? This cannot be undone.")) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/careers/offer-links/${encodeURIComponent(token)}/respond`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accept, full_name: data.get("full_name"), note: data.get("note") ?? "" }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "Your response could not be saved. Please try again.");
      setOffer(value);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }

  // Markup and classes follow the approved public candidate pages (new screens/apply.html).
  return <div className="hv" data-page="apply"><main>
    <CareersTop link={false} />
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {token === "" && <div role="alert" className="info red"><HvIcon name="alert" />Open the full offer link you received to view your offer.</div>}
    {!offer && !error && token !== "" && <div role="status" className="empty"><HvIcon name="clock" />Loading your offer…</div>}
    {offer && <>
      <section className="card">
        <span className="eyebrow">Offer of employment from {offer.company}</span><h1 style={{ fontSize: 26, letterSpacing: "-.6px", marginTop: 4 }}>{offer.designation}</h1>
        <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, marginTop: 8 }}>Dear {offer.candidate_name}, we are delighted to offer you this position.</p>
        <div className="met" style={{ marginTop: 16 }}>
          <div><small>Annual cost to company</small><b style={{ fontSize: 16 }}>{money(offer.annual_ctc, offer.currency)}</b></div>
          <div><small>Joining date</small><b style={{ fontSize: 16 }}>{longDate(offer.joining_date)}</b></div>
          {offer.department && <div><small>Department</small><b>{offer.department}</b></div>}
        </div>
        {offer.terms && <><p className="sect" style={{ margin: "16px 0 8px" }}>Additional terms</p><p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{offer.terms}</p></>}
        {token && <a className="btn sm" style={{ marginTop: 16 }} href={`/api/v1/careers/offer-links/${encodeURIComponent(token)}/letter`}><HvIcon name="download" />Download offer letter (PDF)</a>}
      </section>
      {offer.status === "sent" ? <form onSubmit={event => void respond(true, event)} className="card">
        <div className="form" style={{ gridTemplateColumns: "1fr" }}>
          <div className="f"><label htmlFor="offer-name">Type your full name to sign <i>*</i></label><input id="offer-name" className="input" name="full_name" required minLength={2} maxLength={200} defaultValue={offer.candidate_name} /></div>
          <div className="f"><label htmlFor="offer-note">Message to the hiring team (optional)</label><textarea id="offer-note" name="note" maxLength={2000} rows={2} style={{ minHeight: 60 }} /></div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14 }}>
          <button disabled={busy} className="btn primary"><HvIcon name="check" />Accept offer</button>
          <button type="button" disabled={busy} className="btn no"
            onClick={event => { const form = event.currentTarget.form; if (form?.reportValidity()) void respond(false, { preventDefault() {}, currentTarget: form } as FormEvent<HTMLFormElement>); }}>Decline</button>
        </div>
      </form> : <div role="status" className={`info ${offer.status === "accepted" || offer.status === "hired" ? "green" : ""}`}><HvIcon name={offer.status === "accepted" || offer.status === "hired" ? "check" : "alert"} />
        {offer.status === "accepted" || offer.status === "hired" ? "Thank you for accepting! The HR team will contact you with joining details." : offer.status === "declined" ? "You declined this offer. Thank you for letting us know." : "This offer is no longer open."}</div>}
    </>}
  </main></div>;
}

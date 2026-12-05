"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./registrations.module.css";

export type Review = { decision: string; note: string; version: number; reviewed_at: string };
export default function ReviewActions({ id, review }: { id: string; review: Review | null }) {
  const router = useRouter();
  const [note, setNote] = useState(review?.note || "");
  const [decision, setDecision] = useState("APPROVED");
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState(false);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving.current) return;
    saving.current = true; setBusy(true); setMessage("");
    try {
      const response = await fetch(`/api/platform/registrations/${encodeURIComponent(id)}/review`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision, note, expected_version: review?.version || 0 }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(typeof body.error === "string" ? body.error : "Review could not be saved. Refresh and try again.");
      setError(false); setMessage(body.message); router.refresh();
    } catch (e) { setError(true); setMessage(e instanceof Error ? e.message : "Unable to save review."); }
    finally { saving.current = false; setBusy(false); }
  }
  const chip = review?.decision === "APPROVED" ? "chip green dot" : review?.decision === "REJECTED" ? "chip red dot" : "chip amber dot";
  return <section className={styles.review}>
    <div className="ch" style={{ marginBottom: 6 }}><h3>Owner review</h3><div className="r"><span className={chip}>{review?.decision === "APPROVED" ? "Approved · awaiting setup" : review?.decision === "REJECTED" ? "Rejected" : "Awaiting review"}</span></div></div>
    {review && <p className={styles.muted}>Last decision: {review.decision.toLowerCase()} · {new Date(review.reviewed_at).toLocaleDateString("en-GB", { timeZone: "UTC" })}{review.note && <><br/>Note: {review.note}</>}</p>}
    <details className={styles.details}><summary>{review ? "Update review decision" : "Review this request"}</summary>
      <form onSubmit={save} className="form" style={{ marginTop: 14 }}>
        <div className="f"><label htmlFor={`decision-${id}`}>Decision</label><select className="input" id={`decision-${id}`} value={decision} onChange={e => setDecision(e.target.value)} disabled={busy}><option value="APPROVED">Approve for company setup</option><option value="REJECTED">Reject request</option><option value="PENDING">Return to pending review</option></select></div>
        <div className="f"><label htmlFor={`note-${id}`}>Internal note{decision === "REJECTED" ? " (required)" : " (optional)"}</label><textarea id={`note-${id}`} value={note} onChange={e => setNote(e.target.value)} maxLength={2000} required={decision === "REJECTED"} rows={3} disabled={busy}/></div>
        <div className="f full" style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}><span className="hint">Approval records your decision. Company login and subscription activation will be a separate setup step.</span><button className="btn primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save decision"}</button></div>
      </form>
    </details>
    {message && <div role={error ? "alert" : "status"} className={error ? "info red" : "info green"} style={{ marginTop: 10 }}>{message}</div>}
  </section>;
}

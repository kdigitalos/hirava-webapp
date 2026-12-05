"use client";

// Team expense claims (manager step). Styled like the claim cards of new screens/claims.html;
// data, API calls and the approve/reject rules are unchanged.
import { useCallback, useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, Notice, kit } from "@/features/hr-operations/hv-kit";
import { claimStatus } from "./ClaimsWorkspace";
import cs from "./claims.module.css";

type TeamClaim = { id: string; requester_name?: string; expense_type: string; category: string; expense_date: string; amount: string; currency: string; description: string; receipt_id: string | null; status: string; version: number };
const tone: Record<string, string> = { draft: "grey", pending_manager: "amber", pending: "amber", approved: "blue", paid: "green", rejected: "red" };

/** Claims from the signed-in manager's direct reports; the manager approves before Finance. */
export function TeamClaims() {
  const [rows, setRows] = useState<TeamClaim[] | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const response = await fetch("/api/v1/hrms/claims?scope=team&limit=100", { cache: "no-store" });
    if (!response.ok) throw new Error("Team claims could not be loaded.");
    return (await response.json()) as TeamClaim[];
  }, []);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setRows(value); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } });
    return () => { active = false; };
  }, [load]);
  async function decide(claim: TeamClaim, action: "approve" | "reject") {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/v1/hrms/claims/${claim.id}/actions`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, expected_version: claim.version, reason: reasons[claim.id] ?? "" }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The claim could not be updated.");
      setNotice(action === "approve" ? "Claim approved and sent to Finance." : "Claim rejected.");
      setRows(await load());
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (rows === null) return <div className="hv" data-page="claims"><Empty icon="clock">Loading team claims…</Empty></div>;
  return <div className="hv" data-page="claims"><section className={`card ${kit.stackGap}`} aria-label="Team expense claims">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Team expense claims</h3>{rows.length > 0 && <span className="chip">{rows.length}</span>}</div>
    <Notice error={error} notice={notice} />
    {!rows.length ? <Empty icon="receipt">No expense claims from your team.</Empty> : <div>{rows.map(claim => <article key={claim.id} className={`claim ${cs.claim}`}>
      <span className="sq"><HvIcon name="receipt" /></span>
      <div>
        <h4>{claim.expense_type} — {claim.currency} {claim.amount}</h4>
        <div className="meta">{claim.requester_name ?? "Employee"} · {claim.category} · {claim.expense_date} · <span className={`chip dot ${tone[claim.status] ?? "grey"}`}>{claimStatus[claim.status] ?? claim.status}</span></div>
        <p className={cs.desc}>{claim.description}</p>
        {claim.receipt_id && <div className="lines"><a className="more" href={`/api/v1/documents/${claim.receipt_id}`}><HvIcon name="download" />Download receipt</a></div>}
        {claim.status === "pending_manager" && <div className={kit.itemActs}>
          <div className={`f ${kit.grow}`}><label htmlFor={`team-claim-${claim.id}`}>Reason <span className="hint">(needed to reject)</span></label><input id={`team-claim-${claim.id}`} value={reasons[claim.id] ?? ""} onChange={e => setReasons(current => ({ ...current, [claim.id]: e.target.value }))} maxLength={2000} className="input" /></div>
          <button type="button" disabled={busy} className="btn ok" onClick={() => void decide(claim, "approve")}>Approve</button>
          <button type="button" disabled={busy || (reasons[claim.id] ?? "").trim().length < 3} className="btn no" onClick={() => void decide(claim, "reject")}>Reject</button>
        </div>}
      </div>
      <span aria-hidden />
    </article>)}</div>}
  </section></div>;
}

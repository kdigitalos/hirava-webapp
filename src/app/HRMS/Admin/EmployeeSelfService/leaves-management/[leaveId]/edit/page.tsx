"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { essBaseFromPathname, joinEssPath } from "@/lib/ess-base";
import { HvIcon } from "@/features/hv/HvIcon";
import { kit } from "@/features/hr-operations/hv-kit";
import type { LeaveRequestApi } from "../../_lib/leave-api";

export default function EditLeaveRequestPage() {
  const { leaveId } = useParams<{ leaveId: string }>();
  const listHref = joinEssPath(essBaseFromPathname(usePathname()), "leaves-management");
  const [row, setRow] = useState<LeaveRequestApi | null>(null);
  const [start, setStart] = useState(""); const [end, setEnd] = useState(""); const [reason, setReason] = useState("");
  const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [saving, setSaving] = useState(false);
  useEffect(() => { let active = true;
    fetch(`/api/leave-requests/${encodeURIComponent(leaveId)}`, { cache: "no-store" }).then(async res => {
      const data = await res.json(); if (!res.ok) throw new Error(data.error || "Could not load request");
      if (active) { setRow(data); setStart(data.startDate.slice(0, 10)); setEnd(data.endDate.slice(0, 10)); setReason(data.reason ?? ""); }
    }).catch(e => { if (active) setError(e.message); }); return () => { active = false; };
  }, [leaveId]);
  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true); setError(""); setMessage("");
    try {
      const res = await fetch(`/api/leave-requests/${encodeURIComponent(leaveId)}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startDate: start, endDate: end, reason }) });
      const data = await res.json(); if (!res.ok) throw new Error(data.error || "Could not save request");
      setRow(data); setMessage("Leave request saved");
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save request"); } finally { setSaving(false); }
  }
  const chip = row?.status === "APPROVED" ? "chip green dot" : row?.status === "REJECTED" ? "chip red dot" : row?.status === "PENDING" ? "chip amber dot" : "chip grey dot";
  const locked = saving || row?.status !== "PENDING";
  return <div className="hv" data-page="self-service">
    <div className="ph">
      <div>
        <Link href={listHref} className="back">← Back to leave management</Link>
        <h1>Edit leave request</h1>
      </div>
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {message && <div role="status" className="info green"><HvIcon name="check" />{message}</div>}
    {!row && !error && <div className="empty"><HvIcon name="clock" />Loading request...</div>}
    {row && <form onSubmit={save} className="card">
      <div className="ch">
        <span className="sq"><HvIcon name="cal" /></span>
        <h3>Leave request</h3>
        <p>Status: <span className={chip}>{row.status}</span>. Only pending requests can be edited.</p>
      </div>
      <fieldset disabled={locked} className="form" style={{ border: 0, padding: 0, margin: 0, opacity: locked ? 0.6 : 1 }}>
        <div className="f"><label htmlFor="leave-edit-start">From</label><input id="leave-edit-start" className="input" aria-label="From date" type="date" required value={start} onChange={e => setStart(e.target.value)} /></div>
        <div className="f"><label htmlFor="leave-edit-end">To</label><input id="leave-edit-end" className="input" aria-label="To date" type="date" required min={start} value={end} onChange={e => setEnd(e.target.value)} /></div>
        <div className="f full"><label htmlFor="leave-edit-reason">Reason</label><textarea id="leave-edit-reason" aria-label="Reason" value={reason} onChange={e => setReason(e.target.value)} /></div>
        <div className={kit.formEnd}><button className="btn primary" type="submit"><HvIcon name="check" />{saving ? "Saving..." : "Save changes"}</button></div>
      </fieldset>
    </form>}
  </div>;
}

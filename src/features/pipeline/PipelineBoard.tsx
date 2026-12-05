"use client";

import Link from "next/link";
import { useState, type DragEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

type Field = { name: string; value: unknown };
export type BoardCandidate = { id: number; status?: string | null; object?: Field[] };

/** Stages a recruiter moves candidates between; Offered and Hired follow the offer workflow. */
export const boardStages = ["Unassessed", "Shortlisted", "On hold", "Interviewed", "Selected", "Offered", "Hired", "Rejected"] as const;
const workflowOnly = new Set(["Offered", "Hired"]);

function stageOf(row: BoardCandidate) { return row.status?.trim() || "Unassessed"; }
function nameOf(row: BoardCandidate) {
  const fields = Object.fromEntries((row.object ?? []).map(field => [field.name, field.value]));
  return [fields.firstName, fields.lastName].filter(Boolean).map(String).join(" ") || "Unnamed applicant";
}

export function PipelineBoard({ candidates, jobId, jobTitle, onMoved }: { candidates: BoardCandidate[]; jobId: string; jobTitle: string; onMoved: () => void }) {
  const [dragging, setDragging] = useState<number | null>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");

  async function move(row: BoardCandidate, stage: string) {
    if (stageOf(row) === stage) return;
    if (workflowOnly.has(stage)) { setError(`${stage} is set by the offer workflow. Open the candidate and use the Offer panel.`); return; }
    if (stage === "Rejected" && !window.confirm(`Reject ${nameOf(row)}? Interview scheduling will stop for this candidate.`)) return;
    setBusy(row.id); setError(""); setNotice("");
    try {
      const response = await fetch(`/api/candidate?id=${row.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: stage }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The candidate could not be moved.");
      setNotice(`${nameOf(row)} moved to ${stage}.`); onMoved();
    } catch (e) { setError((e as Error).message); } finally { setBusy(null); }
  }
  function drop(event: DragEvent<HTMLElement>, stage: string) {
    event.preventDefault();
    const row = candidates.find(item => item.id === Number(event.dataTransfer.getData("text/plain")));
    setDragging(null);
    if (row) void move(row, stage);
  }

  return <div className="col" style={{ gap: 10 }}>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    <p style={{ fontSize: 12, color: "var(--muted)" }}>Drag a candidate to another stage, or use the stage menu on the card. Offered and Hired follow the offer workflow.</p>
    <div className="board" aria-label="Pipeline board">
      {boardStages.map(stage => {
        const column = candidates.filter(row => stageOf(row) === stage);
        return <section key={stage} aria-label={`${stage}, ${column.length} candidates`}
          onDragOver={event => { if (!workflowOnly.has(stage)) event.preventDefault(); }} onDrop={event => drop(event, stage)}
          className={`lane ${dragging !== null && !workflowOnly.has(stage) ? "over" : ""}`}>
          <h4>{stage}<span className="chip grey">{column.length}</span></h4>
          {column.map(row => <div key={row.id} draggable={busy === null} onDragStart={event => { event.dataTransfer.setData("text/plain", String(row.id)); setDragging(row.id); }} onDragEnd={() => setDragging(null)}
            className={`bcard ${dragging === row.id ? "dragging" : ""}`} style={busy === row.id ? { opacity: .5 } : undefined}>
            <Link href={`/RMS/candidates/${jobId}/${row.id}?jobTitle=${encodeURIComponent(jobTitle)}`} className="more">{nameOf(row)}</Link>
            <div style={{ color: "var(--muted)", fontSize: 11, margin: "2px 0 8px" }}>Applicant #{row.id}</div>
            <label style={{ display: "block", fontSize: 11, color: "var(--muted)", fontWeight: 600 }}>Stage
              <select value={stageOf(row)} disabled={busy !== null || workflowOnly.has(stageOf(row))} onChange={event => void move(row, event.target.value)}
                className="input" style={{ height: 30, fontSize: 11.5, width: "100%", marginTop: 3 }}>
                {boardStages.map(option => <option key={option} value={option} disabled={workflowOnly.has(option)}>{option}</option>)}
              </select></label>
          </div>)}
          {!column.length && <small style={{ color: "var(--muted)" }}>No candidates</small>}
        </section>;
      })}
    </div>
  </div>;
}

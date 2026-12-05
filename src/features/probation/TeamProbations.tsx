"use client";

import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { ScoreRating } from "./ScoreRating";

type TeamReview = { id: string; title: string; date: string; recommendation?: string; performanceRating?: number; reviewedBy?: string };
type TeamProbation = {
  id: string; name: string; empId: string; role: string; department: string;
  probationStart: string; probationEnd: string; status: string; daysRemaining: number | "completed"; extensions: number;
  nextReview: { title: "Mid Review" | "Final Review"; date: string; dueSoon: boolean; overdue?: boolean } | null;
  reviews: TeamReview[];
};

const SKILLS = ["Communication", "Technical", "Teamwork", "Initiative", "Problem Solving", "Time Management"];
const ATTENDANCE = ["Excellent", "Good", "Satisfactory", "Needs Improvement", "Poor"];
const RECOMMENDATIONS = [
  { key: "CONFIRM", label: "Confirm", help: "Ready to be confirmed" },
  { key: "EXTEND", label: "Extend probation", help: "Needs more time to meet expectations" },
  { key: "TERMINATE", label: "Terminate", help: "Has not met the required standards" },
];
const REASON_HINTS: Record<string, string> = {
  CONFIRM: "Why are they ready to be confirmed? e.g. goals met, quality of work",
  EXTEND: "What still needs to improve, and what should they achieve during the extension?",
  TERMINATE: "Which standards were not met, and what support or warnings were given?",
};
const recommendationLabel: Record<string, string> = { CONFIRM: "Confirm", EXTEND: "Extend", TERMINATE: "Terminate" };

async function api<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api/probation-records${path}`, {
    method: body ? "POST" : "GET", cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined,
  });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The probation review could not be saved. Check the entries and try again.");
  return value as T;
}

function ReviewForm({ row, onSaved, onCancel }: { row: TeamProbation; onSaved: (next: TeamProbation) => void; onCancel: () => void }) {
  const uid = useId();
  const [skills, setSkills] = useState<string[]>([]);
  const [rating, setRating] = useState(0);
  const [choice, setChoice] = useState("");
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!rating) { setError("Rate overall performance out of 10."); return; }
    if (!skills.length) { setError("Pick at least one skill the employee showed."); return; }
    if (!form.get("recommendation")) { setError("Choose a recommendation."); return; }
    if (String(form.get("reason") ?? "").trim().length < 3) { setError("Give the reason for your recommendation."); return; }
    setBusy(true); setError("");
    try {
      onSaved(await api<TeamProbation>(`/${row.id}/manager-review`, {
        title: row.nextReview?.title, description: String(form.get("description") ?? "").trim(), performanceRating: rating,
        attendanceRating: form.get("attendance"), skills, recommendation: form.get("recommendation"),
        recommendationReason: String(form.get("reason") ?? "").trim(),
      }));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="form" style={{ marginTop: 12, paddingTop: 12, borderTop: "1px solid #f2f0f7" }}>
    {error && <p role="alert" className="info red f full" style={{ flexDirection: "row" }}><HvIcon name="alert" />{error}</p>}
    <div className="f full">
      <label>Overall performance (out of 10)</label>
      <ScoreRating value={rating} onChange={setRating} disabled={busy} />
    </div>
    <div className="f full">
      <label htmlFor={`${uid}-att`}>Attendance &amp; discipline</label>
      <select id={`${uid}-att`} name="attendance" required defaultValue="" className="input"><option value="" disabled>Select</option>{ATTENDANCE.map(option => <option key={option}>{option}</option>)}</select>
    </div>
    <div className="f full">
      <label>Skills shown</label>
      <div className="chips">
        {SKILLS.map(skill => <button key={skill} type="button" aria-pressed={skills.includes(skill)}
          onClick={() => setSkills(current => current.includes(skill) ? current.filter(item => item !== skill) : [...current, skill])}
          className={skills.includes(skill) ? "on" : undefined}>{skill}</button>)}
      </div>
    </div>
    <div className="f full">
      <label htmlFor={`${uid}-desc`}>Comments</label>
      <textarea id={`${uid}-desc`} name="description" required minLength={3} maxLength={500} rows={3} placeholder="Strengths, gaps and what support they need" />
    </div>
    <fieldset className="f full" style={{ border: 0 }}>
      <legend style={{ fontSize: 12, fontWeight: 600, color: "#344054", marginBottom: 6 }}>Your recommendation</legend>
      <div className="rc">
        {RECOMMENDATIONS.map(option => <div key={option.key} style={{ display: "contents" }}>
          <input id={`${uid}-${option.key}`} type="radio" name="recommendation" value={option.key} onChange={() => setChoice(option.key)}
            style={{ display: "block", position: "absolute", opacity: 0, width: 1, height: 1, pointerEvents: "none" }} />
          <label htmlFor={`${uid}-${option.key}`}><b>{option.label}</b><small>{option.help}</small></label>
        </div>)}
      </div>
      <span className="hint">HR makes the final decision and is notified of your review.</span>
    </fieldset>
    <div className="f full">
      <label htmlFor={`${uid}-reason`}>Reason for your recommendation</label>
      <textarea id={`${uid}-reason`} name="reason" required minLength={3} maxLength={1000} rows={2} placeholder={REASON_HINTS[choice] ?? "Choose a recommendation above, then explain why."} />
    </div>
    <div className="f full" style={{ flexDirection: "row", gap: 8 }}>
      <button type="submit" disabled={busy} className="btn primary">{busy ? "Submitting…" : `Submit ${row.nextReview?.title.toLowerCase()}`}</button>
      <button type="button" disabled={busy} onClick={onCancel} className="btn">Cancel</button>
    </div>
  </form>;
}

/** Probations of the signed-in manager's direct reports, with the mid and final reviews the manager writes. */
export function TeamProbations() {
  const [rows, setRows] = useState<TeamProbation[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const load = useCallback(() => api<TeamProbation[]>("/team"), []);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setRows(value); })
      .catch(e => { if (active) { setError((e as Error).message); setRows([]); } });
    return () => { active = false; };
  }, [load]);
  // Own `.hv` root so the prototype styles apply wherever this panel is placed.
  if (rows === null) return <div className="hv" data-page="probation"><p className="empty"><HvIcon name="clock" />Loading team probations…</p></div>;
  return <div className="hv" data-page="probation">
    <section className="card" aria-label="Team probation reviews">
      <div className="ch"><h3>Team probation reviews</h3></div>
      {error && <p role="alert" className="info red" style={{ marginBottom: 10 }}><HvIcon name="alert" />{error}</p>}
      {notice && <p role="status" className="info green" style={{ marginBottom: 10 }}><HvIcon name="check" />{notice}</p>}
      {!rows.length ? <p className="empty"><HvIcon name="users" />Nobody in your team is on probation.</p> : rows.map(row => <div key={row.id} className="rev">
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <div className="who" style={{ alignItems: "flex-start", minWidth: 0 }}>
            <Avatar name={row.name} />
            <div style={{ minWidth: 0 }}>
              <b>{row.name} <small>({row.empId})</small></b>
              <small style={{ display: "block" }}>{row.role !== "—" ? `${row.role} · ` : ""}probation {row.probationStart} – {row.probationEnd}{row.extensions ? ` · extended ${row.extensions}×` : ""}</small>
              {row.nextReview ? <span className={`chip ${row.nextReview.dueSoon ? "amber" : "grey"}`} style={{ marginTop: 6, whiteSpace: "normal" }}>
                {row.nextReview.overdue ? `${row.nextReview.title} overdue — was due ${row.nextReview.date}` : `${row.nextReview.title} due ${row.nextReview.date}${row.nextReview.dueSoon ? " — please complete it" : ""}`}
              </span> : <span className="chip green" style={{ marginTop: 6, whiteSpace: "normal" }}>Both reviews submitted — waiting for HR&apos;s decision</span>}
              {row.reviews.length > 0 && <small style={{ display: "block", marginTop: 6 }}>
                {row.reviews.map(review => `${review.title} (${review.date}${review.recommendation ? ` · ${recommendationLabel[review.recommendation] ?? review.recommendation}` : ""})`).join(" · ")}
              </small>}
            </div>
          </div>
          {row.nextReview && open !== row.id && <button type="button" className="btn primary sm" onClick={() => { setOpen(row.id); setNotice(""); }}>Write {row.nextReview.title.toLowerCase()}</button>}
        </div>
        {open === row.id && <ReviewForm row={row} onCancel={() => setOpen(null)} onSaved={next => {
          setRows(current => (current ?? []).map(item => item.id === next.id ? next : item));
          setOpen(null);
          setNotice(`Review for ${row.name} submitted. HR has been notified.`);
        }} />}
      </div>)}
    </section>
  </div>;
}

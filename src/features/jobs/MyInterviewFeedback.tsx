"use client";
// Interviewer feedback tasks. Markup follows the approved prototype (new screens/feedback.html); render it inside
// `<div className="hv" data-page="feedback">`. Requests, validation and saving are unchanged.
import { useEffect, useRef, useState } from "react";
import { panelRequest, type PanelTask } from "./PanelFeedback";
import { HvIcon } from "@/features/hv/HvIcon";
export function MyInterviewFeedback({ interviewId, level }: { interviewId?: number; level?: number }) {
  const [tasks, setTasks] = useState<PanelTask[]>([]);
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    panelRequest("mine").then(result => { if (!cancelled) { setTasks(result.data.filter((t: PanelTask) => (!interviewId || t.interview_id === interviewId) && (!level || t.level === level))); setLoaded(true); } }).catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [revision, interviewId, level]);
  return <>
    <div className="ph">
      <div><h1>My interview feedback</h1><p>Only tasks assigned to your signed-in account appear here. Submit observations from the interview; an optional rating uses a 1-5 scale.</p></div>
      <div className="actions"><button type="button" className="btn" onClick={() => { setError(""); setRevision(v => v + 1); }}><HvIcon name="refresh" />Refresh tasks</button></div>
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {!loaded && !error && <div role="status" className="empty"><HvIcon name="clock" />Loading tasks...</div>}
    {loaded && !tasks.length && <div className="empty"><HvIcon name="inbox" />No feedback tasks assigned to you.</div>}
    {tasks.map(task => <TaskForm key={`${task.id}-${task.version}`} task={task} refresh={() => setRevision(v => v + 1)} />)}
  </>;
}
function TaskForm({ task, refresh }: { task: PanelTask; refresh: () => void }) {
  const [notes, setNotes] = useState(task.notes || "");
  const [rating, setRating] = useState(task.rating ? String(task.rating) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(false);
  async function save() {
    if (active.current) return;
    active.current = true; setBusy(true); setError("");
    try { await panelRequest(`assignments/${task.id}/feedback`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ version: task.version, notes, rating: rating ? Number(rating) : null }) }); refresh(); }
    catch (e) { setError(e instanceof Error ? e.message : "Unable to save feedback."); }
    finally { active.current = false; setBusy(false); }
  }
  const tone = task.submitted_at ? "green" : task.status === "due" ? "amber" : task.status === "unavailable" ? "grey" : "blue";
  return <section id={task.id} className="card">
    <div className="ch">
      <h3>{task.candidate_name} - {task.job_title} - L{task.level}</h3>
      <div className="r"><span className={`chip ${tone} dot`}>{task.status === "due" ? "Reminder: your feedback is due" : task.status.charAt(0).toUpperCase() + task.status.slice(1)} · Due: {new Date(task.due_at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}</span></div>
    </div>
    {task.submitted_at && <div role="status" className="info green" style={{ marginBottom: 12 }}><HvIcon name="check" />Feedback saved at {new Date(task.submitted_at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}. No reminder is pending.</div>}
    <fieldset disabled={busy || task.status === "unavailable"} className="tk" style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <div className="f"><label htmlFor={`fb-notes-${task.id}`}>Interview observations (at least 20 characters)</label><textarea id={`fb-notes-${task.id}`} rows={6} maxLength={12000} value={notes} onChange={e => setNotes(e.target.value)} style={{ minHeight: 110 }} /></div>
      <div className="col" style={{ gap: 12 }}>
        <div className="f"><label htmlFor={`fb-rating-${task.id}`}>Rating (optional)</label><select id={`fb-rating-${task.id}`} className="input" value={rating} onChange={e => setRating(e.target.value)}><option value="">No rating</option>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n}/5</option>)}</select></div>
        <button type="button" className={task.submitted_at ? "btn" : "btn primary"} style={{ justifyContent: "center" }} disabled={notes.trim().length < 20} onClick={() => void save()}>{busy ? "Saving..." : task.submitted_at ? "Update my feedback" : "Submit my feedback"}</button>
      </div>
    </fieldset>
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
  </section>;
}

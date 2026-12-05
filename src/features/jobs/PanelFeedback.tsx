"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { aiStyles as ui } from "../ai/Assistant";

type Reviewer = { id: string; name: string; email: string };
export type PanelTask = { id: string; version: number; level: number; interview_id: number; reviewer_id: string; current_round: boolean; reviewer_name: string; due_at: string;
  status: "cancelled" | "submitted" | "unavailable" | "due" | "scheduled"; notes: string | null; rating: number | null; submitted_at: string | null;
  candidate_name?: string; job_title?: string };
/** The API states times in UTC ("08 Nov 2026 07:00 UTC"); show them in the viewer's own time zone instead. */
function localTimes(message: string) {
  return message.replace(/(\d{2}) (\w{3}) (\d{4}) (\d{2}):(\d{2}) UTC/g, (whole, d, mon, y, h, m) => {
    const at = new Date(`${d} ${mon} ${y} ${h}:${m}:00 UTC`);
    return Number.isNaN(at.getTime()) ? whole : at.toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
  });
}
export async function panelRequest(path: string, init?: RequestInit) {
  const response = await fetch(`/api/interview-panel/${path}`, init);
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.detail === "string" ? localTimes(result.detail) : "Unable to complete the request. Check your sign-in and try again.");
  return result;
}
export function PanelFeedback({ interviewId, scheduledLevels }: { interviewId: number; scheduledLevels: number[] }) {
  const [tasks, setTasks] = useState<PanelTask[]>([]);
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [reviewer, setReviewer] = useState("");
  const [level, setLevel] = useState(1);
  const [due, setDue] = useState("");
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  useEffect(() => {
    let cancelled = false;
    Promise.all([panelRequest(`interviews/${interviewId}`), panelRequest("reviewers")]).then(([list, people]) => {
      if (!cancelled) { setTasks(list.data); setReviewers(people.data); setLoaded(true); }
    }).catch(e => { if (!cancelled) setError(e.message); });
    return () => { cancelled = true; };
  }, [interviewId, revision]);
  useEffect(() => { const timer = setInterval(() => setRevision(value => value + 1), 60000); return () => clearInterval(timer); }, []);
  async function mutate(path: string, method: string, body?: unknown) {
    if (active.current) return;
    active.current = true; setBusy(true); setError(""); setNotice("");
    try {
      await panelRequest(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      setRevision(value => value + 1); setNotice("Feedback task updated. No email was sent.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update task."); }
    finally { active.current = false; setBusy(false); }
  }
  const activeTasks = tasks.filter(task => task.status !== "cancelled");
  return <section className={ui.surface}>
    <div className={ui.header}><h3 className="font-semibold">Individual interviewer feedback</h3><button data-ui="button" type="button" className={ui.secondary} onClick={() => { setError(""); setRevision(v => v + 1); }}>Refresh</button></div>
    <p className={ui.subtitle}>Assign signed-in Hirava users to scheduled rounds. Each interviewer submits their own response. Legacy round feedback is shown separately above.</p>
    <Link href="/interview-feedback" className="text-violet-700 underline">Open my feedback tasks</Link>
    {loaded && !error && <p className={ui.subtitle}>{activeTasks.filter(t => t.status === "submitted").length}/{activeTasks.length} assigned responses submitted. {activeTasks.filter(t => t.status === "due").length} reminders due.</p>}
    {!loaded && !error && <p role="status">Loading panel assignments...</p>}
    <fieldset disabled={busy || !loaded} className="grid gap-3 my-4 md:grid-cols-2">
      <label className="text-sm">Interviewer<select data-ui="field" className={ui.field} value={reviewer} onChange={e => setReviewer(e.target.value)}><option value="">Choose active user</option>{reviewers.map(r => <option value={r.id} key={r.id}>{r.name} ({r.email})</option>)}</select></label>
      <label className="text-sm">Scheduled round<select data-ui="field" className={ui.field} value={level} onChange={e => setLevel(Number(e.target.value))}>{scheduledLevels.map(n => <option key={n} value={n}>L{n}</option>)}</select></label>
      <label className="text-sm">Reminder due (local time; optional)<input data-ui="field" className={ui.field} type="datetime-local" value={due} onChange={e => setDue(e.target.value)} /></label>
    </fieldset>
    <p className={ui.subtitle}>Default: 24 hours from assignment. These are in-app reminders; email delivery is not enabled. Choose a due time after the interview.</p>
    <button data-ui="button" type="button" className={ui.primary} disabled={busy || !reviewer || !scheduledLevels.includes(level)} onClick={() => void mutate(`interviews/${interviewId}`, "POST", { reviewer_id: reviewer, level, due_at: due ? new Date(due).toISOString() : null })}>Assign feedback</button>
    {error && <p role="alert" className={ui.error}>{error}</p>}{notice && <p role="status" className={ui.success}>{notice}</p>}
    {tasks.map(task => <PanelTaskCard key={`${task.id}-${task.version}`} task={task} busy={busy} mutate={mutate} />)}
  </section>;
}
export function PanelTaskCard({ task, busy, mutate }: { task: PanelTask; busy: boolean; mutate: (path: string, method: string, body?: unknown) => Promise<void> }) {
  const [due, setDue] = useState("");
  const [notice, setNotice] = useState("");
  return <div className={ui.result}>
    <h4 className="font-semibold">L{task.level} - {task.reviewer_name}</h4>
    <p className={ui.subtitle}>{task.status === "due" ? "Reminder due" : task.status === "scheduled" ? "Awaiting feedback" : task.status}. Due: {new Date(task.due_at).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })}</p>
    {task.notes && <details><summary className="cursor-pointer">Submitted feedback{task.rating ? ` - rating ${task.rating}/5` : ""}</summary><p className="whitespace-pre-wrap">{task.notes}</p></details>}
    {["scheduled", "due"].includes(task.status) && <>
      <div className={ui.actions}><input data-ui="field" aria-label={`New reminder time for ${task.reviewer_name}`} className={ui.field} type="datetime-local" value={due} onChange={e => setDue(e.target.value)} /><button data-ui="button" className={ui.secondary} type="button" disabled={busy || !due} onClick={() => void mutate(`assignments/${task.id}/reminder`, "PATCH", { due_at: new Date(due).toISOString(), version: task.version })}>Reschedule reminder</button>
      <button data-ui="button" className={ui.secondary} type="button" onClick={() => { void navigator.clipboard.writeText(`${window.location.origin}/interview-feedback#${task.id}`).then(() => setNotice("Link copied. Only the assigned signed-in user can submit."), () => setNotice("Copy failed.")); }}>Copy task link</button></div>
    </>}
    {task.status !== "cancelled" && <button data-ui="button" className={ui.secondary} type="button" disabled={busy} onClick={() => void mutate(`assignments/${task.id}`, "DELETE")}>Cancel assignment</button>}
    {notice && <p role="status" className={ui.subtitle}>{notice}</p>}
  </div>;
}

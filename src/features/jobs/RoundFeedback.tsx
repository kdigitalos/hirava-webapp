"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { PanelTaskCard, panelRequest, type PanelTask } from "./PanelFeedback";
import { ReviewerPicker } from "./ReviewerPicker";
import { aiStyles as ui } from "../ai/Assistant";
export function usePanelTasks(interviewId?: number, scheduleKey?: string) {
  const [tasks, setTasks] = useState<PanelTask[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!interviewId) return;
    let cancelled = false;
    panelRequest(`interviews/${interviewId}`).then(result => {
      if (!cancelled) { setTasks(result.data); setLoaded(true); setError(""); }
    }).catch(() => { if (!cancelled) setError("Unable to load interviewer feedback. Refresh to retry."); });
    return () => { cancelled = true; };
  }, [interviewId, revision, scheduleKey]);
  useEffect(() => { const timer = setInterval(() => setRevision(v => v + 1), 60000); return () => clearInterval(timer); }, []);
  return { tasks, loaded, error, refresh: () => setRevision(v => v + 1) };
}
export function RoundFeedback({ interviewId, level, tasks, refresh }: { interviewId: number; level: number; tasks: PanelTask[]; refresh: () => void }) {
  const [editing, setEditing] = useState(false);
  const [ids, setIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function mutate(path: string, method: string, body?: unknown) {
    setBusy(true); setError("");
    try {
      await panelRequest(path, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      setEditing(false); refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to save interviewers."); }
    finally { setBusy(false); }
  }
  const active = tasks.filter(t => t.current_round && t.status !== "cancelled");
  return <div className="mt-3">
    {active.length > 0 && <>
      <p className={ui.subtitle}>{active.filter(t => t.status === "submitted").length}/{active.length} interviewers submitted feedback.</p>
      <Link href={`/interview-feedback?interviewId=${interviewId}&level=${level}`} className="text-violet-700 underline">Give / edit my feedback</Link>
    </>}
    <button data-ui="button" type="button" className={ui.secondary} onClick={() => { setIds(active.map(t => t.reviewer_id)); setEditing(!editing); }}>{editing ? "Close" : active.length ? "Change interviewers" : "Select interviewers"}</button>
    {editing && <div className="my-3"><ReviewerPicker value={ids} onChange={setIds} />
      <p className={ui.subtitle}>Saved responses are kept. New reviewers get a feedback task due in 24 hours; adjust its reminder below if needed.</p>
      <button data-ui="button" type="button" disabled={busy || !ids.length} className={ui.primary} onClick={() => void mutate(`interviews/${interviewId}/rounds/${level}`, "PUT", { reviewer_ids: ids })}>Save interviewers</button></div>}
    {error && <p role="alert" className={ui.error}>{error}</p>}
    {active.map(task => <PanelTaskCard key={`${task.id}-${task.version}`} task={task} busy={busy} mutate={mutate} />)}
    {tasks.some(t => !t.current_round || t.status === "cancelled") && <details className="mt-3"><summary>Previous interviewer tasks</summary>{tasks.filter(t => !t.current_round || t.status === "cancelled").map(task => <div key={task.id} className="p-2 text-sm"><strong>{task.reviewer_name}</strong><p>{task.status}</p>{task.notes && <p className="whitespace-pre-wrap">{task.notes}</p>}</div>)}</details>}
  </div>;
}

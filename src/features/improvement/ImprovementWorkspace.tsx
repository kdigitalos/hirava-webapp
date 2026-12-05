"use client";

// Performance improvement plans. No prototype page of its own: styled in the prototype language (ph, card flush
// list, form + f, mini facts, info). Plans, reviews, evaluation and API calls are unchanged. Also used by the
// self-service improvement-plan pages.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { hasRole } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, Notice, PhotoAvatar } from "@/features/hr-operations/hv-kit";
import styles from "./ImprovementWorkspace.module.css";

type Milestone = { title: string; current_performance: string; expected_performance: string; action_steps: string; support: string; success_criteria: string; due_date: string; progress: number };
type Review = { milestone_index: number; progress: number; feedback: string; reviewer_name: string; recorded_at: string };
type Plan = { id: string; employee_id: string; employee_name: string; title: string; reason: string; start_date: string; end_date: string; status: string; version: number; acknowledged_at: string | null; outcome: string | null; milestones: Milestone[]; reviews: Review[] };
type Actor = { id: string; role: string; roles?: string[] };
type Person = { id: string; name: string };
const blankMilestone = (): Milestone => ({ title: "", current_performance: "", expected_performance: "", action_steps: "", support: "", success_criteria: "", due_date: "", progress: 0 });
async function api<T>(path: string, body?: unknown, method = "GET"): Promise<T> {
  const res = await fetch(`/api/v1${path}`, { method, cache: "no-store", headers: body === undefined ? undefined : { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const value = await res.json();
  if (!res.ok) throw new Error(typeof value.detail === "string" ? value.detail : Array.isArray(value.detail) ? value.detail.map((item: { msg: string }) => item.msg).join("; ") : "Request failed. Please try again.");
  return value as T;
}
const base = "/hrms/improvement-plans";

export default function ImprovementWorkspace() {
  const [actor, setActor] = useState<Actor>();
  const [people, setPeople] = useState<Person[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selected, setSelected] = useState<Plan | null>(null);
  const [editing, setEditing] = useState(false);
  const [milestones, setMilestones] = useState<Milestone[]>([blankMilestone()]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [offset, setOffset] = useState(0);
  const canManage = hasRole(actor, "hr", "admin");
  const canReview = canManage && selected?.employee_id !== actor?.id;
  const load = useCallback(async () => { setPlans(await api<Plan[]>(`${base}?offset=${offset}&limit=50`)); }, [offset]);
  useEffect(() => { let active = true; void (async () => {
    try {
      const me = await api<Actor>("/auth/me");
      if (!active) return;
      setActor(me);
      if (hasRole(me, "hr", "admin")) {
        const options = await api<Person[]>(`${base}/employees`);
        if (active) setPeople(options);
      }
    } catch (e) { if (active) setError((e as Error).message); }
  })(); return () => { active = false; }; }, []);
  useEffect(() => { let active = true; setLoading(true); void api<Plan[]>(`${base}?offset=${offset}&limit=50`).then(value => { if (active) setPlans(value); }).catch(e => { if (active) setError((e as Error).message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [offset]);

  async function run(action: () => Promise<Plan>, message: string) {
    setBusy(true); setError(""); setNotice("");
    try {
      const value = await action();
      setSelected(value); setEditing(false); setNotice(message);
      try { await load(); } catch { setError("Changes were saved, but the list could not refresh. Reload to see the latest records."); }
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const fields = new FormData(event.currentTarget);
    const body = { employee_id: String(fields.get("employee_id")), title: String(fields.get("title")), reason: String(fields.get("reason")), start_date: String(fields.get("start_date")), end_date: String(fields.get("end_date")), milestones: milestones.map(({ progress: _progress, ...item }) => item) };
    void run(() => api<Plan>(selected ? `${base}/${selected.id}` : base, selected ? { ...body, expected_version: selected.version } : body, selected ? "PATCH" : "POST"), "Draft saved.");
  }
  function updateMilestone(index: number, key: keyof Milestone, value: string) { setMilestones(previous => previous.map((item, i) => i === index ? { ...item, [key]: value } : item)); }
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return; const data = new FormData(event.currentTarget);
    void run(() => api<Plan>(`${base}/${selected.id}/reviews`, { expected_version: selected.version, milestone_index: Number(data.get("milestone_index")), progress: Number(data.get("progress")), feedback: String(data.get("feedback")) }, "POST"), "Review recorded.");
  }
  function close(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selected) return; const data = new FormData(event.currentTarget);
    void run(() => api<Plan>(`${base}/${selected.id}/close`, { expected_version: selected.version, status: String(data.get("status")), outcome: String(data.get("outcome")) }, "POST"), "Final evaluation recorded. Employment status has not been changed.");
  }
  const statusTone = (status: string) => status === "active" ? "blue" : status === "completed" ? "green" : status === "cancelled" ? "grey" : "amber";
  return <div className="hv">
    <div className="ph"><div><h1>Performance improvement plans</h1><p>Agreed expectations, support, review evidence and final evaluation.</p></div>{canManage && <div className="actions"><button type="button" className="btn primary" disabled={busy} onClick={() => { setSelected(null); setMilestones([blankMilestone()]); setEditing(true); setError(""); setNotice(""); }}><HvIcon name="plus" />Create plan</button></div>}</div>
    <Notice error={error} notice={notice} />
    {loading ? <Empty icon="clock">Loading plans...</Empty> : <section aria-label="Improvement plans" className="card flush">
      <div className="ch"><h3>Plans</h3></div>
      {plans.length ? <div className={styles.list}>{plans.map(plan => <button type="button" disabled={busy} key={plan.id} aria-pressed={selected?.id === plan.id} className={styles.planRow} onClick={() => { setSelected(plan); setEditing(false); setError(""); setNotice(""); }}>
        <span className="who"><PhotoAvatar name={plan.employee_name} /><span><b>{plan.title}</b><small>{plan.employee_name}</small></span></span><span>{plan.start_date} to {plan.end_date}</span><span className={`chip dot ${statusTone(plan.status)} ${styles.cap}`}>{plan.status}</span></button>)}</div> : <div className={styles.pad}><Empty icon="target">No plans available.</Empty></div>}
      <div className="pager"><button type="button" className="btn sm" disabled={offset === 0 || busy} onClick={() => setOffset(value => Math.max(0, value - 50))}>Previous</button><button type="button" className="btn sm" disabled={plans.length < 50 || busy} onClick={() => setOffset(value => value + 50)}>Next</button></div></section>}
    {editing && canManage ? <form key={selected?.id ?? "new"} onSubmit={save} className={`card ${styles.stack}`}><div className="ch" style={{ marginBottom: 0 }}><h3>{selected ? "Edit draft" : "Create draft"}</h3></div>
      <div className="form"><div className="f"><label htmlFor="pip-employee">Employee</label><select id="pip-employee" required name="employee_id" className="input" defaultValue={selected?.employee_id ?? ""}><option value="">Select staff account</option>{people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select></div><div className="f"><label htmlFor="pip-title">Plan title</label><input id="pip-title" required maxLength={200} name="title" defaultValue={selected?.title} className="input"/></div><div className="f full"><label htmlFor="pip-reason">Reason</label><textarea id="pip-reason" required minLength={3} maxLength={10000} name="reason" defaultValue={selected?.reason}/></div><div className="f"><label htmlFor="pip-start">Start date</label><input id="pip-start" required name="start_date" type="date" defaultValue={selected?.start_date} className="input"/></div><div className="f"><label htmlFor="pip-end">End date</label><input id="pip-end" required name="end_date" type="date" defaultValue={selected?.end_date} className="input"/></div></div>
    {milestones.map((item, index) => <fieldset key={index} className={styles.area}><legend>Improvement area {index + 1}</legend><div className="form">{([ ["title", "Area title"], ["current_performance", "Current performance and evidence"], ["expected_performance", "Expected performance"], ["action_steps", "Employee action steps"], ["support", "Support provided"], ["success_criteria", "Measurement and success criteria"] ] as const).map(([key, label]) => <div className="f" key={key}><label htmlFor={`pip-${index}-${key}`}>{label}</label><textarea id={`pip-${index}-${key}`} required={key !== "support"} maxLength={key === "title" ? 200 : 4000} value={item[key]} onChange={e => updateMilestone(index, key, e.target.value)}/></div>)}<div className="f"><label htmlFor={`pip-${index}-due`}>Target date</label><input id={`pip-${index}-due`} required type="date" className="input" value={item.due_date} onChange={e => updateMilestone(index, "due_date", e.target.value)}/></div><div className={styles.areaActions}><button type="button" className="btn sm no" disabled={milestones.length === 1 || busy} onClick={() => setMilestones(items => items.filter((_, i) => i !== index))}><HvIcon name="trash" />Remove area</button></div></div></fieldset>)}<div className={styles.row}><button type="button" className="btn" disabled={milestones.length >= 50 || busy} onClick={() => setMilestones(items => [...items, blankMilestone()])}><HvIcon name="plus" />Add improvement area</button><span className={styles.spacer} /><button type="button" className="btn" disabled={busy} onClick={() => setEditing(false)}>Cancel</button><button className="btn primary" disabled={busy}>Save draft</button></div></form> : selected && <article className={`card ${styles.stack}`}>
      <div className="ch" style={{ marginBottom: 0 }}><h3>{selected.title}</h3><div className="r"><span className={`chip dot ${statusTone(selected.status)} ${styles.cap}`}>{selected.status}</span></div></div>
      <p className={styles.pre}>{selected.reason}</p>
      <div className="mini"><div><b>{selected.employee_name}</b><small>Employee</small></div><div><b className={styles.cap}>{selected.status}</b><small>Status</small></div><div><b>{selected.start_date} to {selected.end_date}</b><small>Period</small></div><div><b>{selected.acknowledged_at ? new Date(selected.acknowledged_at).toLocaleString() : "Not recorded"}</b><small>Acknowledgment</small></div></div>
    {selected.milestones.map((item, index) => <section className={styles.area} key={index}><div className={styles.areaHead}><b>{index + 1}. {item.title}</b><span className={styles.muted}>Target date: {item.due_date} · Reviewed progress: {item.progress}%</span></div><dl className={`${styles.grid} ${styles.spanLast}`}>{([["Current performance",item.current_performance],["Expected performance",item.expected_performance],["Action steps",item.action_steps],["Support",item.support || "Not specified"],["Success criteria",item.success_criteria]]).map(([label,value]) => <div key={label}><dt>{label}</dt><dd className={styles.pre}>{value}</dd></div>)}</dl></section>)}
    {canReview && selected.status === "draft" && <div className={styles.row}><button type="button" className="btn" disabled={busy} onClick={() => { setMilestones(selected.milestones); setEditing(true); }}><HvIcon name="edit" />Edit draft</button><button type="button" className="btn primary" disabled={busy} onClick={() => void run(() => api<Plan>(`${base}/${selected.id}/publish`, { expected_version: selected.version }, "POST"), "Plan published to the employee.")}><HvIcon name="send" />Publish plan</button></div>}
    {selected.employee_id === actor?.id && selected.status === "active" && !selected.acknowledged_at && <div className={`info ${styles.ack}`}><HvIcon name="help" /><span>Acknowledgment records receipt; it does not imply agreement with the evaluation.</span><button type="button" className="btn primary sm" disabled={busy} onClick={() => void run(() => api<Plan>(`${base}/${selected.id}/acknowledge`, { expected_version: selected.version }, "POST"), "Receipt acknowledged.")}>Acknowledge receipt</button></div>}
    <section className={styles.stackSm}><p className="sect">Review history</p>{selected.reviews.length ? <div className={styles.history}>{selected.reviews.map((item,index) => <div key={index} className={styles.area}><p className={styles.muted}>{item.reviewer_name} · {new Date(item.recorded_at).toLocaleString()} · Area {item.milestone_index + 1} · {item.progress}%</p><p className={styles.pre}>{item.feedback}</p></div>)}</div> : <Empty icon="list">No reviews recorded.</Empty>}</section>
    {canReview && selected.status === "active" && <div className={styles.pair}><form onSubmit={review} className={styles.area}><b>Record review</b><div className="form"><div className="f"><label htmlFor="pip-rv-area">Improvement area</label><select id="pip-rv-area" name="milestone_index" className="input">{selected.milestones.map((item,index) => <option key={index} value={index}>{item.title}</option>)}</select></div><div className="f"><label htmlFor="pip-rv-progress">Reviewed progress (%)</label><input id="pip-rv-progress" required name="progress" type="number" min={0} max={100} step={1} className="input"/></div><div className="f full"><label htmlFor="pip-rv-feedback">Evidence and feedback</label><textarea id="pip-rv-feedback" required name="feedback" minLength={3} maxLength={10000}/></div></div><div><button className="btn primary" disabled={busy}>Record review</button></div></form><form onSubmit={close} className={styles.area}><b>Final evaluation</b><div className="f"><label htmlFor="pip-close-status">Decision</label><select id="pip-close-status" name="status" className="input"><option value="completed">Complete plan</option><option value="cancelled">Cancel plan</option></select></div><div className="f"><label htmlFor="pip-close-outcome">Outcome and reasoning</label><textarea id="pip-close-outcome" required name="outcome" minLength={3} maxLength={10000}/></div><p className={styles.muted}>Closing records the evaluation and locks the plan. Any employment action is a separate HR workflow.</p><div><button className="btn primary" disabled={busy}>Record final evaluation</button></div></form></div>}
    {selected.outcome && <section className={styles.area}><b>Final outcome</b><p className={styles.pre}>{selected.outcome}</p></section>}</article>}
  </div>;
}

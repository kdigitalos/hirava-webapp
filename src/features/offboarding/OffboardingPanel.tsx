"use client";

// Offboarding widgets. Markup uses the approved prototype language (new screens/exit.html: .clr cards, .f fields, .btn);
// every step, permission check, API call and message is unchanged.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import o from "./offboarding.module.css";

type Interview = { primary_reason: string; rating_manager: number; rating_culture: number; rating_growth: number; would_recommend: boolean; would_return: boolean; feedback: string };
type Detail = {
  exit: { id: string; status: string; lastWorkingDate: string | null; exitType?: string | null };
  employee: { name: string; employeeCode: string };
  workflow: { manager_status: string; manager_note?: string | null; manager_decided_at?: string | null; interview?: Interview | null; interview_submitted_at?: string | null; rehire_eligible?: boolean | null; rehire_note?: string | null; access_revoked_at?: string | null;
    initiated_by_hr?: boolean; self_approved?: boolean; hr_decided_at?: string | null; withdrawn_at?: string | null; withdrawal_reason?: string | null };
  viewer: { hr: boolean; owner: boolean; manager: boolean; filed_it?: boolean; admin?: boolean };
  assetsHeld: number | null;
  lettersAvailable: boolean;
  terminationLetterAvailable?: boolean;
  notice: { required_days: number; served_days: number | null; shortfall_days: number | null; waived: boolean };
  handover: { id: string; title: string; done: boolean }[];
  hasManager: boolean;
  clearanceComplete: boolean | null;
};
export type TeamExit = { id: string; status: string; exitType: string | null; resignationDate: string | null; lastWorkingDate: string | null; employee: { name: string; employeeCode: string }; managerStatus: string; withdrawn?: boolean };
const isResignation = (exitType: string | null | undefined) => !exitType || ["Resignation", "Voluntary Resignation"].includes(exitType);

const reasons: Record<string, string> = {
  career_growth: "Career growth", compensation: "Compensation", manager: "Manager or team", work_life_balance: "Work-life balance",
  relocation: "Relocation", higher_studies: "Higher studies", health_or_family: "Health or family", role_or_work: "Role or type of work", other: "Other",
};
// Offboarding steps flow in rows that always fill the width: a step grows to share its row, a lone last step spans it.
const tile = o.step;
const wide = `${o.step} ${o.wide}`;

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/offboarding${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The offboarding step could not be saved. Check the entries and try again.");
  return value as T;
}
// Moves the exit itself forward (approve, reject, complete); the server enforces the allowed order.
async function setExitStatus(exitId: string, status: string) {
  const response = await fetch(`/api/exit-requests/${exitId}`, { method: "PATCH", cache: "no-store", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
  if (!response.ok) {
    const value = await response.json().catch(() => ({}));
    throw new Error(typeof value.detail === "string" ? value.detail : typeof value.error === "string" ? value.error : "The exit status could not be changed.");
  }
  return api<Detail>(`/exits/${exitId}`);
}
const shortDate = (value?: string | null) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

/** Offboarding steps for one exit. What is shown depends on the viewer: HR, the employee or their manager. */
export function OffboardingPanel({ exitId, onChanged }: { exitId: string; onChanged?: (status: string, withdrawn: boolean) => void }) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const [rehireNote, setRehireNote] = useState("");
  const [newTask, setNewTask] = useState("");
  const [withdrawReason, setWithdrawReason] = useState("");
  useEffect(() => {
    let active = true;
    api<Detail>(`/exits/${exitId}`).then(value => { if (active) setDetail(value); })
      .catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [exitId]);

  async function run(action: () => Promise<Detail>, message: string) {
    setBusy(true); setError(""); setNotice("");
    try { const next = await action(); setDetail(next); setNotice(message); onChanged?.(next.exit.status, Boolean(next.workflow.withdrawn_at)); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function submitInterview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void run(() => api<Detail>(`/exits/${exitId}/interview`, "PUT", {
      primary_reason: data.get("primary_reason"), rating_manager: Number(data.get("rating_manager")), rating_culture: Number(data.get("rating_culture")),
      rating_growth: Number(data.get("rating_growth")), would_recommend: data.get("would_recommend") === "yes", would_return: data.get("would_return") === "yes",
      feedback: String(data.get("feedback") ?? ""),
    }), "Thank you. Your exit interview has been saved.");
  }

  if (!detail) return error ? <div role="alert" className="info red"><HvIcon name="alert" />{error}</div> : <div className="empty"><HvIcon name="clock" />Loading offboarding…</div>;
  const { workflow, viewer, exit } = detail;
  const open = ["PENDING", "PENDING_HR", "APPROVED", "IN_PROGRESS"].includes(exit.status);
  const interview = workflow.interview;
  const resignation = !exit.exitType || ["Resignation", "Voluntary Resignation"].includes(exit.exitType);
  const waitingForManager = exit.status === "PENDING" && detail.hasManager && resignation && workflow.manager_status !== "accepted";
  return <section className={o.stack} aria-label="Offboarding">
    <h3 className={o.sectTitle}>Offboarding</h3>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {workflow.withdrawn_at && <div className="info"><HvIcon name="refresh" />Withdrawn by the employee on {shortDate(workflow.withdrawn_at)}{workflow.withdrawal_reason ? ` — “${workflow.withdrawal_reason}”` : ""}.</div>}
    <div className={o.flow}>
    {viewer.owner && resignation && !workflow.initiated_by_hr && ["PENDING", "PENDING_HR"].includes(exit.status) && <div className={wide}>
      <b>Changed your mind?</b>
      <p>You can withdraw your resignation until HR approves it. Your manager and HR are told.</p>
      <div className={o.row}>
        <div className="f"><label>Reason (optional)</label><input className="input" maxLength={2000} value={withdrawReason} onChange={e => setWithdrawReason(e.target.value)} placeholder="For example, discussed with my manager" /></div>
        <button type="button" className="btn no" disabled={busy} onClick={() => { if (window.confirm("Withdraw your resignation?")) void run(() => api<Detail>(`/exits/${exitId}/withdraw`, "POST", { reason: withdrawReason }), "Your resignation has been withdrawn."); }}>Withdraw resignation</button>
      </div>
    </div>}
    <div className={tile}>
      <b>Manager acceptance</b>
      <p>{workflow.manager_status === "accepted"
        ? `Accepted on ${shortDate(workflow.manager_decided_at)}${workflow.manager_note ? ` — “${workflow.manager_note}”` : ""}`
        : exit.status === "PENDING" ? (detail.hasManager ? "Waiting for the reporting manager." : "No reporting manager is set, so HR approves this exit directly.") : "Not recorded; HR reviewed this exit directly."}</p>
    </div>
    {viewer.hr && !viewer.owner && open && <div className={tile}>
      <b>HR decision</b>
      {workflow.initiated_by_hr && <p className={o.hint}>Filed by HR for the employee, so a different HR person or an administrator approves it.</p>}
      {workflow.self_approved && <p className={o.hint} style={{ color: "var(--amber)" }}>Approved by the administrator who filed it (recorded).</p>}
      {(exit.status === "PENDING" || exit.status === "PENDING_HR") && <>
        <p>{waitingForManager ? "Waiting for the reporting manager to accept this resignation before HR can approve it." : viewer.filed_it && !viewer.admin ? "You can still reject it if it was filed by mistake." : "Approve the exit to start clearance, or reject it."}</p>
        {viewer.filed_it && !viewer.admin && <div className="info amber" style={{ marginTop: 8 }}>You filed this exit, so another HR person or an administrator must approve it.</div>}
        <div className={o.row}>
          {!(viewer.filed_it && !viewer.admin) && <button type="button" disabled={busy || waitingForManager} className="btn sm primary" onClick={() => void run(() => setExitStatus(exitId, "APPROVED"), "Exit approved. Start clearance from the Clearance tab.")}>Approve exit</button>}
          <button type="button" disabled={busy} className="btn sm no"
            onClick={() => { if (window.confirm("Reject this exit request?")) void run(() => setExitStatus(exitId, "REJECTED"), "Exit request rejected."); }}>Reject</button>
        </div></>}
      {exit.status === "APPROVED" && <p>Approved. Open the Clearance tab and get each department to sign off.</p>}
      {exit.status === "IN_PROGRESS" && <>
        <p>{detail.clearanceComplete ? "All clearances are signed off. Completing the exit ends employment and removes login access." : "Clearance is still in progress. Every department must approve before the exit can be completed."}</p>
        <div className={o.row}>
          <button type="button" disabled={busy || !detail.clearanceComplete} className="btn sm primary"
            onClick={() => { if (window.confirm("Complete this exit? Employment ends and login access is removed.")) void run(() => setExitStatus(exitId, "COMPLETED"), "Exit completed. Letters are now available."); }}>Complete exit</button>
        </div></>}
    </div>}
    <div className={tile}>
      <b>Notice period</b>
      <p>{detail.notice.waived ? "Notice waived." : `Required ${detail.notice.required_days} days · served ${detail.notice.served_days ?? "—"} days`}
        {!detail.notice.waived && !!detail.notice.shortfall_days && <strong style={{ color: "var(--amber)" }}> · shortfall {detail.notice.shortfall_days} days (recover or buy out in the final settlement)</strong>}</p>
      {viewer.hr && !viewer.owner && open && <div className={o.row}>
        <div className="f narrow"><label htmlFor={`notice-${exitId}`}>Required notice (days)</label><input type="number" min={0} max={180} defaultValue={detail.notice.required_days} id={`notice-${exitId}`} className="input" /></div>
        <button type="button" disabled={busy} className="btn"
          onClick={() => { const value = Number((document.getElementById(`notice-${exitId}`) as HTMLInputElement | null)?.value); void run(() => api<Detail>(`/exits/${exitId}/notice`, "PUT", { days: value }), "Notice period saved."); }}>Save</button>
      </div>}
    </div>
    <div className={tile}>
      <b>Handover {detail.handover.length ? `(${detail.handover.filter(task => task.done).length}/${detail.handover.length} done)` : ""}</b>
      {detail.handover.length ? <ul className={o.tasks}>{detail.handover.map(task => <li key={task.id}>
        <input type="checkbox" className="chk" checked={task.done} disabled={busy || !open || !(viewer.owner || viewer.hr || viewer.manager)} aria-label={`Mark "${task.title}" done`}
          onChange={() => void run(() => api<Detail>(`/exits/${exitId}/handover`, "PUT", { tasks: detail.handover.map(item => item.id === task.id ? { ...item, done: !item.done } : item) }), "Handover updated.")} />
        <span style={task.done ? { color: "var(--muted-2)", textDecoration: "line-through" } : undefined}>{task.title}</span>
        {(viewer.hr || viewer.manager) && open && <button type="button" disabled={busy} className="btn link"
          onClick={() => void run(() => api<Detail>(`/exits/${exitId}/handover`, "PUT", { tasks: detail.handover.filter(item => item.id !== task.id) }), "Task removed.")}>Remove</button>}
      </li>)}</ul> : <p>{viewer.hr || viewer.manager ? "Add the work this person must hand over before leaving." : "No handover tasks yet."}</p>}
      {(viewer.hr || viewer.manager) && open && <div className={o.row}>
        <div className="f"><label>New handover task</label><input className="input" value={newTask} onChange={e => setNewTask(e.target.value)} maxLength={300} /></div>
        <button type="button" disabled={busy || newTask.trim().length < 2} className="btn primary"
          onClick={() => void run(() => api<Detail>(`/exits/${exitId}/handover`, "PUT", { tasks: [...detail.handover, { id: "", title: newTask.trim(), done: false }] }), "Handover task added.").then(() => setNewTask(""))}>Add task</button>
      </div>}
    </div>
    {detail.assetsHeld !== null && <div className={`${tile} ${detail.assetsHeld ? o.warn : ""}`}>
      <b>Company assets</b>
      <p>{detail.assetsHeld ? `${detail.assetsHeld} asset(s) still to be returned. IT clearance stays blocked until they are returned.` : "No company assets held."}</p>
    </div>}
    {(viewer.owner || viewer.hr) && <div className={viewer.owner && open ? wide : tile}>
      <b>Exit interview</b>
      {interview ? <dl className={o.kv}>
        <div><dt>Main reason: </dt><dd>{reasons[interview.primary_reason] ?? interview.primary_reason}</dd></div>
        <div><dt>Manager: </dt><dd>{interview.rating_manager}/5</dd></div>
        <div><dt>Culture: </dt><dd>{interview.rating_culture}/5</dd></div>
        <div><dt>Growth: </dt><dd>{interview.rating_growth}/5</dd></div>
        <div><dt>Would recommend: </dt><dd>{interview.would_recommend ? "Yes" : "No"}</dd></div>
        <div><dt>Would return: </dt><dd>{interview.would_return ? "Yes" : "No"}</dd></div>
        {interview.feedback && <div className={o.full}><dt>Feedback</dt><dd>{interview.feedback}</dd></div>}
      </dl> : <p>{viewer.owner && open ? "Please share why you are leaving. Your answers are seen only by HR." : "Not submitted yet."}</p>}
      {viewer.owner && open && <form onSubmit={submitInterview} className={`form three ${o.interview}`}>
        <div className="f full"><label>Main reason for leaving</label><select name="primary_reason" required defaultValue={interview?.primary_reason ?? ""} className="input"><option value="" disabled>Select a reason</option>{Object.entries(reasons).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
        {([["rating_manager", "Your manager"], ["rating_culture", "Company culture"], ["rating_growth", "Growth opportunities"]] as const).map(([name, label]) =>
          <div key={name} className="f"><label>{label} (1 = poor, 5 = excellent)</label><select name={name} required defaultValue={interview?.[name] ?? 3} className="input">{[1, 2, 3, 4, 5].map(score => <option key={score}>{score}</option>)}</select></div>)}
        {([["would_recommend", "Would you recommend us as an employer?"], ["would_return", "Would you consider working here again?"]] as const).map(([name, label]) =>
          <div key={name} className="f"><label>{label}</label><select name={name} required defaultValue={interview ? (interview[name] ? "yes" : "no") : "yes"} className="input"><option value="yes">Yes</option><option value="no">No</option></select></div>)}
        <div className="f"><label>Anything else you would like to share?</label><textarea name="feedback" maxLength={5000} rows={3} defaultValue={interview?.feedback ?? ""} /></div>
        <div className="f full" style={{ alignItems: "flex-start" }}><button type="submit" disabled={busy} className="btn primary">{interview ? "Update exit interview" : "Submit exit interview"}</button></div>
      </form>}
    </div>}
    {viewer.hr && !viewer.owner && <div className={tile}>
      <b>Rehire eligibility</b>
      <p>{workflow.rehire_eligible === true ? "Eligible for rehire" : workflow.rehire_eligible === false ? "Not eligible for rehire" : "Not decided"}{workflow.rehire_note ? ` — ${workflow.rehire_note}` : ""}</p>
      <div className={o.row}>
        <div className="f"><label>Note (optional)</label><input className="input" value={rehireNote} onChange={e => setRehireNote(e.target.value)} maxLength={2000} /></div>
        <button type="button" disabled={busy} className="btn ok" onClick={() => void run(() => api<Detail>(`/exits/${exitId}/rehire`, "PUT", { eligible: true, note: rehireNote }), "Rehire eligibility saved.")}>Eligible</button>
        <button type="button" disabled={busy} className="btn" onClick={() => void run(() => api<Detail>(`/exits/${exitId}/rehire`, "PUT", { eligible: false, note: rehireNote }), "Rehire eligibility saved.")}>Not eligible</button>
      </div>
    </div>}
    {viewer.hr && <div className={tile}>
      <b>Exit letters and access</b>
      {detail.terminationLetterAvailable && <div className={o.links} style={{ flexDirection: "column", gap: 2 }}>
        <a className={o.danger} href={`/api/offboarding/exits/${exitId}/letters/termination`}>Download termination letter</a>
        <span className={o.hint}>Share it with the employee when you meet them.</span>
      </div>}
      {detail.lettersAvailable ? <div className={o.links}>
        <a href={`/api/offboarding/exits/${exitId}/letters/experience`}>Download experience certificate</a>
        <a href={`/api/offboarding/exits/${exitId}/letters/relieving`}>Download relieving letter</a>
      </div> : <p>Letters become available when the exit is completed.</p>}
      <p>{workflow.access_revoked_at ? `Login access was removed on ${shortDate(workflow.access_revoked_at)}.` : "Login access is removed automatically when the exit is completed."}</p>
    </div>}
    </div>
  </section>;
}

/** Resignations from the signed-in manager's direct reports, with acceptance. */
export function TeamExits() {
  const [rows, setRows] = useState<TeamExit[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<TeamExit[]>("/team-exits"), []);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setRows(value); })
      .catch(e => { if (active) { setError((e as Error).message); setRows([]); } });
    return () => { active = false; };
  }, [load]);
  async function accept(row: TeamExit) {
    setBusy(true); setError(""); setNotice("");
    try { await api(`/exits/${row.id}/manager-acceptance`, "POST", { note: notes[row.id] ?? "" }); setNotice(`${row.employee.name}'s resignation was accepted and sent to HR.`); setRows(await load()); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (rows === null) return <div className="hv" data-page="exit"><div className="empty"><HvIcon name="clock" />Loading team resignations…</div></div>;
  return <div className="hv" data-page="exit"><section className="card" aria-label="Team resignations">
    <div className="ch"><h3>Team exits</h3></div>
    {error && <div role="alert" className="info red" style={{ marginBottom: 10 }}><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green" style={{ marginBottom: 10 }}><HvIcon name="check" />{notice}</div>}
    {!rows.length ? <div className="empty"><HvIcon name="door" />No exits in your team.</div> : rows.map(row => <div key={row.id} className={`clr ${o.teamRow}`}>
      <b>{row.employee.name} <small>({row.employee.employeeCode})</small></b>
      <p style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>{row.exitType ?? "Exit"} · {isResignation(row.exitType) ? "resigned" : "filed by HR"} {shortDate(row.resignationDate)} · last working day {shortDate(row.lastWorkingDate)}</p>
      {isResignation(row.exitType) && row.status === "PENDING" && row.managerStatus !== "accepted" ? <div className={o.row}>
        <div className="f"><label>Note for HR (handover, notice period)</label><input className="input" value={notes[row.id] ?? ""} onChange={e => setNotes(current => ({ ...current, [row.id]: e.target.value }))} maxLength={2000} /></div>
        <button type="button" disabled={busy || (notes[row.id] ?? "").trim().length < 3} className="btn primary" onClick={() => void accept(row)}>Accept resignation</button>
      </div> : <p style={{ marginTop: 6, fontWeight: 600 }}>{row.withdrawn ? "Withdrawn by the employee" : row.managerStatus === "accepted" ? "Accepted by you — with HR" : `Status: ${row.status.replace("_", " ").toLowerCase()}${isResignation(row.exitType) ? "" : " (HR decides)"}`}</p>}
    </div>)}
  </section></div>;
}

const statusText: Record<string, string> = {
  PENDING: "Submitted — awaiting approval", PENDING_HR: "With HR for review", APPROVED: "Approved — clearance in progress",
  IN_PROGRESS: "Clearance complete — final steps", COMPLETED: "Completed", REJECTED: "Not approved",
};

/** The signed-in employee's latest submitted resignation, with its offboarding steps. */
export function MyExit({ refreshKey }: { refreshKey?: unknown }) {
  const [current, setCurrent] = useState<{ id: string; status: string; lastWorkingDate: string | null; withdrawn?: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    void fetch("/api/exit-requests", { cache: "no-store" }).then(response => response.ok ? response.json() : [])
      .then((rows: { id: string; status: string; isDraft: boolean; lastWorkingDate: string | null }[]) => {
        if (active) setCurrent(rows.find(row => !row.isDraft && row.status !== "REJECTED") ?? null);
      }).catch(() => { if (active) setCurrent(null); });
    return () => { active = false; };
  }, [refreshKey]);
  if (!current) return null;
  return <div className="hv" data-page="exit" style={{ marginTop: 20 }}><section className="card" aria-label="My resignation">
    <div className="ch">
      <h3>My resignation</h3>
      <div className="r"><span className="chip">{current.withdrawn ? "Withdrawn" : statusText[current.status] ?? current.status}</span></div>
    </div>
    <p style={{ fontSize: 12.5, color: "var(--ink-2)", marginBottom: 12 }}>Last working day: {shortDate(current.lastWorkingDate)}</p>
    <OffboardingPanel key={current.id} exitId={current.id} onChanged={(status, withdrawn) => setCurrent(c => c && { ...c, status, withdrawn })} />
  </section></div>;
}

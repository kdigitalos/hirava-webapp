"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import o from "./offboarding.module.css";
import { roleLabels } from "@/lib/roles";

type Item = { id: string; label: string; done: boolean };
type Department = { key: string; label: string; status: string; items: Item[]; comments: string; decidedBy: string | null; decidedAt: string | null };
type Task = { exitId: string; employee: { name: string; employeeCode: string }; lastWorkingDate: string | null; departments: Department[] };
type Person = { id: string; name: string; email: string; roles: string[] };
type Owners = { owners: Record<string, Person[]>; people: Person[]; canEdit: boolean };

const DEPARTMENTS = ["IT", "Admin", "Finance", "HR"] as const;

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The clearance could not be saved. Try again.");
  return value as T;
}
const day = (value: string | null) => value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—";

/** Exit clearances waiting for the departments this person signs (IT, Admin, Finance or HR owners). */
export function ClearanceTasks() {
  const [tasks, setTasks] = useState<Task[] | null>(null);
  const [draft, setDraft] = useState<Record<string, Department>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Task[]>("/api/offboarding/my-clearances"), []);
  useEffect(() => { let active = true; load().then(v => { if (active) setTasks(v); }).catch(e => { if (active) { setError((e as Error).message); setTasks([]); } }); return () => { active = false; }; }, [load]);
  const keyOf = (task: Task, dept: Department) => `${task.exitId}:${dept.key}`;
  const current = (task: Task, dept: Department) => draft[keyOf(task, dept)] ?? dept;
  async function decide(task: Task, dept: Department, status: "Approved" | "Rejected") {
    setBusy(true); setError(""); setNotice("");
    try {
      const value = current(task, dept);
      await api(`/api/exit-requests/${task.exitId}/clearance`, "PATCH", { departments: [{ ...value, status }] });
      setNotice(`${dept.label} ${status === "Approved" ? "signed off" : "rejected"} for ${task.employee.name}.`);
      setTasks(await load());
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const count = tasks?.reduce((total, task) => total + task.departments.length, 0) ?? 0;
  return <div className="hv" data-page="exit"><section className="card" aria-label="My exit clearances">
    <div className="ch"><h3>Clearances waiting for you</h3><p>Departments you sign off for employees who are leaving.</p>
      {tasks !== null && <div className="r"><span className={`chip ${count ? "amber" : "grey"}`}>{count} pending</span></div>}</div>
    {error && <div role="alert" className="info red" style={{ marginBottom: 10 }}><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green" style={{ marginBottom: 10 }}><HvIcon name="check" />{notice}</div>}
    {tasks === null ? <div className="skel" style={{ height: 96 }} /> : !tasks.length
      ? <div className="empty"><HvIcon name="check" />Nothing waiting for you.</div>
      : <div className={o.clrGrid}>{tasks.map(task => task.departments.map(dept => {
        const value = current(task, dept);
        const set = (next: Department) => setDraft(d => ({ ...d, [keyOf(task, dept)]: next }));
        const info = DEPARTMENT_INFO[dept.key as keyof typeof DEPARTMENT_INFO];
        const done = value.items.filter(item => item.done).length;
        return <article key={keyOf(task, dept)} className="clr">
          <div className={o.clrHead}>
            <span className={`sq ${info?.tone ?? ""}`}><HvIcon name={info?.icon ?? "users"} /></span>
            <div><b>{task.employee.name}</b>
              <small>{task.employee.employeeCode} · {dept.label} · Last day {day(task.lastWorkingDate)}</small></div>
            <span className="chip">{done}/{value.items.length}</span>
          </div>
          <ul className={o.items}>{value.items.map(item => <li key={item.id}><label>
            <input type="checkbox" className="chk" checked={item.done} disabled={busy} onChange={e => set({ ...value, items: value.items.map(x => x.id === item.id ? { ...x, done: e.target.checked } : x) })} />
            <span className={item.done ? o.doneText : ""}>{item.label}</span></label></li>)}</ul>
          <div className={o.decide}>
            <input className="input" aria-label={`Comments for ${dept.label}`} placeholder="Comments (required to reject)" maxLength={2000} value={value.comments} onChange={e => set({ ...value, comments: e.target.value })} />
            <button type="button" className="btn sm ok" disabled={busy || done < value.items.length} onClick={() => void decide(task, dept, "Approved")}><HvIcon name="check" />Sign off</button>
            <button type="button" className="btn sm no" disabled={busy || value.comments.trim().length < 3} onClick={() => void decide(task, dept, "Rejected")}>Reject</button>
          </div>
        </article>;
      }))}</div>}
  </section></div>;
}

// HvIcon has no laptop icon; IT uses "lock" (system access).
const DEPARTMENT_INFO: Record<(typeof DEPARTMENTS)[number], { title: string; covers: string; icon: string; tone: string }> = {
  IT: { title: "IT", covers: "Laptop and accessories, system and email access, access cards", icon: "lock", tone: "ic-blue" },
  Admin: { title: "Admin", covers: "Office keys, desk and locker, ID card, parking pass", icon: "building", tone: "ic-amber" },
  Finance: { title: "Finance", covers: "Pending expenses, corporate card, advances, final timesheets", icon: "wallet", tone: "ic-green" },
  HR: { title: "HR", covers: "Exit interview, HR documents, contact details, policy sign-off", icon: "users", tone: "" },
};
const roleText = (roles: string[]) => roles.filter(role => role !== "candidate").map(role => roleLabels[role] ?? role).join(" · ");

function OwnerPicker({ people, taken, onPick }: { people: Person[]; taken: string[]; onPick: (id: string) => void }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState("");
  const options = people.filter(p => !taken.includes(p.id) && `${p.name} ${p.email}`.toLowerCase().includes(query.trim().toLowerCase()));
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={`btn sm ${o.addOwner}`}><HvIcon name="plus" />Add owner</button>;
  return <div className={o.picker}>
    <div><HvIcon name="search" />
      <input className="input" autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or email" aria-label="Search people" />
      <button type="button" className="ibtn" aria-label="Close" onClick={() => { setOpen(false); setQuery(""); }}><HvIcon name="x" /></button></div>
    <ul className="list">{!options.length ? <li className="empty" style={{ margin: 6 }}>No matching people</li> : options.map(p =>
      <li key={p.id}><button type="button" className="li" onClick={() => { onPick(p.id); setOpen(false); setQuery(""); }}>
        <Avatar name={p.name} size="xs" />
        <span className="t"><b>{p.name}</b><small>{p.email}{roleText(p.roles) ? ` · ${roleText(p.roles)}` : ""}</small></span>
      </button></li>)}</ul>
  </div>;
}

/** Administrators name who signs each clearance department. Empty departments are signed by HR on their behalf. */
export function ClearanceOwners() {
  const [data, setData] = useState<Owners | null>(null);
  const [chosen, setChosen] = useState<Record<string, string[]>>({}), [saved, setSaved] = useState<Record<string, string[]>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const adopt = (v: Owners) => { const owners = Object.fromEntries(DEPARTMENTS.map(d => [d, (v.owners[d] ?? []).map(p => p.id)])); setData(v); setChosen(owners); setSaved(owners); };
  useEffect(() => {
    let active = true;
    api<Owners>("/api/offboarding/clearance-owners").then(v => { if (active) adopt(v); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const byId = useMemo(() => new Map((data?.people ?? []).map(p => [p.id, p])), [data]);
  const dirty = DEPARTMENTS.some(d => (chosen[d] ?? []).join() !== (saved[d] ?? []).join());
  async function save() {
    setBusy(true); setError(""); setNotice("");
    try { adopt(await api<Owners>("/api/offboarding/clearance-owners", "PUT", chosen)); setNotice("Clearance owners saved. Each owner now sees pending sign-offs on their dashboard."); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const edit = (department: string, next: string[]) => { setNotice(""); setChosen(c => ({ ...c, [department]: next })); };
  const canEdit = !!data?.canEdit && !busy;
  return <div className="hv" data-page="exit" aria-label="Clearance owners">
    <div className="ph">
      <div><h1>Clearance Owners</h1>
        <p>Choose who signs off each department when an employee leaves. Only owners can sign their department; if a department has no owner, HR signs on its behalf and that is recorded.</p></div>
      {data?.canEdit && <div className="actions" style={{ alignItems: "center" }}>{dirty && <span className="chip amber">Unsaved changes</span>}
        <button type="button" className="btn primary" disabled={!dirty || busy} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save changes"}</button></div>}
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {data && !data.canEdit && <div className="info"><HvIcon name="lock" />Only an administrator can change clearance owners.</div>}
    {!data ? !error && <div className={o.owners}>{DEPARTMENTS.map(d => <div key={d} className={`skel ${o.skel}`} />)}</div> :
      <div className={o.owners}>{DEPARTMENTS.map(department => {
        const info = DEPARTMENT_INFO[department], owners = chosen[department] ?? [];
        return <section key={department} aria-label={`${info.title} clearance`} className={`card lift ${o.owner}`}>
          <div className="ch">
            <span className={`sq ${info.tone}`}><HvIcon name={info.icon} /></span>
            <div><h3>{info.title} clearance</h3><p>{info.covers}</p></div>
            <span className={`chip ${owners.length ? "green" : "amber"}`}>{owners.length ? `${owners.length} owner${owners.length === 1 ? "" : "s"}` : "HR signs on behalf"}</span>
          </div>
          {owners.length ? <div className={o.ownerList}>{owners.map(id => { const p = byId.get(id); if (!p) return null; return <div key={id} className="li">
              <Avatar name={p.name} size="sm" />
              <div className="t"><b>{p.name}</b><small>{p.email}{roleText(p.roles) ? ` · ${roleText(p.roles)}` : ""}</small></div>
              {canEdit && <button type="button" className="ibtn" aria-label={`Remove ${p.name} (${p.email}) from ${info.title}`} onClick={() => edit(department, owners.filter(x => x !== id))}><HvIcon name="x" /></button>}
            </div>; })}</div>
            : <div className="empty">No owner yet. HR will sign this department on its behalf.</div>}
          {canEdit && <OwnerPicker people={data.people} taken={owners} onPick={id => edit(department, [...owners, id])} />}
        </section>;
      })}</div>}
  </div>;
}

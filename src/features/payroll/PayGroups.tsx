"use client";

// Pay groups tab. Markup follows the approved prototype (new screens/payroll.html, "Pay groups" + "New pay group"
// modal); data, API calls, validation and every flow (add, remove, transfer, preview, history, edit) are unchanged.
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvDialog, kit } from "@/features/hr-operations/hv-kit";
import ui from "./payroll-ui.module.css";

type Ctc = { amount: string; basis: "gross" | "ctc" | "fixed" | "basic" } | null;
type Group = { id: string; code: string; name: string; description: string | null; structure_code: string; structure_name: string | null; structure_in_force: boolean;
  frequency: "monthly" | "semi_monthly" | "weekly"; pay_day: number; status: "active" | "inactive"; employee_count: number; scheduled_count: number; version: number };
type Member = { id: string; employee_id: string; code: string; name: string; start_date: string; end_date: string | null; state: "current" | "scheduled" | "ended";
  start_kind: string; end_kind: string | null; start_reason: string; end_reason: string | null; ctc: Ctc };
type Candidate = { employee_id: string; code: string; name: string; employment_type: string | null; ctc: Ctc; current_group: { id: string; name: string } | null; blocked: string | null };
type Structure = { code: string; name: string };
type PreviewLine = { code: string; name: string; kind: string; amount: string };
type Preview = { lines: PreviewLine[]; gross: string; deductions: string; net_before_unconfigured_deductions: string; monthly_ctc: string; annual_ctc: string;
  structure_code: string; structure_name: string; ctc: Ctc };
type HistoryRow = Member & { pay_group: { id: string; name: string; code: string } };

const F = { className: "input" } as const;
const L = `f ${ui.lf}`;
const FREQUENCY = { monthly: "Monthly", semi_monthly: "Twice a month", weekly: "Weekly" } as const;
const BASIS = { gross: "monthly gross", ctc: "annual CTC", fixed: "annual fixed", basic: "monthly basic" } as const;
const KIND = { assigned: "Added", transferred_in: "Transferred in", removed: "Removed", transferred_out: "Transferred out" } as Record<string, string>;
const money = (amount: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(amount));
const ctcText = (ctc: Ctc) => (ctc ? `${money(ctc.amount)} ${BASIS[ctc.basis]}` : "CTC not entered");
const isoDay = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const shortDate = (iso: string | null) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/payroll/${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const first = Array.isArray(data.detail) ? data.detail[0] : null;
    throw new Error(typeof data.detail === "string" ? data.detail : first ? `${String((first.loc ?? []).slice(-1)[0] ?? "")}: ${first.msg}`.replace(/_/g, " ") : "The pay group change could not be saved.");
  }
  return data as T;
}

function Modal({ title, onClose, children, wide, icon = "users", onSubmit, footer }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; icon?: string;
  onSubmit?: (event: FormEvent<HTMLFormElement>) => void; footer?: ReactNode }) {
  return <HvDialog page="payroll" title={title} label={title} icon={icon} wide={wide} onClose={onClose} onSubmit={onSubmit} footer={footer}>{children}</HvDialog>;
}

const Alert = ({ text }: { text: string }) => text ? <div role="alert" className={`info red ${ui.pre}`}><HvIcon name="alert" />{text}</div> : null;
const Notice = ({ text }: { text: string }) => text ? <div role="status" className={`info green ${ui.pre}`}><HvIcon name="check" />{text}</div> : null;

/** Pay groups: each uses one salary structure (a structure can serve many groups); employees are added, removed or transferred with dates. */
export function PayGroups({ canManage }: { canManage: boolean }) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [structures, setStructures] = useState<Structure[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api<Group[]>("pay-groups"), api<(Structure & { effective_from: string })[]>("structures")])
      .then(([list, rows]) => {
        if (!active) return;
        setGroups(list);
        const latest = new Map<string, string>();
        for (const row of rows) if (!latest.has(row.code)) latest.set(row.code, row.name);
        setStructures([...latest].map(([code, name]) => ({ code, name })));
      })
      .catch(e => { if (active) { setError((e as Error).message); setGroups([]); } });
    return () => { active = false; };
  }, [reload]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(""); setNotice("");
    try {
      const group = await api<Group>("pay-groups", "POST", {
        code: String(form.get("code") ?? "").toUpperCase().replace(/[\s-]+/g, "_").replace(/[^A-Z0-9_]/g, ""), name: form.get("name"),
        structure_code: form.get("structure_code"), frequency: form.get("frequency"), pay_day: Number(form.get("pay_day")),
        description: String(form.get("description") ?? "").trim() || null, reason: form.get("reason") });
      setCreating(false); setNotice(`Pay group ${group.name} created.`); setReload(n => n + 1);
    } catch (e) { setError((e as Error).message); }
  }

  if (selected) return <GroupDetail groupId={selected} groups={groups ?? []} structures={structures} canManage={canManage}
    onBack={() => { setSelected(null); setReload(n => n + 1); }} />;
  if (groups === null) return <Empty icon="clock">Loading pay groups…</Empty>;
  return <section className="col" aria-label="Pay groups">
    <Alert text={error} />
    <Notice text={notice} />
    <div className="card flush">
      <div className="ch">
        <h3>Pay groups</h3>
        <p>Each pay group uses one salary structure. The same structure can be used by several pay groups, and each employee is paid from their own CTC.</p>
        {canManage && <div className="r"><button type="button" className="btn primary sm" onClick={() => setCreating(true)}><HvIcon name="plus" /> New pay group</button></div>}
      </div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table style={{ minWidth: 760 }}>
          <thead><tr>
            <th>Pay group</th><th>Salary structure</th><th>Pay cycle</th>
            <th>Employees</th><th>Status</th><th /></tr></thead>
          <tbody>{!groups.length ? <tr><td colSpan={6}><Empty icon="users">No pay groups yet.{canManage ? " Create one to start adding employees." : ""}</Empty></td></tr> :
            groups.map(group => <tr key={group.id}>
              <td className={ui.who}><b>{group.name}</b><small>{group.code}</small></td>
              <td>{group.structure_name ?? group.structure_code} <span className={ui.muted}>{group.structure_code}{group.structure_in_force ? "" : " · not in force yet"}</span></td>
              <td className={ui.nowrap}>{FREQUENCY[group.frequency]} · pay day {group.pay_day}</td>
              <td>{group.employee_count}{group.scheduled_count ? <span className={ui.muted}> (+{group.scheduled_count} scheduled)</span> : null}</td>
              <td><span className={`chip dot ${group.status === "active" ? "green" : "grey"}`}>{group.status === "active" ? "Active" : "Inactive"}</span></td>
              <td className={ui.right}><button type="button" className="btn sm" onClick={() => setSelected(group.id)}>Open</button></td>
            </tr>)}</tbody>
        </table>
      </div>
    </div>
    {creating && (!structures.length
      ? <Modal title="New pay group" onClose={() => setCreating(false)}><Empty icon="help">Create a salary structure first (Salary structures tab).</Empty></Modal>
      : <Modal title="New pay group" onClose={() => setCreating(false)} onSubmit={create}
        footer={<><button type="button" className="btn" onClick={() => setCreating(false)}>Cancel</button><button type="submit" className="btn primary">Create pay group</button></>}>
        <div className="form">
          <label className={L}>Code<input {...F} name="code" required maxLength={40} placeholder="IT_PAYROLL" /></label>
          <label className={L}>Name<input {...F} name="name" required minLength={2} maxLength={160} placeholder="IT payroll" /></label>
          <label className={`${L} full`}>Salary structure<select {...F} name="structure_code" required defaultValue="">
            <option value="" disabled>Choose a structure</option>{structures.map(item => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}</select></label>
          <label className={L}>Pay cycle<select {...F} name="frequency" defaultValue="monthly">{Object.entries(FREQUENCY).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label className={L}>Pay day (1–31)<input {...F} name="pay_day" type="number" min={1} max={31} defaultValue={1} /></label>
          <label className={`${L} full`}>Description (optional)<input {...F} name="description" maxLength={1000} /></label>
          <label className={`${L} full`}>Reason<input {...F} name="reason" required minLength={3} maxLength={1000} placeholder="e.g. New payroll for the IT team" /></label>
        </div>
      </Modal>)}
  </section>;
}

function GroupDetail({ groupId, groups, structures, canManage, onBack }: { groupId: string; groups: Group[]; structures: Structure[]; canManage: boolean; onBack: () => void }) {
  const [data, setData] = useState<{ group: Group; members: Member[]; history: Member[] } | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [reload, setReload] = useState(0);
  const [adding, setAdding] = useState(false);
  const [action, setAction] = useState<{ kind: "remove" | "transfer" | "preview" | "history" | "edit"; member?: Member } | null>(null);
  const load = useCallback(() => api<{ group: Group; members: Member[]; history: Member[] }>(`pay-groups/${groupId}`), [groupId]);
  useEffect(() => {
    let active = true;
    load().then(value => { if (active) setData(value); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [load, reload]);
  const done = (message: string) => { setAction(null); setAdding(false); setNotice(message); setError(""); setReload(n => n + 1); };
  const back = <div><button type="button" className="btn sm" onClick={onBack}><HvIcon name="chev" className={kit.flip} size={15} /> All pay groups</button></div>;

  if (!data) return <div className="col">{back}
    {error ? <Alert text={error} /> : <Empty icon="clock">Loading pay group…</Empty>}</div>;
  const { group, members, history } = data;
  return <section className="col" aria-label={`Pay group ${group.name}`}>
    {back}
    <div className={`card ${ui.groupHead}`}>
      <div>
        <span className="eyebrow">Pay group · {group.code}</span>
        <h2>{group.name}</h2>
        <div className={ui.groupMeta}>
          <span className="tag">Salary structure: <b>{group.structure_name ?? group.structure_code}</b> ({group.structure_code})</span>
          <span className="tag">{FREQUENCY[group.frequency]} · pay day {group.pay_day}</span>
          <span className="tag">{group.employee_count} employee{group.employee_count === 1 ? "" : "s"}{group.scheduled_count ? ` · ${group.scheduled_count} scheduled to join` : ""}</span>
          {group.status === "inactive" && <span className="chip dot grey">Inactive</span>}
        </div>
        {group.description && <p className={ui.muted} style={{ marginTop: 8 }}>{group.description}</p>}
      </div>
      {canManage && <div className={ui.acts}>
        <button type="button" className="btn" onClick={() => setAction({ kind: "edit" })}><HvIcon name="edit" /> Edit group</button>
        <button type="button" className="btn primary" disabled={group.status !== "active"} onClick={() => { setAdding(true); setNotice(""); }}><HvIcon name="plus" /> Add employees</button>
      </div>}
    </div>
    <Alert text={error} />
    <Notice text={notice} />

    <div className="card flush">
      <div className="ch"><h3>Employees in this group</h3><span className="chip">{members.length}</span></div>
      <div className="tw" style={{ marginTop: 14 }}>
        <table style={{ minWidth: 820 }}>
          <thead><tr>
            <th>Employee</th><th>CTC</th><th>In this group since</th><th>Status</th><th className={ui.right}>Actions</th></tr></thead>
          <tbody>{!members.length ? <tr><td colSpan={5}><Empty icon="users">No employees in this pay group.{canManage && group.status === "active" ? " Use “Add employees”." : ""}</Empty></td></tr> :
            members.map(member => <tr key={member.id}>
              <td className={ui.who}><b>{member.name}</b><small>{member.code}</small></td>
              <td>{ctcText(member.ctc)}</td>
              <td className={ui.who}>{shortDate(member.start_date)}<small>{KIND[member.start_kind] ?? member.start_kind}</small></td>
              <td><span className={`chip dot ${member.state === "current" ? "green" : "blue"}`}>{member.state === "current" ? "Active" : "Scheduled"}</span></td>
              <td><div className={ui.acts}>
                <button type="button" className="btn sm" onClick={() => setAction({ kind: "preview", member })}>Salary preview</button>
                <button type="button" className="btn sm" onClick={() => setAction({ kind: "history", member })}>History</button>
                {canManage && <><button type="button" className="btn sm" onClick={() => setAction({ kind: "transfer", member })}>Transfer</button>
                  <button type="button" className="btn sm no" onClick={() => setAction({ kind: "remove", member })}>Remove</button></>}
              </div></td>
            </tr>)}</tbody>
        </table>
      </div>
    </div>

    {history.length > 0 && <details className={`card ${ui.history}`}>
      <summary>Past members ({history.length})</summary>
      <ul>{history.map(row => <li key={row.id}>
        <span className={ui.strong}>{row.name}</span> <span className={ui.muted}>({row.code})</span> · {shortDate(row.start_date)} – {shortDate(row.end_date)}
        <span className={ui.muted}> · {KIND[row.end_kind ?? ""] ?? row.end_kind}{row.end_reason ? `: ${row.end_reason}` : ""}</span></li>)}</ul>
    </details>}

    {adding && <AddEmployees group={group} onClose={() => setAdding(false)} onDone={done} />}
    {action?.kind === "remove" && action.member && <RemoveMember group={group} member={action.member} onClose={() => setAction(null)} onDone={done} />}
    {action?.kind === "transfer" && action.member && <TransferMember group={group} member={action.member} groups={groups} onClose={() => setAction(null)} onDone={done} />}
    {action?.kind === "preview" && action.member && <SalaryPreview group={group} member={action.member} onClose={() => setAction(null)} />}
    {action?.kind === "history" && action.member && <MemberHistory member={action.member} onClose={() => setAction(null)} />}
    {action?.kind === "edit" && <EditGroup group={group} structures={structures} onClose={() => setAction(null)} onDone={done} />}
  </section>;
}

function AddEmployees({ group, onClose, onDone }: { group: Group; onClose: () => void; onDone: (message: string) => void }) {
  const [rows, setRows] = useState<Candidate[] | null>(null);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<Candidate[]>(`pay-groups/${group.id}/candidates`).then(value => { if (active) setRows(value); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } });
    return () => { active = false; };
  }, [group.id]);
  const shown = useMemo(() => (rows ?? []).filter(row => `${row.name} ${row.code}`.toLowerCase().includes(search.trim().toLowerCase())), [rows, search]);
  const selectable = shown.filter(row => !row.blocked);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (!picked.length) { setError("Select at least one employee."); return; }
    setBusy(true); setError("");
    try {
      const result = await api<{ assigned: { name: string }[]; failed: { name: string; reason: string }[] }>(`pay-groups/${group.id}/members`, "POST",
        { employee_ids: picked, start_date: form.get("start_date"), reason: form.get("reason") });
      const lines = [`${result.assigned.length} employee${result.assigned.length === 1 ? "" : "s"} added to ${group.name}.`,
        ...result.failed.map(item => `Not added — ${item.name}: ${item.reason}`)];
      onDone(lines.join("\n"));
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <Modal title={`Add employees to ${group.name}`} onClose={onClose} wide icon="userplus" onSubmit={submit}
    footer={<>
      <span className={ui.dfNote}>Each employee is paid from their own CTC under {group.structure_name ?? group.structure_code}.</span>
      <button type="button" className="btn" onClick={onClose}>Cancel</button>
      <button type="submit" className="btn primary" disabled={busy || !picked.length}>{busy ? "Assigning…" : `Assign ${picked.length || ""} to pay group`}</button>
    </>}>
    <div className="form">
      {error && <div className="full"><Alert text={error} /></div>}
      <div className={`full ${ui.acts} ${ui.actsStart}`} style={{ alignItems: "flex-end" }}>
        <label className={L} style={{ flex: 1 }}>Search<input {...F} value={search} onChange={event => setSearch(event.target.value)} placeholder="Name or employee ID" /></label>
        <button type="button" className="btn" onClick={() => setPicked(current => [...new Set([...current, ...selectable.map(row => row.employee_id)])])}>Select all shown</button>
        <button type="button" className="btn" onClick={() => setPicked([])}>Clear</button>
      </div>
      <div className={`full ${ui.pickList}`}>
        {rows === null ? <div className={ui.pad} style={{ paddingTop: 20 }}><Empty icon="clock">Loading employees…</Empty></div> : !shown.length ? <div className={ui.pad} style={{ paddingTop: 20 }}><Empty icon="search">No matching employees.</Empty></div> :
          shown.map(row => <label key={row.employee_id} className={`${ui.pick} ${row.blocked ? ui.pickOff : ""}`}>
            <input type="checkbox" className="chk" disabled={!!row.blocked} checked={picked.includes(row.employee_id)}
              onChange={event => setPicked(current => event.target.checked ? [...current, row.employee_id] : current.filter(id => id !== row.employee_id))} />
            <span className={`${ui.pickMain} ${ui.who}`}><b>{row.name} <span className={ui.muted}>({row.code})</span></b>
              <small>{ctcText(row.ctc)}</small></span>
            {row.blocked && <span className={`chip ${row.blocked.startsWith("Enter CTC") ? "red" : "amber"}`}>{row.blocked}</span>}
          </label>)}
      </div>
      <label className={L}>Joins this group on<input {...F} name="start_date" type="date" required defaultValue={isoDay()} /></label>
      <label className={L}>Reason<input {...F} name="reason" required minLength={3} maxLength={1000} placeholder="e.g. Joined the IT team" /></label>
    </div>
  </Modal>;
}

function RemoveMember({ group, member, onClose, onDone }: { group: Group; member: Member; onClose: () => void; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await api(`pay-groups/${group.id}/members/${member.employee_id}/remove`, "POST", { end_date: form.get("end_date"), reason: form.get("reason") });
      onDone(`${member.name} removed from ${group.name}. They show as unassigned until added to another pay group; their salary history is kept.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <Modal title={`Remove ${member.name} from ${group.name}`} onClose={onClose} icon="door" onSubmit={submit}
    footer={<><button type="button" className="btn" onClick={onClose}>Cancel</button>
      <button type="submit" className={`btn ${ui.danger}`} disabled={busy}>{busy ? "Removing…" : "Remove from pay group"}</button></>}>
    <div className="form">
      {error && <div className="full"><Alert text={error} /></div>}
      <div className="full info amber"><HvIcon name="alert" /><span>The employee record and salary history are kept. Use <strong>Transfer</strong> instead if they move to another pay group.</span></div>
      <label className={L}>Last day in this group<input {...F} name="end_date" type="date" required min={member.start_date} defaultValue={isoDay()} /></label>
      <label className={L}>Reason<input {...F} name="reason" required minLength={3} maxLength={1000} /></label>
    </div>
  </Modal>;
}

function TransferMember({ group, member, groups, onClose, onDone }: { group: Group; member: Member; groups: Group[]; onClose: () => void; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  const targets = groups.filter(item => item.id !== group.id && item.status === "active");
  const earliest = member.start_date >= isoDay() ? (() => { const d = new Date(`${member.start_date}T00:00:00`); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })() : isoDay();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      const result = await api<{ to: string; effective_date: string }>(`pay-groups/${group.id}/members/${member.employee_id}/transfer`, "POST",
        { to_pay_group_id: form.get("to"), effective_date: form.get("effective_date"), reason: form.get("reason") });
      onDone(`${member.name} moves to ${result.to} from ${shortDate(result.effective_date)}. Their last day in ${group.name} is the day before.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (!targets.length) return <Modal title={`Transfer ${member.name}`} onClose={onClose} icon="refresh"><Empty icon="help">There is no other active pay group to transfer to.</Empty></Modal>;
  return <Modal title={`Transfer ${member.name}`} onClose={onClose} icon="refresh" onSubmit={submit}
    footer={<><button type="button" className="btn" onClick={onClose}>Cancel</button><button type="submit" className="btn primary" disabled={busy}>{busy ? "Transferring…" : "Transfer"}</button></>}>
    <div className="form">
      {error && <div className="full"><Alert text={error} /></div>}
      <p className={`full ${ui.toolbarText}`}>From <strong>{group.name}</strong> ({group.structure_name ?? group.structure_code})</p>
      <label className={`${L} full`}>To pay group<select {...F} name="to" required defaultValue="">
        <option value="" disabled>Choose a pay group</option>{targets.map(item => <option key={item.id} value={item.id}>{item.name} — {item.structure_name ?? item.structure_code}</option>)}</select></label>
      <label className={L}>First day in the new group<input {...F} name="effective_date" type="date" required min={earliest} defaultValue={earliest} /></label>
      <label className={L}>Reason<input {...F} name="reason" required minLength={3} maxLength={1000} placeholder="e.g. Moved to the management team" /></label>
    </div>
  </Modal>;
}

function SalaryPreview({ group, member, onClose }: { group: Group; member: Member; onClose: () => void }) {
  const [data, setData] = useState<Preview | null>(null), [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<Preview>(`pay-groups/${group.id}/members/${member.employee_id}/preview`).then(value => { if (active) setData(value); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [group.id, member.employee_id]);
  const kinds: [string, string][] = [["earning", "Earnings"], ["deduction", "Employee deductions"], ["employer", "Employer contributions"], ["reimbursement", "Reimbursements"], ["benefit", "Benefits"]];
  return <Modal title={`Salary preview — ${member.name}`} onClose={onClose} wide icon="wallet">
    {error ? <Alert text={error} /> : !data ? <Empty icon="clock">Calculating…</Empty> : <div className={ui.stack}>
      <p className={ui.toolbarText}>{data.structure_name} ({data.structure_code}) applied to {ctcText(data.ctc)}</p>
      <div className="mini">
        {[["Monthly gross", data.gross], ["Monthly net*", data.net_before_unconfigured_deductions], ["Monthly CTC", data.monthly_ctc], ["Annual CTC", data.annual_ctc]].map(([label, value]) =>
          <div key={label}><b>{money(value)}</b><small>{label}</small></div>)}
      </div>
      {kinds.map(([kind, label]) => { const lines = data.lines.filter(line => line.kind === kind); return lines.length ? <div key={kind}>
        <p className="sect">{label}</p>
        <table className={ui.lines}><tbody>{lines.map(line => <tr key={line.code}><td>{line.name}</td>
          <td>{money(line.amount)} <span className={ui.muted}>/ month</span></td></tr>)}</tbody></table>
      </div> : null; })}
      <p className={ui.muted}>*Before statutory deductions that are calculated during the payroll run (PF, ESI, PT, TDS).</p>
    </div>}
  </Modal>;
}

function MemberHistory({ member, onClose }: { member: Member; onClose: () => void }) {
  const [rows, setRows] = useState<HistoryRow[] | null>(null), [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    api<{ history: HistoryRow[] }>(`employees/${member.employee_id}/pay-groups`).then(value => { if (active) setRows(value.history); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [member.employee_id]);
  return <Modal title={`Pay group history — ${member.name}`} onClose={onClose} icon="clock">
    {error ? <Alert text={error} /> : !rows ? <Empty icon="clock">Loading…</Empty> :
      <ol className={ui.timeline}>{rows.map(row => <li key={row.id}>
        <p className={ui.strong}>{row.pay_group.name} <span className={ui.muted}>({row.pay_group.code})</span></p>
        <p>{shortDate(row.start_date)} – {row.end_date ? shortDate(row.end_date) : "now"} · {row.state === "current" ? "Active" : row.state === "scheduled" ? "Scheduled" : "Ended"}</p>
        <p className={ui.muted}>{KIND[row.start_kind] ?? row.start_kind}: {row.start_reason}{row.end_kind ? ` · ${KIND[row.end_kind] ?? row.end_kind}: ${row.end_reason ?? ""}` : ""}</p>
      </li>)}</ol>}
  </Modal>;
}

function EditGroup({ group, structures, onClose, onDone }: { group: Group; structures: Structure[]; onClose: () => void; onDone: (message: string) => void }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true); setError("");
    try {
      await api(`pay-groups/${group.id}`, "PATCH", { name: form.get("name"), structure_code: form.get("structure_code"), frequency: form.get("frequency"),
        pay_day: Number(form.get("pay_day")), status: form.get("status"), description: String(form.get("description") ?? "").trim() || null,
        reason: form.get("reason"), expected_version: group.version });
      onDone(`${group.name} updated.`);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <Modal title={`Edit ${group.name}`} onClose={onClose} icon="edit" onSubmit={submit}
    footer={<><button type="button" className="btn" onClick={onClose}>Cancel</button><button type="submit" className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button></>}>
    <div className="form three">
      {error && <div className="full"><Alert text={error} /></div>}
      <label className={`${L} full`}>Name<input {...F} name="name" required minLength={2} maxLength={160} defaultValue={group.name} /></label>
      <label className={`${L} full`}>Salary structure<select {...F} name="structure_code" defaultValue={group.structure_code}>
        {structures.map(item => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}</select>
        <span className="hint">Changing it applies the new structure to everyone in this group.</span></label>
      <label className={L}>Pay cycle<select {...F} name="frequency" defaultValue={group.frequency}>{Object.entries(FREQUENCY).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
      <label className={L}>Pay day<input {...F} name="pay_day" type="number" min={1} max={31} defaultValue={group.pay_day} /></label>
      <label className={L}>Status<select {...F} name="status" defaultValue={group.status}><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
      <label className={`${L} full`}>Description<input {...F} name="description" maxLength={1000} defaultValue={group.description ?? ""} /></label>
      <label className={`${L} full`}>Reason for the change<input {...F} name="reason" required minLength={3} maxLength={1000} /></label>
    </div>
  </Modal>;
}

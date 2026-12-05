"use client";

// Shifts & Overtime. No prototype page of its own: styled in the language of new screens/attendance.html
// (ph, pill tabs, card flush + toolbar + table, chips, modal). Data, API calls and flows are unchanged.
import { useCallback, useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty as KitEmpty, HvDialog, HvTabs, Notice, PhotoAvatar, kit } from "@/features/hr-operations/hv-kit";
import sh from "./shifts.module.css";

type Shift = { id: string; code: string; name: string; start_time: string; end_time: string; break_minutes: number; grace_minutes: number;
  half_day_minutes: number; overtime_after_minutes: number; weekly_offs: number[]; color: string; active: boolean; working_minutes: number };
type Person = { id: string; name: string; employeeCode: string };
type RosterRow = { employee: Person; shift: Shift | null; from: string | null; until: string | null };
type DayRow = { employee_id: string; employee?: Person; date: string; shift: { code: string; name: string; start: string; end: string; color: string } | null;
  weekly_off: boolean; check_in: string | null; check_out: string | null; late_minutes: number; early_minutes: number; worked_minutes: number; overtime_minutes: number; status: string };
type Overtime = { id: string; employee: Person | null; work_date: string; minutes: number; recorded_minutes: number; reason: string; status: string;
  approved_minutes: number | null; decision_note: string | null };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const STATUS: Record<string, { label: string; tone: string }> = {
  present: { label: "Present", tone: "green" }, late: { label: "Late", tone: "amber" },
  half_day: { label: "Half day", tone: "amber" }, short: { label: "Short hours", tone: "red" },
  absent: { label: "Absent", tone: "red" }, off: { label: "Weekly off", tone: "blue" },
  incomplete: { label: "No check-out", tone: "" },
  not_yet: { label: "Not checked in yet", tone: "grey" },
  pending: { label: "Waiting", tone: "amber" }, approved: { label: "Approved", tone: "green" },
  rejected: { label: "Rejected", tone: "red" },
};
const hm = (minutes: number) => minutes ? `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, "0")}m` : "—";
const clock = (iso: string | null) => iso ? new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—";
const day = (iso: string) => new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" });
const todayIso = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);
const addDays = (iso: string, days: number) => new Date(new Date(`${iso}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10);

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/shifts${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => (d.msg ?? "").replace(/^Value error, /, "")).join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "This could not be saved. Check the details and try again.");
  }
  return value as T;
}

function Badge({ status }: { status: string }) {
  const s = STATUS[status] ?? { label: status, tone: "grey" };
  return <span className={`chip dot ${s.tone}`.trim()}>{s.label}</span>;
}

function Empty({ icon, title, text }: { icon: string; title: string; text: string }) {
  return <KitEmpty icon={icon}><span><b className={sh.emptyTitle}>{title}</b> {text}</span></KitEmpty>;
}

const blank = { code: "", name: "", start_time: "09:00", end_time: "18:00", break_minutes: 60, grace_minutes: 15, half_day_minutes: 240, overtime_after_minutes: 30, weekly_offs: [5, 6], color: "#6366F1", active: true };

function ShiftForm({ initial, onClose, onSaved }: { initial: Shift | null; onClose: () => void; onSaved: (message: string) => void }) {
  const [form, setForm] = useState(initial ? { ...initial } : { ...blank }), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const set = (patch: Partial<typeof blank>) => setForm(f => ({ ...f, ...patch }));
  async function save() {
    setBusy(true); setError("");
    try {
      const body = { code: form.code, name: form.name, start_time: form.start_time, end_time: form.end_time, break_minutes: Number(form.break_minutes), grace_minutes: Number(form.grace_minutes),
        half_day_minutes: Number(form.half_day_minutes), overtime_after_minutes: Number(form.overtime_after_minutes), weekly_offs: form.weekly_offs, color: form.color, active: form.active };
      await api(initial ? `/${initial.id}` : "", initial ? "PUT" : "POST", body);
      onSaved(initial ? "Shift updated." : "Shift created. Assign it to employees in the Roster tab.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const number = (key: "break_minutes" | "grace_minutes" | "half_day_minutes" | "overtime_after_minutes", label: string, hint: string) =>
    <div className="f"><label htmlFor={`shift-${key}`}>{label}</label><input id={`shift-${key}`} type="number" min={0} className="input" value={form[key]} onChange={e => set({ [key]: Number(e.target.value) })} /><span className="hint">{hint}</span></div>;
  return <HvDialog page="attendance" wide label={initial ? "Edit shift" : "New shift"} icon={initial ? "edit" : "plus"} title={initial ? "Edit shift" : "New shift"}
    sub="Working hours, grace, overtime rule and weekly offs" onClose={onClose}
    footer={<><button type="button" onClick={onClose} className="btn">Cancel</button>
      <button type="button" className="btn primary" disabled={busy || form.name.trim().length < 2 || !form.code} onClick={() => void save()}>{busy ? "Saving…" : "Save shift"}</button></>}>
    <div className="form three">
      {error && <div className="full"><Notice error={error} /></div>}
      <div className="f" style={{ gridColumn: "span 2" }}><label htmlFor="shift-name">Name</label><input id="shift-name" className="input" maxLength={120} value={form.name} onChange={e => set({ name: e.target.value })} placeholder="General shift" /></div>
      <div className="f"><label htmlFor="shift-code">Code</label><input id="shift-code" className="input" maxLength={20} value={form.code} onChange={e => set({ code: e.target.value.toUpperCase() })} placeholder="GEN" /></div>
      <div className="f"><label htmlFor="shift-start">Starts</label><input id="shift-start" type="time" className="input" value={form.start_time} onChange={e => set({ start_time: e.target.value })} /></div>
      <div className="f"><label htmlFor="shift-end">Ends</label><input id="shift-end" type="time" className="input" value={form.end_time} onChange={e => set({ end_time: e.target.value })} /></div>
      <div className="f"><label htmlFor="shift-colour">Colour</label><input id="shift-colour" type="color" className={`input ${sh.colour}`} value={form.color} onChange={e => set({ color: e.target.value })} /></div>
      {form.end_time < form.start_time && <div className="full"><span className="chip blue"><HvIcon name="clock" />Night shift: ends the next morning.</span></div>}
      <div className={`full ${sh.fourCol}`}>{number("break_minutes", "Break (minutes)", "Not counted as work")}{number("grace_minutes", "Grace (minutes)", "Late only after this")}
        {number("half_day_minutes", "Half day below (minutes)", "Less work than this is a short day")}{number("overtime_after_minutes", "Overtime after (minutes)", "Extra time that counts as overtime")}</div>
      <div className="f full"><label>Weekly offs</label><div className={sh.days}>{WEEKDAYS.map((label, index) => { const on = form.weekly_offs.includes(index); return <button key={label} type="button" aria-pressed={on}
        onClick={() => set({ weekly_offs: on ? form.weekly_offs.filter(d => d !== index) : [...form.weekly_offs, index].sort() })}
        className={on ? "on" : undefined}>{label}</button>; })}</div></div>
      {initial && <label className={`full ${kit.checkRow}`}><input type="checkbox" className="chk" checked={form.active} onChange={e => set({ active: e.target.checked })} />Active (can be assigned)</label>}
    </div>
  </HvDialog>;
}

function ShiftsTab({ shifts, reload }: { shifts: Shift[]; reload: (message: string) => void }) {
  const [editing, setEditing] = useState<Shift | null | "new">(null);
  return <section className="card">
    <div className="ch"><h3>Shifts</h3><span className="chip">{shifts.length}</span>
      <div className="r"><button type="button" className="btn primary sm" onClick={() => setEditing("new")}><HvIcon name="plus" />New shift</button></div></div>
    {!shifts.length ? <Empty icon="clock" title="No shifts yet" text="Create your working hours, for example a 9 to 6 general shift." /> :
      <div className={sh.grid}>{shifts.map(shift => { const night = shift.end_time < shift.start_time;
        return <article key={shift.id} className={`${sh.shift} ${shift.active ? "" : sh.inactive}`}>
          <div className={sh.shiftHead}><span className={`sq ${sh.swatch}`} style={{ backgroundColor: shift.color }}><HvIcon name={night ? "star" : "clock"} /></span>
            <div className={sh.shiftName}><b>{shift.name}</b><small>{shift.code}{shift.active ? "" : " · inactive"}</small></div>
            <button type="button" aria-label={`Edit ${shift.name}`} onClick={() => setEditing(shift)} className="ibtn"><HvIcon name="edit" /></button></div>
          <p className={sh.hours}>{shift.start_time} – {shift.end_time}{night && <span className="chip blue">next day</span>}</p>
          <dl className={sh.dl}><dt>Working</dt><dd><b>{hm(shift.working_minutes)}</b></dd>
            <dt>Break</dt><dd>{shift.break_minutes} min</dd><dt>Grace</dt><dd>{shift.grace_minutes} min</dd>
            <dt>Overtime after</dt><dd>{shift.overtime_after_minutes} min</dd></dl>
          <div className={sh.week}>{WEEKDAYS.map((label, index) => <span key={label} className={shift.weekly_offs.includes(index) ? sh.off : undefined}>{label[0]}</span>)}</div>
        </article>; })}</div>}
    {editing && <ShiftForm initial={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={message => { setEditing(null); reload(message); }} />}
  </section>;
}

function RosterTab({ shifts, onNotice }: { shifts: Shift[]; onNotice: (message: string) => void }) {
  const [on, setOn] = useState(todayIso()), [rows, setRows] = useState<RosterRow[] | null>(null), [picked, setPicked] = useState<string[]>([]);
  const [shiftId, setShiftId] = useState(""), [from, setFrom] = useState(todayIso()), [until, setUntil] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<{ rows: RosterRow[] }>(`/roster?on=${on}&scope=all`).then(r => setRows(r.rows)).catch(e => setError((e as Error).message)), [on]);
  useEffect(() => {
    let active = true;
    api<{ rows: RosterRow[] }>(`/roster?on=${on}&scope=all`).then(r => { if (active) setRows(r.rows); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [on]);
  async function assign() {
    setBusy(true); setError("");
    try { await api("/assignments", "POST", { employee_ids: picked, shift_id: shiftId, start_date: from, end_date: until || null }); setPicked([]); onNotice(`Shift assigned to ${picked.length} employee${picked.length === 1 ? "" : "s"}.`); await load(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const all = rows?.length && picked.length === rows.length;
  return <>
    <Notice error={error} />
    <section className="card flush">
    <div className="ch"><h3>Roster</h3><p>A later assignment overrides an earlier one for its dates.</p>
      <div className="r"><label className={sh.inlineLabel}>Showing shifts on<input type="date" className="input" value={on} onChange={e => setOn(e.target.value)} /></label></div></div>
    <div className={`toolbar ${sh.assign}`}>
      <div className={`f ${sh.wide}`}><label htmlFor="roster-shift">Shift</label><select id="roster-shift" className="input" value={shiftId} onChange={e => setShiftId(e.target.value)}><option value="">Choose shift</option>{shifts.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name} ({s.start_time}–{s.end_time})</option>)}</select></div>
      <div className="f"><label htmlFor="roster-from">From</label><input id="roster-from" type="date" className="input" value={from} onChange={e => setFrom(e.target.value)} /></div>
      <div className="f"><label htmlFor="roster-until">Until <span className="hint">(optional)</span></label><input id="roster-until" type="date" className="input" min={from} value={until} onChange={e => setUntil(e.target.value)} /></div>
      <button type="button" className="btn primary" disabled={busy || !shiftId || !picked.length} onClick={() => void assign()}>Assign to {picked.length || "selected"}</button>
    </div>
    {rows === null ? <div className={sh.pad}><KitEmpty icon="clock">Loading…</KitEmpty></div> : !rows.length ? <div className={sh.pad}><Empty icon="users" title="No employees" text="Active employees appear here." /></div> :
      <div className="tw"><table>
        <thead><tr><th style={{ width: 40 }}><input type="checkbox" aria-label="Select all" className="chk" checked={!!all} onChange={e => setPicked(e.target.checked ? rows.map(r => r.employee.id) : [])} /></th>
          <th>Employee</th><th>Shift</th><th>Since</th><th>Until</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.employee.id}>
          <td><input type="checkbox" aria-label={`Select ${row.employee.name}`} className="chk" checked={picked.includes(row.employee.id)} onChange={e => setPicked(p => e.target.checked ? [...p, row.employee.id] : p.filter(id => id !== row.employee.id))} /></td>
          <td><div className="who"><PhotoAvatar name={row.employee.name} /><div><b>{row.employee.name}</b><small>{row.employee.employeeCode}</small></div></div></td>
          <td>{row.shift ? <span className={kit.type}><span className={kit.sw} style={{ backgroundColor: row.shift.color }} />{row.shift.name} <span className={kit.muted}>{row.shift.start_time}–{row.shift.end_time}</span></span> : <span className="chip amber">No shift</span>}</td>
          <td>{row.from ? day(row.from) : "—"}</td><td>{row.until ? day(row.until) : row.shift ? "Ongoing" : "—"}</td></tr>)}</tbody></table></div>}
    </section>
  </>;
}

function AttendanceTab({ scope }: { scope: "all" | "team" }) {
  const [start, setStart] = useState(addDays(todayIso(), -6)), [end, setEnd] = useState(todayIso()), [error, setError] = useState("");
  const [loaded, setLoaded] = useState<{ key: string; rows: DayRow[] } | null>(null), [onlyIssues, setOnlyIssues] = useState(true);
  const key = `${start}|${end}|${scope}`;
  useEffect(() => { let active = true; api<{ rows: DayRow[] }>(`/attendance?start=${start}&end=${end}&scope=${scope}`).then(v => { if (active) setLoaded({ key: `${start}|${end}|${scope}`, rows: v.rows }); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [start, end, scope]);
  // Show the loading state until the data for the current range arrives.
  const data = loaded?.key === key ? loaded : null;
  const rows = useMemo(() => (data?.rows ?? []).filter(r => !onlyIssues || r.late_minutes || r.early_minutes || r.overtime_minutes || ["half_day", "short", "incomplete"].includes(r.status)).sort((a, b) => b.date.localeCompare(a.date)), [data, onlyIssues]);
  return <>
    <Notice error={error} />
    <section className="card flush">
    <div className="toolbar"><label className={sh.inlineLabel}>From<input type="date" className="input" value={start} max={end} onChange={e => setStart(e.target.value)} /></label>
      <label className={sh.inlineLabel}>To<input type="date" className="input" value={end} min={start} onChange={e => setEnd(e.target.value)} /></label>
      <label className={kit.checkRow}><input type="checkbox" className="chk" checked={onlyIssues} onChange={e => setOnlyIssues(e.target.checked)} />Only late, early, short or overtime</label>
      {data && <span className={`${kit.right} ${kit.muted}`}>{rows.length} row{rows.length === 1 ? "" : "s"}</span>}</div>
    {data === null ? <div className={sh.pad}><KitEmpty icon="clock">Loading…</KitEmpty></div> : !rows.length ? <div className={sh.pad}><Empty icon="clock" title="Nothing to show" text={onlyIssues ? "No late arrivals, early exits or overtime in this period." : "No attendance in this period."} /></div> :
      <div className="tw"><table>
        <thead><tr><th>Employee</th><th>Day</th><th>Shift</th><th>In / Out</th><th>Worked</th><th>Late</th><th>Early</th><th>Overtime</th><th>Status</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.employee_id + row.date}>
          <td><div className="who"><PhotoAvatar name={row.employee?.name ?? ""} /><b>{row.employee?.name}</b></div></td><td>{day(row.date)}</td>
          <td>{row.shift ? <span className={kit.type}><span className={kit.sw} style={{ backgroundColor: row.shift.color }} />{row.shift.code}</span> : <span className={kit.muted}>None</span>}</td>
          <td className={kit.num}>{clock(row.check_in)} – {clock(row.check_out)}</td><td className={kit.num}>{hm(row.worked_minutes)}</td>
          <td className={`${kit.num} ${row.late_minutes ? sh.late : sh.nil}`}>{hm(row.late_minutes)}</td>
          <td className={`${kit.num} ${row.early_minutes ? sh.early : sh.nil}`}>{hm(row.early_minutes)}</td>
          <td className={`${kit.num} ${row.overtime_minutes ? sh.ot : sh.nil}`}>{hm(row.overtime_minutes)}</td><td><Badge status={row.status} /></td></tr>)}</tbody></table></div>}
    </section>
  </>;
}

/** Pending overtime claims for HR (all) or a manager (team), with approve or reject. */
export function OvertimeQueue({ scope, title }: { scope: "all" | "team"; title?: string }) {
  const [rows, setRows] = useState<Overtime[] | null>(null), [minutes, setMinutes] = useState<Record<string, string>>({});
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Overtime[]>(`/overtime?scope=${scope}&status=pending`), [scope]);
  useEffect(() => { let active = true; load().then(v => { if (active) setRows(v); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } }); return () => { active = false; }; }, [load]);
  async function decide(row: Overtime, approve: boolean) {
    let note = "";
    if (!approve) { note = window.prompt("Why is this overtime rejected?") ?? ""; if (note.trim().length < 3) return; }
    setBusy(true); setError(""); setNotice("");
    try { await api(`/overtime/${row.id}/decision`, "POST", { approve, note, minutes: approve && minutes[row.id] ? Number(minutes[row.id]) : null }); setNotice(approve ? "Overtime approved." : "Overtime rejected."); setRows(await load()); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const body = <>
    <Notice error={error} notice={notice} />
    {rows === null ? <KitEmpty icon="clock">Loading…</KitEmpty> : !rows.length ? <Empty icon="clock" title="No overtime waiting" text="Claims from employees appear here." /> :
      <div>{rows.map(row => <article key={row.id} className={`${kit.item} ${sh.ot3}`}>
        <span className="sq"><HvIcon name="clock" /></span>
        <div className={sh.otBody}><div className={kit.itemHead}><b>{row.employee?.name}</b><span className={kit.muted}>{row.employee?.employeeCode}</span></div>
          <p className={sh.otMeta}>{day(row.work_date)} · claimed <b className={sh.otClaim}>{hm(row.minutes)}</b> · attendance shows {hm(row.recorded_minutes)}</p>
          {row.reason && <p className={kit.itemText}>{row.reason}</p>}</div>
        <div className={sh.otActs}>
          <label className={sh.inlineLabel}>Approve minutes<input type="number" min={1} max={row.minutes} placeholder={String(row.minutes)} value={minutes[row.id] ?? ""} onChange={e => setMinutes(m => ({ ...m, [row.id]: e.target.value }))} className={`input ${sh.mins}`} /></label>
          <button type="button" disabled={busy} onClick={() => void decide(row, true)} className="btn sm ok"><HvIcon name="check" />Approve</button>
          <button type="button" disabled={busy} onClick={() => void decide(row, false)} className="btn sm no">Reject</button></div>
      </article>)}</div>}
  </>;
  // Inside the Shifts workspace the card heading comes from the caller; on its own it is its own card.
  if (!title) return <div className="hv" data-page="attendance" aria-label="Overtime approvals">{body}</div>;
  return <div className="hv" data-page="attendance"><section className="card" aria-label={title}>
    <div className="ch"><h3>{title}</h3></div>
    <div className={kit.stackGap}>{body}</div>
  </section></div>;
}

/** HR workspace: shift master, roster, daily attendance against shifts and overtime approvals. */
export function ShiftsWorkspace() {
  const [tab, setTab] = useState<"shifts" | "roster" | "attendance" | "overtime">("shifts"), [shifts, setShifts] = useState<Shift[] | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState("");
  const load = useCallback(() => api<Shift[]>("").then(setShifts).catch(e => setError((e as Error).message)), []);
  useEffect(() => {
    let active = true;
    api<Shift[]>("").then(v => { if (active) setShifts(v); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const tabs = [["shifts", "Shifts"], ["roster", "Roster"], ["attendance", "Daily attendance"], ["overtime", "Overtime approvals"]] as const;
  return <div className="hv" data-page="attendance">
    <div className="ph"><div><h1>Shifts &amp; Overtime</h1>
      <p>Set working hours, assign shifts, see late arrivals, early exits and overtime against each shift, and approve overtime claims.</p></div></div>
    <Notice error={error} notice={notice} />
    <HvTabs label="Shifts and overtime" items={tabs} value={tab} onChange={key => { setTab(key); setNotice(""); }} />
    {shifts === null ? !error && <KitEmpty icon="clock">Loading…</KitEmpty> : <>
      {tab === "shifts" && <ShiftsTab shifts={shifts} reload={message => { setNotice(message); void load(); }} />}
      {tab === "roster" && <RosterTab shifts={shifts} onNotice={setNotice} />}
      {tab === "attendance" && <AttendanceTab scope="all" />}
      {tab === "overtime" && <section className="card"><div className="ch"><h3>Overtime approvals</h3><p>Pending overtime claims. Approve fewer minutes by entering them before approving.</p></div><OvertimeQueue scope="all" /></section>}
    </>}
  </div>;
}

/** Employee: this week's shifts, overtime the attendance shows, and their overtime claims. */
export function MyShiftsAndOvertime({ showEmpty = false }: { showEmpty?: boolean } = {}) {
  const [schedule, setSchedule] = useState<{ date: string; shift: Shift | null; weekly_off: boolean }[] | null>(null);
  const [suggested, setSuggested] = useState<{ date: string; overtime_minutes: number }[]>([]), [claims, setClaims] = useState<Overtime[]>([]);
  const [reason, setReason] = useState<Record<string, string>>({}), [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  const fetchAll = useCallback(() => Promise.all([api<typeof schedule>("/my-schedule?days=7"), api<typeof suggested>("/overtime/suggestions"), api<Overtime[]>("/overtime?scope=self")]), []);
  const load = useCallback(async () => { const [s, o, c] = await fetchAll(); setSchedule(s); setSuggested(o); setClaims(c); }, [fetchAll]);
  useEffect(() => {
    let active = true;
    fetchAll().then(([s, o, c]) => { if (active) { setSchedule(s); setSuggested(o); setClaims(c); } }).catch(() => { if (active) setSchedule([]); });
    return () => { active = false; };
  }, [fetchAll]);
  async function claim(date: string, minutes: number) {
    setBusy(true); setError(""); setNotice("");
    try { await api("/overtime", "POST", { work_date: date, minutes, reason: reason[date] }); setNotice("Overtime claimed. Your manager will review it."); await load(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  if (!schedule || (!schedule.some(d => d.shift) && !suggested.length && !claims.length)) return showEmpty
    ? <div className="hv" data-page="attendance"><section aria-label="My shifts and overtime" className="card">
      <div className="ch"><h3>My shifts &amp; overtime</h3></div>
      <KitEmpty icon="clock">{schedule ? "You have no shift assigned, so standard office hours apply (Monday to Friday). Overtime you can claim will appear here." : "Loading your shifts…"}</KitEmpty></section></div>
    : null;
  return <div className="hv" data-page="attendance"><section aria-label="My shifts and overtime" className={`card ${kit.stackGap}`}>
    <div className="ch" style={{ marginBottom: 0 }}><h3>My shifts &amp; overtime</h3></div>
    <Notice error={error} notice={notice} />
    {schedule.some(d => d.shift) && <div className={sh.myWeek}>{schedule.map(d => <div key={d.date} className={d.weekly_off || !d.shift ? sh.myOff : undefined}>
      <small>{day(d.date).split(",")[0]}</small>
      {d.weekly_off ? <p>Off</p> : d.shift ? <><span className={kit.sw} style={{ backgroundColor: d.shift.color }} /><b className={kit.num}>{d.shift.start_time}</b><small className={kit.num}>{d.shift.end_time}</small></> : <p>—</p>}</div>)}</div>}
    {suggested.length > 0 && <div className={kit.stackGap}><p className="sect">Overtime you can claim</p>
      {suggested.map(s => <div key={s.date} className={sh.suggest}>
        <p><b>{day(s.date)}</b> · {hm(s.overtime_minutes)} beyond your shift</p>
        <input aria-label={`Reason for ${s.date}`} placeholder="What did you work on?" maxLength={1000} value={reason[s.date] ?? ""} onChange={e => setReason(r => ({ ...r, [s.date]: e.target.value }))} className={`input ${kit.grow}`} />
        <button type="button" className="btn primary sm" disabled={busy || (reason[s.date] ?? "").trim().length < 3} onClick={() => void claim(s.date, s.overtime_minutes)}>Claim</button></div>)}</div>}
    {claims.length > 0 && <div className={kit.stackGap}><p className="sect">My overtime claims</p>
      <div className="list">{claims.map(c => <div key={c.id} className="li"><div className="t"><b>{day(c.work_date)} · {hm(c.approved_minutes ?? c.minutes)}</b></div><Badge status={c.status} /></div>)}</div></div>}
  </section></div>;
}

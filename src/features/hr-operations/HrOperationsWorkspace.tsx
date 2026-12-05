"use client";

// HR operations. No prototype page of its own: styled in the language of new screens/attendance.html
// (ph, pill tabs, cards with ch, form grids, tiles, card flush tables, info notices). Data, API calls,
// confirmations and messages are unchanged.
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Empty, HvTabs, Notice, PhotoAvatar, kit } from "./hv-kit";

type Holiday = { id: string; name: string; date: string };
type Run = { id: string; kind: string; period: string; employees: number; created_at: string; details: Record<string, unknown> };
type Announcement = { id: string; title: string; body: string; tag: string; department: string | null; isActive: boolean; publishedAt: string };
export type Correction = { id: string; work_date: string; check_in: string; check_out: string | null; reason: string; status: string; decision_note: string | null; employee: { name: string; employeeCode: string } | null };
type ImportProblem = { row: number; employeeCode: string; errors: string[] };

const statusTone: Record<string, string> = { pending: "amber", approved: "green", rejected: "red" };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/hr-operations${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  if (response.status === 204) return undefined as T;
  const value = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : value.detail?.message ?? "The request could not be completed. Check the entries and try again.");
  return value as T;
}
const day = (value: string) => new Date(value.length === 10 ? `${value}T00:00:00` : value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const clock = (value: string | null) => value ? new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" }) : "—";

function useNotice() {
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true); setError(""); setNotice("");
    try { await action(); setNotice(message); return true; } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }
  const banner = <Notice error={error} notice={notice} />;
  return { run, busy, banner, setError };
}

function Holidays() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [rows, setRows] = useState<Holiday[]>([]);
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Holiday[]>(`/holidays?year=${year}`), [year]);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [load, setError]);
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    if (await run(() => api("/holidays", "POST", { name: data.get("name"), date: data.get("date") }), "Holiday added.")) { form.reset(); setRows(await load()); }
  }
  return <section className={`card ${kit.stackGap}`} aria-label="Holidays">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Company holidays</h3>
      <p>Holidays are excluded when leave days are counted, and appear on the leave calendar and employee dashboards.</p>
      <div className="r"><label className={kit.inlineLabel}>Year <select value={year} onChange={e => setYear(Number(e.target.value))} className="input">{[-1, 0, 1].map(offset => <option key={offset}>{new Date().getFullYear() + offset}</option>)}</select></label></div></div>
    {banner}
    <form onSubmit={add} className={kit.rowEnd}>
      <div className={`f ${kit.grow}`}><label htmlFor="hol-name">Holiday name</label><input id="hol-name" name="name" required minLength={2} maxLength={200} className="input" /></div>
      <div className="f" style={{ width: 224 }}><label htmlFor="hol-date">Date</label><input id="hol-date" name="date" type="date" required className="input" /></div>
      <button disabled={busy} className="btn primary"><HvIcon name="plus" />Add holiday</button>
    </form>
    {rows.length ? <ul className={kit.tiles}>{rows.map(row => <li key={row.id} className={kit.tile}><span className="sq"><HvIcon name="star" /></span><span><b>{row.name}</b><small>{day(row.date)}</small></span>
      <button type="button" disabled={busy} className={`btn sm no`} onClick={() => void run(() => api(`/holidays/${row.id}`, "DELETE"), "Holiday removed.").then(async ok => { if (ok) setRows(await load()); })}>Remove</button></li>)}</ul>
      : <Empty icon="cal">No holidays added for {year}.</Empty>}
  </section>;
}

function Accrual() {
  const [runs, setRuns] = useState<Run[]>([]);
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Run[]>("/leave-accrual/runs"), []);
  useEffect(() => { let active = true; load().then(value => { if (active) setRuns(value); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [load, setError]);
  const now = new Date(), thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  async function monthly(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const period = String(new FormData(event.currentTarget).get("period"));
    if (!window.confirm(`Credit monthly leave for ${period} to every working employee? Each month can be run only once.`)) return;
    if (await run(() => api("/leave-accrual/monthly", "POST", { period }), `Leave accrued for ${period}.`)) setRuns(await load());
  }
  async function carry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget), year = Number(data.get("from_year"));
    if (!window.confirm(`Carry unused ${year} leave into ${year + 1}, up to ${data.get("max_days")} day(s) per leave type?`)) return;
    if (await run(() => api("/leave-accrual/carry-forward", "POST", { from_year: year, max_days: Number(data.get("max_days")) }), "Carry-forward completed.")) setRuns(await load());
  }
  return <>
    <section className={`card ${kit.stackGap}`} aria-label="Leave accrual">
      <div className="ch" style={{ marginBottom: 0 }}><h3>Leave accrual</h3>
        <p>Monthly accrual credits one twelfth of each leave type&apos;s days per year to every active, probation or on-leave employee. Approved leave is deducted from the balance automatically.</p></div>
      {banner}
      <div className={kit.pair}>
        <form onSubmit={monthly} className={kit.item}><div className={kit.itemHead}><span className="sq"><HvIcon name="cal" /></span><b>Monthly accrual</b></div>
          <div className={kit.rowEnd} style={{ marginTop: 12 }}><div className={`f ${kit.grow}`}><label htmlFor="acc-period">Month</label><input id="acc-period" name="period" type="month" required max={thisMonth} defaultValue={thisMonth} className="input" /></div>
          <button disabled={busy} className="btn primary">Run accrual</button></div></form>
        <form onSubmit={carry} className={kit.item}><div className={kit.itemHead}><span className="sq"><HvIcon name="refresh" /></span><b>Year-end carry-forward</b></div>
          <div className={kit.rowEnd} style={{ marginTop: 12 }}><div className={`f ${kit.grow}`}><label htmlFor="acc-year">From year</label><input id="acc-year" name="from_year" type="number" required defaultValue={now.getFullYear()} min={2000} max={now.getFullYear()} className="input" /></div>
            <div className={`f ${kit.grow}`}><label htmlFor="acc-max">Maximum days</label><input id="acc-max" name="max_days" type="number" required defaultValue={10} min={0} max={366} step="0.5" className="input" /></div>
          <button disabled={busy} className="btn primary">Carry forward</button></div></form>
      </div>
    </section>
    <section className="card flush" aria-label="Run history">
      <div className="ch"><h3>Run history</h3></div>
      {runs.length ? <div className="tw" style={{ marginTop: 14 }}><table><thead><tr><th>Run</th><th>Employees</th><th>Date</th></tr></thead><tbody>{runs.map(row => <tr key={row.id}><td><b>{row.kind === "monthly" ? `Monthly accrual ${row.period}` : `Carry-forward from ${row.period}`}</b></td><td className={kit.num}>{row.employees} employee(s)</td><td>{day(row.created_at)}</td></tr>)}</tbody></table></div>
        : <div className={kit.pad}><Empty icon="clock">No accrual has been run yet.</Empty></div>}
    </section>
  </>;
}

export function CorrectionQueue({ scope, title }: { scope: "team" | "all"; title: string }) {
  const [rows, setRows] = useState<Correction[] | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Correction[]>(`/attendance-corrections?scope=${scope}`), [scope]);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) { setError((e as Error).message); setRows([]); } }); return () => { active = false; }; }, [load, setError]);
  async function decide(row: Correction, approve: boolean) {
    if (await run(() => api(`/attendance-corrections/${row.id}/decision`, "POST", { approve, note: notes[row.id] ?? "" }), approve ? "Correction approved and attendance updated." : "Correction rejected.")) setRows(await load());
  }
  if (rows === null) return <div className="hv" data-page="attendance"><Empty icon="clock">Loading corrections…</Empty></div>;
  return <div className="hv" data-page="attendance"><section className={`card ${kit.stackGap}`} aria-label={title}>
    <div className="ch" style={{ marginBottom: 0 }}><h3>{title}</h3></div>
    {banner}
    {!rows.length ? <Empty icon="check">No attendance correction requests.</Empty> : <div>{rows.map(row => <div key={row.id} className={kit.item}>
      <div className={kit.itemHead}><PhotoAvatar name={row.employee?.name ?? "E"} /><b>{row.employee?.name ?? "Employee"}</b><span className={kit.muted}>· {day(row.work_date)}</span><span className={`chip dot ${statusTone[row.status] ?? "grey"} ${kit.cap}`}>{row.status}</span></div>
      <p className={kit.itemText}>Requested <b>{clock(row.check_in)} – {clock(row.check_out)} IST</b> · {row.reason}</p>
      {row.decision_note && <p className={kit.muted} style={{ marginTop: 4 }}>Note: {row.decision_note}</p>}
      {row.status === "pending" && <div className={kit.itemActs}>
        <div className={`f ${kit.grow}`}><label htmlFor={`cor-note-${row.id}`}>Note (required to reject)</label><input id={`cor-note-${row.id}`} value={notes[row.id] ?? ""} onChange={e => setNotes(current => ({ ...current, [row.id]: e.target.value }))} maxLength={1000} className="input" /></div>
        <button type="button" disabled={busy} className="btn ok" onClick={() => void decide(row, true)}>Approve</button>
        <button type="button" disabled={busy || (notes[row.id] ?? "").trim().length < 3} className="btn no" onClick={() => void decide(row, false)}>Reject</button>
      </div>}
    </div>)}</div>}
  </section></div>;
}

/** The signed-in employee's correction requests and a form to raise one. */
export function MyCorrections() {
  const [rows, setRows] = useState<Correction[]>([]);
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Correction[]>("/attendance-corrections?scope=mine"), []);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [load, setError]);
  const today = new Date().toISOString().slice(0, 10);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    const body = { work_date: data.get("work_date"), check_in: data.get("check_in"), check_out: data.get("check_out") || null, reason: data.get("reason") };
    if (await run(() => api("/attendance-corrections", "POST", body), "Correction request sent to your manager.")) { form.reset(); setRows(await load()); }
  }
  return <div className="hv" data-page="attendance"><section className={`card ${kit.stackGap}`} aria-label="Attendance corrections">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Attendance correction</h3>
      <p>Forgot to check in or out? Request a correction for the last 31 days. Your manager or HR approves it before your attendance changes.</p></div>
    {banner}
    <form onSubmit={submit} className={kit.corrForm}>
      <div className="f"><label htmlFor="my-cor-date">Date</label><input id="my-cor-date" name="work_date" type="date" required max={today} className="input" /></div>
      <div className="f"><label htmlFor="my-cor-in">Check-in (IST)</label><input id="my-cor-in" name="check_in" type="time" required className="input" /></div>
      <div className="f"><label htmlFor="my-cor-out">Check-out (IST)</label><input id="my-cor-out" name="check_out" type="time" className="input" /></div>
      <div className="f"><label htmlFor="my-cor-reason">Reason</label><input id="my-cor-reason" name="reason" required minLength={5} maxLength={1000} className="input" /></div>
      <div className={kit.formEnd}><button disabled={busy} className="btn primary">Request correction</button></div>
    </form>
    {rows.length > 0 && <div className="list">{rows.map(row => <div key={row.id} className="li"><span className="sq"><HvIcon name="clock" /></span><div className="t"><b>{day(row.work_date)}</b><small>{clock(row.check_in)} – {clock(row.check_out)}{row.decision_note ? ` (${row.decision_note})` : ""}</small></div><span className={`chip dot ${statusTone[row.status] ?? "grey"} ${kit.cap}`}>{row.status}</span></div>)}</div>}
  </section></div>;
}

function Announcements() {
  const [rows, setRows] = useState<Announcement[]>([]);
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Announcement[]>("/announcements"), []);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [load, setError]);
  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    if (await run(() => api("/announcements", "POST", { title: data.get("title"), body: data.get("body"), tag: data.get("tag") || "General", department: data.get("department") || null }), "Announcement published to employee dashboards.")) { form.reset(); setRows(await load()); }
  }
  return <section className={`card ${kit.stackGap}`} aria-label="Announcements">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Announcements</h3></div>
    {banner}
    <form onSubmit={publish} className="form three">
      <div className="f"><label htmlFor="ann-title">Title</label><input id="ann-title" name="title" required minLength={3} maxLength={200} className="input" /></div>
      <div className="f"><label htmlFor="ann-tag">Tag</label><input id="ann-tag" name="tag" placeholder="General" maxLength={50} className="input" /></div>
      <div className="f"><label htmlFor="ann-dept">Department (optional)</label><input id="ann-dept" name="department" maxLength={200} className="input" /></div>
      <div className="f full"><label htmlFor="ann-body">Message</label><textarea id="ann-body" name="body" required minLength={3} maxLength={5000} rows={3} /></div>
      <div className={kit.formEnd}><button disabled={busy} className="btn primary"><HvIcon name="send" />Publish</button></div>
    </form>
    {rows.length ? <div>{rows.map(row => <div key={row.id} className={`${kit.item} ${kit.ann}`}>
      <span className="sq"><HvIcon name="msg" /></span>
      <div style={{ minWidth: 0 }}><div className={kit.itemHead}><b>{row.title}</b><span className={kit.muted}>· {row.tag} · {day(row.publishedAt)}</span>{!row.isActive && <span className="chip grey">Hidden</span>}</div><p className={kit.itemText}>{row.body}</p></div>
      <div className={kit.row}><button type="button" disabled={busy} className="btn sm" onClick={() => void run(() => api(`/announcements/${row.id}`, "PATCH", { isActive: !row.isActive }), row.isActive ? "Announcement hidden." : "Announcement shown again.").then(async ok => { if (ok) setRows(await load()); })}>{row.isActive ? "Hide" : "Show"}</button>
        <button type="button" disabled={busy} className="btn sm no" onClick={() => { if (window.confirm("Delete this announcement?")) void run(() => api(`/announcements/${row.id}`, "DELETE"), "Announcement deleted.").then(async ok => { if (ok) setRows(await load()); }); }}>Delete</button></div>
    </div>)}</div> : <Empty icon="msg">No announcements yet.</Empty>}
  </section>;
}

// A file download from the API, not a page navigation.
const templateUrl = "/api/hr-operations/employees/import-template";

function ImportEmployees() {
  const [file, setFile] = useState<File | null>(null);
  const [problems, setProblems] = useState<ImportProblem[]>([]);
  const [checked, setChecked] = useState<number | null>(null);
  const [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  async function send(dryRun: boolean) {
    if (!file) return;
    setBusy(true); setError(""); setNotice(""); setProblems([]);
    const form = new FormData(); form.append("file", file); form.append("dry_run", String(dryRun));
    try {
      const response = await fetch("/api/hr-operations/employees/import", { method: "POST", body: form });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) { setChecked(null); setProblems(value.detail?.rows ?? []); throw new Error(typeof value.detail === "string" ? value.detail : value.detail?.message ?? "Import failed."); }
      if (dryRun) { setChecked(value.employees); setNotice(`${value.employees} employee(s) are ready to import. Nothing has been saved yet.`); }
      else { setChecked(null); setFile(null); setNotice(`${value.employees} employee(s) imported.`); }
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  return <section className={`card ${kit.stackGap}`} aria-label="Import employees">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Import employees</h3>
      <p>Upload a CSV made from the template. Every row is checked first; if any row has a problem, nothing is saved. Departments and job titles must already exist.</p></div>
    <Notice error={error} notice={notice} />
    {problems.length > 0 && <ul className={kit.errList}>{problems.map(item => <li key={item.row}>Row {item.row}{item.employeeCode ? ` (${item.employeeCode})` : ""}: {item.errors.join("; ")}</li>)}</ul>}
    <div className={`file ${kit.file}`}>
      <span className="fi"><HvIcon name="file" /></span>
      <input type="file" accept=".csv,text/csv" aria-label="CSV file" onChange={e => { setFile(e.target.files?.[0] ?? null); setChecked(null); setProblems([]); setNotice(""); setError(""); }} />
      <a className="btn" href={templateUrl} download><HvIcon name="download" />Download the CSV template</a>
      <button type="button" disabled={busy || !file} className="btn" onClick={() => void send(true)}>Check file</button>
      <button type="button" disabled={busy || !file || checked === null} className="btn primary" onClick={() => void send(false)}><HvIcon name="upload" />Import {checked ?? ""} employee(s)</button>
    </div>
  </section>;
}

type Network = { cidr: string; label: string };
type Site = { id: string; name: string; latitude: number; longitude: number; radius_m: number; active: boolean; networks: Network[] };
type Mode = "location" | "network" | "either" | "both";
type Rule = { mode: Mode; exempt: { id: string; name: string; code: string }[]; active_sites: number; sites_with_networks: number };
type Person = { id: string; firstName: string; lastName: string; employeeCode: string; status: string };
type MyNetwork = { ip: string | null; public: boolean; site: string | null };

const modes: { id: Mode; title: string; text: string; icon: "pin" | "link" | "check" | "lock" }[] = [
  { id: "location", title: "Location only", text: "Within the radius of an office site.", icon: "pin" },
  { id: "network", title: "Office network only", text: "Connected to the office Wi-Fi or LAN.", icon: "link" },
  { id: "either", title: "Location or network", text: "Either one is enough. Recommended.", icon: "check" },
  { id: "both", title: "Location and network", text: "Both are required. Strictest.", icon: "lock" },
];

const shortIp = (cidr: string) => cidr.replace(/\/32$/, "");
const networkText = (site: Site) => site.networks.length ? site.networks.map(n => n.label ? `${n.label} (${shortIp(n.cidr)})` : shortIp(n.cidr)).join(", ") : "No office network";

function CheckInRule({ sites }: { sites: Site[] }) {
  const [rule, setRule] = useState<Rule | null>(null);
  const [mode, setMode] = useState<Mode>("location");
  const [exempt, setExempt] = useState<Rule["exempt"]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [pick, setPick] = useState("");
  const { run, busy, banner, setError } = useNotice();
  useEffect(() => {
    let active = true;
    api<Rule>("/attendance-rule").then(value => { if (active) { setRule(value); setMode(value.mode); setExempt(value.exempt); } }).catch(e => { if (active) setError((e as Error).message); });
    fetch("/api/employees", { cache: "no-store" }).then(r => r.ok ? r.json() : []).then((rows: Person[]) => { if (active) setPeople(rows.filter(p => p.status !== "TERMINATED")); }).catch(() => undefined);
    return () => { active = false; };
  }, [setError]);
  const withNetworks = sites.filter(site => site.active && site.networks.length).length;
  const needsNetwork = (mode === "network" || mode === "both") && !withNetworks;
  const dirty = !!rule && (rule.mode !== mode || rule.exempt.map(e => e.id).join() !== exempt.map(e => e.id).join());
  function addExempt() {
    const person = people.find(p => p.id === pick);
    if (person && !exempt.some(e => e.id === person.id)) setExempt(list => [...list, { id: person.id, name: `${person.firstName} ${person.lastName}`.trim(), code: person.employeeCode }]);
    setPick("");
  }
  async function save() {
    let saved: Rule | null = null;
    const ok = await run(async () => { saved = await api<Rule>("/attendance-rule", "PUT", { mode, exempt_employee_ids: exempt.map(e => e.id) }); }, "Check-in rule saved. It applies from the next check-in.");
    if (ok && saved) { const value: Rule = saved; setRule(value); setMode(value.mode); setExempt(value.exempt); }
  }
  const off = !sites.some(site => site.active);
  return <section className={`card ${kit.stackGap}`} aria-label="Check-in rule">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Check-in rule</h3>
      <p>How employees&apos; own check-in and check-out are verified. HR corrections are not affected.</p></div>
    {off && <div className="info amber"><HvIcon name="alert" /><span>No active work site yet, so employees can check in from anywhere. Add a site below to turn the rule on.</span></div>}
    {banner}
    <div role="radiogroup" aria-label="Check-in rule" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10 }}>
      {modes.map(item => <button key={item.id} type="button" role="radio" aria-checked={mode === item.id} onClick={() => setMode(item.id)} className={kit.tile}
        style={{ textAlign: "left", cursor: "pointer", borderColor: mode === item.id ? "var(--purple)" : undefined, background: mode === item.id ? "var(--purple-soft)" : undefined }}>
        <span className="sq"><HvIcon name={item.icon} /></span><span><b>{item.title}</b><small style={{ whiteSpace: "normal" }}>{item.text}</small></span>
      </button>)}
    </div>
    {needsNetwork && <div className="info amber"><HvIcon name="alert" /><span>Add the office network to a work site below before using this rule, so employees can still check in.</span></div>}
    <div className={kit.rowEnd}>
      <div className={`f ${kit.grow}`}><label htmlFor="exempt-pick">Exempt employees (remote or field staff can check in from anywhere)</label>
        <select id="exempt-pick" className="input" value={pick} onChange={e => setPick(e.target.value)}>
          <option value="">Select an employee…</option>
          {people.filter(p => !exempt.some(e => e.id === p.id)).map(p => <option key={p.id} value={p.id}>{`${p.firstName} ${p.lastName}`.trim()} · {p.employeeCode}</option>)}
        </select></div>
      <button type="button" className="btn" disabled={!pick} onClick={addExempt}><HvIcon name="plus" />Add</button>
      <button type="button" className="btn primary" disabled={busy || !dirty || needsNetwork} onClick={() => void save()}><HvIcon name="check" />Save rule</button>
    </div>
    {exempt.length > 0 && <div className={kit.row}>{exempt.map(person => <span key={person.id} className="chip">{person.name} · {person.code}
      <button type="button" aria-label={`Remove ${person.name}`} onClick={() => setExempt(list => list.filter(e => e.id !== person.id))} style={{ display: "inline-flex" }}><HvIcon name="x" /></button></span>)}</div>}
  </section>;
}

function SiteNetworks({ site, onSaved }: { site: Site; onSaved: () => void }) {
  const [items, setItems] = useState<Network[]>(site.networks);
  const [cidr, setCidr] = useState(""), [label, setLabel] = useState("");
  const [mine, setMine] = useState<MyNetwork | null>(null);
  const { run, busy, banner, setError } = useNotice();
  useEffect(() => { let active = true; api<MyNetwork>("/my-network").then(value => { if (active) setMine(value); }).catch(() => undefined); return () => { active = false; }; }, []);
  function useMine() {
    if (!mine?.ip) { setError("Your network address could not be detected."); return; }
    if (!mine.public) { setError(`This connection's address (${mine.ip}) is internal, not the office's public address. Use this button from the office on the live app.`); return; }
    setCidr(mine.ip); if (!label) setLabel("Office Wi-Fi");
  }
  function add() {
    if (!cidr.trim()) return;
    setItems(list => [...list, { cidr: cidr.trim(), label: label.trim() }]); setCidr(""); setLabel("");
  }
  async function save() {
    if (await run(() => api(`/work-sites/${site.id}/networks`, "PUT", { networks: items }), "Office networks saved.")) onSaved();
  }
  return <div className={kit.item}>
    <div className={kit.itemHead}><b>Office networks · {site.name}</b><span className={kit.muted}>The office&apos;s public internet address (a static IP from the internet provider).</span></div>
    {banner}
    {items.length ? <div className={kit.row} style={{ marginTop: 10 }}>{items.map((item, i) => <span key={`${item.cidr}-${i}`} className="chip">{item.label ? `${item.label} · ` : ""}{shortIp(item.cidr)}
      <button type="button" aria-label={`Remove ${item.cidr}`} onClick={() => setItems(list => list.filter((_, j) => j !== i))} style={{ display: "inline-flex" }}><HvIcon name="x" /></button></span>)}</div>
      : <p className={kit.itemText}>No office network yet.</p>}
    <div className={kit.itemActs}>
      <div className={`f ${kit.grow}`}><label htmlFor={`net-ip-${site.id}`}>Public IP address or range</label><input id={`net-ip-${site.id}`} className="input" value={cidr} onChange={e => setCidr(e.target.value)} placeholder="49.205.10.4 or 49.205.10.0/28" /></div>
      <div className={`f ${kit.grow}`}><label htmlFor={`net-label-${site.id}`}>Label</label><input id={`net-label-${site.id}`} className="input" value={label} maxLength={80} onChange={e => setLabel(e.target.value)} placeholder="Office Wi-Fi" /></div>
      <button type="button" className="btn" onClick={useMine} title={mine?.ip ? `Detected: ${mine.ip}` : undefined}><HvIcon name="link" />Use my current network</button>
      <button type="button" className="btn" disabled={!cidr.trim()} onClick={add}><HvIcon name="plus" />Add</button>
      <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}><HvIcon name="check" />Save networks</button>
    </div>
  </div>;
}

function WorkSites() {
  const [rows, setRows] = useState<Site[]>([]);
  const [coords, setCoords] = useState({ latitude: "", longitude: "" });
  const [editing, setEditing] = useState<string | null>(null);
  const { run, busy, banner, setError } = useNotice();
  const load = useCallback(() => api<Site[]>("/work-sites"), []);
  useEffect(() => { let active = true; load().then(value => { if (active) setRows(value); }).catch(e => { if (active) setError((e as Error).message); }); return () => { active = false; }; }, [load, setError]);
  function here() {
    if (!navigator.geolocation) { setError("This browser cannot share its location."); return; }
    navigator.geolocation.getCurrentPosition(position => setCoords({ latitude: position.coords.latitude.toFixed(6), longitude: position.coords.longitude.toFixed(6) }),
      () => setError("Location access was refused. Allow location for this site, or enter the coordinates from Google Maps."), { enableHighAccuracy: true, timeout: 10000 });
  }
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget, data = new FormData(form);
    if (await run(() => api("/work-sites", "POST", { name: data.get("name"), latitude: Number(data.get("latitude")), longitude: Number(data.get("longitude")), radius_m: Number(data.get("radius_m")) }),
      "Work site added. Employees now check in according to the check-in rule.")) { form.reset(); setCoords({ latitude: "", longitude: "" }); setRows(await load()); }
  }
  const editingSite = rows.find(site => site.id === editing);
  return <>
    <CheckInRule sites={rows} />
    <section className={`card ${kit.stackGap}`} aria-label="Work sites">
      <div className="ch" style={{ marginBottom: 0 }}><h3>Work sites</h3><p>Each office&apos;s location and radius, and its office networks.</p></div>
      {banner}
      <form onSubmit={add} className={kit.auto}>
        <div className="f"><label htmlFor="site-name">Site name</label><input id="site-name" name="name" required minLength={2} maxLength={200} placeholder="Head office" className="input" /></div>
        <div className="f"><label htmlFor="site-radius">Allowed radius (metres)</label><input id="site-radius" name="radius_m" type="number" required min={50} max={5000} defaultValue={200} className="input" /></div>
        <div className="f"><label htmlFor="site-lat">Latitude</label><input id="site-lat" name="latitude" type="number" required step="any" min={-90} max={90} value={coords.latitude} onChange={e => setCoords(c => ({ ...c, latitude: e.target.value }))} className="input" /></div>
        <div className="f"><label htmlFor="site-lng">Longitude</label><input id="site-lng" name="longitude" type="number" required step="any" min={-180} max={180} value={coords.longitude} onChange={e => setCoords(c => ({ ...c, longitude: e.target.value }))} className="input" /></div>
        <div className={kit.formEnd}><button type="button" className="btn" onClick={here}><HvIcon name="pin" />Use my current location</button><button disabled={busy} className="btn primary"><HvIcon name="plus" />Add site</button></div>
      </form>
      {rows.length ? <ul className={kit.tiles}>{rows.map(site => <li key={site.id} className={kit.tile} style={editing === site.id ? { borderColor: "var(--purple)" } : undefined}>
        <span className={`sq${site.active ? "" : ` ${kit.greySq}`}`}><HvIcon name="pin" /></span>
        <span><b>{site.name}</b><small>{site.radius_m} m · {site.latitude.toFixed(5)}, {site.longitude.toFixed(5)} {site.active ? "" : "· off"}</small>
          <small title={networkText(site)}>{networkText(site)}</small></span>
        <button type="button" className="btn sm" aria-expanded={editing === site.id} onClick={() => setEditing(value => value === site.id ? null : site.id)}><HvIcon name="link" />Networks</button>
        <button type="button" disabled={busy} className="btn sm" onClick={() => void run(() => api(`/work-sites/${site.id}`, "PATCH", { active: !site.active }), site.active ? "Site turned off." : "Site turned on.").then(async ok => { if (ok) setRows(await load()); })}>{site.active ? "Turn off" : "Turn on"}</button>
      </li>)}</ul> : <Empty icon="pin">No work sites yet.</Empty>}
      {editingSite && <SiteNetworks key={editingSite.id} site={editingSite} onSaved={() => void load().then(setRows)} />}
    </section>
  </>;
}

const reports = [
  { kind: "employees", label: "Employee directory", dated: false },
  { kind: "leave", label: "Leave requests", dated: true },
  { kind: "attendance", label: "Attendance", dated: true },
  { kind: "claims", label: "Expense claims", dated: true },
  { kind: "recruitment", label: "Recruitment funnel by job", dated: false },
];

function Reports() {
  const [today] = useState(() => new Date().toISOString().slice(0, 10));
  const [since, setSince] = useState(() => new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10));
  const [until, setUntil] = useState(today);
  return <section className={`card ${kit.stackGap}`} aria-label="Reports">
    <div className="ch" style={{ marginBottom: 0 }}><h3>Reports</h3>
      <p>Download CSV files that open in Excel or Google Sheets. Dated reports use the range below (up to one year).</p>
      <div className="r">
        <label className={kit.inlineLabel}>From<input type="date" value={since} max={until} onChange={e => setSince(e.target.value)} className="input" /></label>
        <label className={kit.inlineLabel}>To<input type="date" value={until} min={since} max={today} onChange={e => setUntil(e.target.value)} className="input" /></label>
      </div></div>
    <ul className={kit.tiles}>{reports.map(report => <li key={report.kind} className={kit.tile}>
      <span className="sq"><HvIcon name="file" /></span>
      <span><b>{report.label}</b>{report.dated ? <small>{since} to {until}</small> : <small>Current data</small>}</span>
      <a className="btn sm" href={`/api/hr-operations/reports/${report.kind}${report.dated ? `?since=${since}&until=${until}` : ""}`} download><HvIcon name="download" />Download CSV</a>
    </li>)}</ul>
  </section>;
}

type AuditRow = { id: string; created_at: string; action: string; resource_type: string; actor_name: string | null; details: Record<string, unknown> };

function AuditLog() {
  const [rows, setRows] = useState<AuditRow[] | null>(null);
  const [action, setAction] = useState(""), [offset, setOffset] = useState(0), [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch(`/api/v1/audit?limit=50&offset=${offset}${action.trim() ? `&action=${encodeURIComponent(action.trim())}` : ""}`, { cache: "no-store" })
      .then(response => { if (response.status === 403) throw new Error("Only administrators can view the audit log."); if (!response.ok) throw new Error("The audit log could not be loaded."); return response.json(); })
      .then(value => { if (active) { setRows(value); setError(""); } })
      .catch(e => { if (active) { setError((e as Error).message); setRows([]); } });
    return () => { active = false; };
  }, [action, offset]);
  return <section className="card flush" aria-label="Audit log">
    <div className="ch"><h3>Audit log</h3><p>Who changed what and when. Entries cannot be edited or deleted.</p></div>
    <div className="toolbar">
      <div className="f" style={{ width: "min(100%, 460px)" }}><label htmlFor="audit-action">Filter by action (for example <code>exit.</code>, <code>offer.</code>, <code>user.</code>)</label>
        <div className="in-ico"><HvIcon name="search" /><input id="audit-action" value={action} onChange={e => { setAction(e.target.value); setOffset(0); }} maxLength={100} className="input" style={{ width: "100%" }} /></div></div>
    </div>
    {error && <div className={kit.padX}><Notice error={error} /></div>}
    {rows === null ? <div className={kit.pad}><Empty icon="clock">Loading…</Empty></div> : !rows.length ? !error && <div className={kit.pad}><Empty icon="list">No entries found.</Empty></div>
      : <div className="tw"><table><thead><tr><th>When</th><th>Who</th><th>Action</th><th>Record</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.id}><td className={kit.num}>{new Date(row.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
          <td>{row.actor_name ?? "System"}</td><td><span className={`chip ${kit.code}`}>{row.action}</span></td><td>{row.resource_type}</td></tr>)}</tbody></table></div>}
    <div className="pager"><span /><div className={kit.row}><button type="button" className="btn sm" disabled={offset === 0} onClick={() => setOffset(value => Math.max(0, value - 50))}>Newer</button>
      <button type="button" className="btn sm" disabled={(rows?.length ?? 0) < 50} onClick={() => setOffset(value => value + 50)}>Older</button></div></div>
  </section>;
}

const tabs = [
  { id: "holidays", label: "Holidays", content: <Holidays /> },
  { id: "accrual", label: "Leave accrual", content: <Accrual /> },
  { id: "corrections", label: "Attendance corrections", content: <CorrectionQueue scope="all" title="Attendance correction requests" /> },
  { id: "sites", label: "Check-in rules & sites", content: <WorkSites /> },
  { id: "announcements", label: "Announcements", content: <Announcements /> },
  { id: "import", label: "Import employees", content: <ImportEmployees /> },
  { id: "reports", label: "Reports", content: <Reports /> },
  { id: "audit", label: "Audit log", content: <AuditLog /> },
];

export function HrOperationsWorkspace() {
  const [active, setActive] = useState("holidays");
  return <div className="hv" data-page="attendance">
    <div className="ph"><div><h1>HR operations</h1><p>Holidays, leave accrual, attendance corrections, announcements, employee import, reports and the audit log.</p></div></div>
    <HvTabs label="HR operations" items={tabs.map(tab => [tab.id, tab.label] as const)} value={active} onChange={setActive} />
    <div role="tabpanel" className="col">{tabs.find(tab => tab.id === active)?.content}</div>
  </div>;
}

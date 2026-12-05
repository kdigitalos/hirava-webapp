"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import styles from "./AccountWorkspace.module.css";
import { assignableRoles, hasRole, roleLabels } from "@/lib/roles";
import { HvIcon } from "@/features/hv/HvIcon";
import { HvDialog } from "@/features/hr-operations/hv-kit";
import { initialsOf } from "@/lib/initials";
// Manager and interviewer access come from the reporting hierarchy and interview assignments.
const primaryRoles = ["employee", "hr", "recruiter", "finance", "payroll_manager", "interviewer", "candidate", "admin"];
type Account = { id: string; name: string; email: string; role: string; extra_roles?: string[]; roles?: string[]; active: boolean; version: number };
type Employee = { id: string; employeeCode: string; firstName: string; lastName: string };
type LinkResult = { employee: { id: string; employee_code: string; first_name: string; last_name: string } | null; version: number };
type Invitation = { id: string; user_id: string; status: string; error_code: string | null };
type InvitationState = { configured: boolean; invitations: Invitation[] };
async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(path, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json();
  if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : typeof value.error === "string" ? value.error : "Account operation failed. Check the entered values.");
  return value;
}
export function AccountWorkspace() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [me, setMe] = useState<Account | null>(null);
  const [mode, setMode] = useState("");
  const [invites, setInvites] = useState<InvitationState>({ configured: false, invitations: [] });
  const [manual, setManual] = useState(false);
  const [newRole, setNewRole] = useState("employee");
  const [selected, setSelected] = useState<Account | null>(null);
  const [link, setLink] = useState<LinkResult | null>(null);
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [rolesFor, setRolesFor] = useState<Account | null>(null);
  const [extraRoles, setExtraRoles] = useState<string[]>([]);
  async function load(page: number) {
    const [users, invitations] = await Promise.all([request<Account[]>(`/api/v1/users?limit=50&offset=${page}`), request<InvitationState>("/api/v1/account-invitations")]);
    setAccounts(users); setInvites(invitations);
  }
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const actor = await request<Account>("/api/v1/auth/me");
        if (!active) return;
        setMe(actor);
        if (!hasRole(actor, "admin")) return;
        const [config, users, directory] = await Promise.all([request<{ auth_mode: string }>("/api/v1/configuration"), request<Account[]>(`/api/v1/users?limit=50&offset=${offset}`), request<Employee[]>("/api/employees")]);
        const invitations = await request<InvitationState>("/api/v1/account-invitations");
        if (active) { setMode(config.auth_mode); setAccounts(users); setEmployees(directory); setInvites(invitations); }
      } catch (e) { if (active) setError((e as Error).message); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [offset]);
  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = event.currentTarget; const data = new FormData(form);
    try {
      const fields = { name: data.get("name"), email: data.get("email"), role: data.get("role") };
      if (mode === "auth0" && !manual) {
        const result = await request<{ invitation: Invitation }>("/api/v1/account-invitations", "POST", { ...fields, employee_id: newRole === "candidate" ? null : data.get("employee_id") || null });
        setNotice(result.invitation.status === "accepted_by_provider" ? "Account ready. Auth0 accepted the password-setup email request; inbox delivery is not confirmed." : "Invitation saved but could not finish. Check its status below and retry after the issue is resolved.");
      } else {
        await request("/api/v1/users", "POST", { ...fields, ...(mode === "local" ? { password: data.get("password") } : { auth_subject: data.get("auth_subject") }) });
        setNotice("Account created. Link the employee below for self-service access. No email has been sent.");
      }
      form.reset(); setNewRole("employee"); setOffset(0); await load(0);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function retryInvitation(invitation: Invitation) {
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request<{ invitation: Invitation }>(`/api/v1/account-invitations/${invitation.id}/retry`, "POST", {});
      setNotice(result.invitation.status === "accepted_by_provider" ? "Auth0 accepted the password-setup email request." : "Invitation still needs attention. Check configuration or the employee link before retrying.");
      await load(offset);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function select(account: Account) {
    setSelected(null); setLink(null); setBusy(true); setError("");
    try { const value = await request<LinkResult>(`/api/v1/users/${account.id}/employee-link`); setSelected(account); setLink(value); setEmployeeId(value.employee?.id || ""); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function linkEmployee(unlink = false) {
    if (!selected || !link) return;
    setBusy(true); setError("");
    try {
      const value = await request<LinkResult>(`/api/v1/users/${selected.id}/employee-link`, "PUT", { employee_id: unlink ? null : employeeId, expected_version: link.version });
      setLink(value); setEmployeeId(value.employee?.id || ""); setNotice("Employee link saved. The account must sign in again to use its updated access."); await load(offset);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  function editRoles(account: Account) {
    setSelected(null); setNotice(""); setError(""); setRolesFor(account); setExtraRoles(account.extra_roles ?? []);
  }
  async function saveRoles() {
    if (!rolesFor) return;
    setBusy(true); setError("");
    try {
      await request(`/api/v1/users/${rolesFor.id}/roles`, "PUT", { extra_roles: extraRoles, expected_version: rolesFor.version });
      setRolesFor(null); setNotice("Roles saved. The person must sign in again to use the updated access."); await load(offset);
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function access(account: Account) {
    if (!window.confirm(`${account.active ? "Deactivate" : "Activate"} ${account.name}'s account? Existing sessions will be revoked.`)) return;
    setBusy(true); setError("");
    try { await request(`/api/v1/users/${account.id}`, "PATCH", { active: !account.active }); setSelected(null); setNotice("Account access updated."); await load(offset); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  // Markup and classes follow the approved prototype (new screens/account-access.html). Rendered inside the
  // Organization Setup layout's `.hv` scope; data, API calls, confirms and messages are unchanged.
  const backLinks = <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}><Link className="more" href="/HRMS/Admin/dashboard">← Back to HRMS dashboard</Link><Link className="more" href="/systems">Switch system</Link></div>;
  if (loading || !me || !hasRole(me, "admin")) return <>
    <nav aria-label="Account access navigation">{backLinks}</nav>
    {loading ? <div role="status" className="empty"><HvIcon name="clock" />Loading account access...</div> : <section className="card">
      <div className="ch"><span className="sq ic-amber"><HvIcon name="lock" /></span><div style={{ flex: 1, minWidth: 0 }}><h3>{me ? "Admin access required" : "Account access unavailable"}</h3>
      <p>{me ? "Only Admin can invite people, create login accounts or change login access. Your account does not have this permission." : error || "Please sign in again to check your account access."}</p></div>
      {hasRole(me, "hr") && <div className="r"><Link href="/RMS/job-openings" className="btn primary">Go to RMS job approvals</Link></div>}</div>
    </section>}
  </>;
  const initials = (name: string) => initialsOf(name);
  const tones = ["", "av2", "av3", "av4", "av5"];
  const tone = (name: string) => { let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return tones[h % tones.length]; };
  return <>
    <nav aria-label="Account access navigation">{backLinks}</nav>
    <div className="ph"><div><h1>Account access</h1><p className={styles.subtitle}>Invite people, choose their main role, add extra roles such as HR, Recruiter or Finance, and manage login access. Link an employee record to enable self-service. Manager and interviewer access are automatic: from the reporting hierarchy and interview assignments.</p></div></div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {mode === "auth0" && !invites.configured && <div role="status" className="info amber"><HvIcon name="alert" />Invitations are awaiting system setup. Your existing login still works. The administrator needs to configure the invitation service before Invite can be used.</div>}
    {(mode || invites.invitations.length > 0) && <section aria-label="Invite a person" className="card">
      {mode && <form onSubmit={create}>
        <div className="ch"><h3>{mode === "local" ? "Create local account" : manual ? "Connect existing account" : "Invite a person"}</h3></div>
        <div className={`form ${styles.inviteRow}`}>
          <div className="f"><label htmlFor="aw-name">Name <i>*</i></label><input id="aw-name" className="input" name="name" required maxLength={200} /></div>
          <div className="f"><label htmlFor="aw-email">Email <i>*</i></label><input id="aw-email" className="input" name="email" type="email" required /></div>
          <div className="f"><label htmlFor="aw-role">Main role</label><select id="aw-role" className="input" name="role" value={newRole} onChange={e => setNewRole(e.target.value)}>{primaryRoles.map(role => <option key={role} value={role}>{roleLabels[role]}</option>)}</select></div>
          {mode === "local" ? <div className="f"><label htmlFor="aw-password">Password (at least 12 characters)</label><input id="aw-password" className="input" name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required /></div>
            : manual ? <div className="f"><label htmlFor="aw-subject">Existing Auth0 user subject</label><input id="aw-subject" className="input" name="auth_subject" required /></div>
            : newRole !== "candidate" ? <div className="f"><label htmlFor="aw-employee">Employee record (recommended)</label><select id="aw-employee" className="input" name="employee_id"><option value="">No employee link yet</option>{employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeCode})</option>)}</select></div> : null}
          <button className="btn primary" disabled={busy || (mode === "auth0" && !manual && !invites.configured)}>{busy ? "Working..." : mode === "auth0" && !manual ? "Invite" : "Create account"}</button>
          {mode !== "local" && manual && <div className="f full"><span className="hint">Use the verified subject from your Auth0 tenant. This does not create an Auth0 user.</span></div>}
          {mode !== "local" && !manual && newRole !== "candidate" && <div className="f full"><span className="hint">Link everyone who works here, including HR, Finance and managers. Without a link they cannot check in, apply for leave or see payslips.</span></div>}
          {mode === "auth0" && <details className={`full ${styles.advanced}`}><summary>Advanced: connect an existing Auth0 identity</summary><label><input className="chk" type="checkbox" checked={manual} onChange={e => setManual(e.target.checked)} /> I have verified an existing Auth0 user ID and want to link it manually.</label></details>}
        </div>
      </form>}
      {invites.invitations.length > 0 && <div>
        <p className="sect" style={{ margin: "16px 0 8px" }}>Invitation status</p>
        <div className={styles.inviteGrid}>{invites.invitations.map(invitation => <div key={invitation.id} className={`li ${styles.invite}`}>
          <span className={`sq ${invitation.status === "accepted_by_provider" ? "" : "ic-amber"}`} aria-hidden="true"><HvIcon name={invitation.status === "accepted_by_provider" ? "mail" : "alert"} /></span>
          <div className="t"><b>{accounts.find(a => a.id === invitation.user_id)?.email || "Account on another page"}</b><small>{invitation.status === "accepted_by_provider" ? "Email request accepted" : invitation.status === "processing" ? "Processing" : "Needs attention"}</small>{invitation.error_code === "existing_identity_requires_review" && <small>An existing Auth0 identity needs administrator review before it can be linked.</small>}</div>
          {invitation.status !== "accepted_by_provider" && <button type="button" className="btn sm" disabled={busy || !invites.configured} onClick={() => void retryInvitation(invitation)}>Retry invitation</button>}</div>)}</div></div>}
    </section>}
    <section aria-label="User accounts" className="card flush">
      <div className="ch"><h3>User accounts</h3></div>
      <div className="tw" style={{ marginTop: 14 }}><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Access</th><th>Actions</th></tr></thead><tbody>{accounts.map(account => <tr key={account.id}><td><div className="who"><span className={`avatar xs ${tone(account.name)}`.trim()} aria-hidden="true">{initials(account.name)}</span><b>{account.name}</b></div></td><td>{account.email}</td><td>{[account.role, ...(account.extra_roles ?? [])].map(role => roleLabels[role] ?? role).join(" + ")}{account.id === me?.id && <small style={{ color: "var(--muted)" }}> (you)</small>}</td><td><span className={`chip dot ${account.active ? "green" : "grey"}`}>{account.active ? "Active" : "Inactive"}</span></td><td><div className="act">
        {account.role !== "candidate" && <button type="button" disabled={busy} className="btn sm" onClick={() => void select(account)}>Employee link</button>}
        {account.role !== "candidate" && account.id !== me?.id && <button type="button" disabled={busy} className="btn sm" onClick={() => editRoles(account)}>Roles</button>}
        <button type="button" disabled={busy || account.id === me?.id} className={`btn sm ${account.active ? "no" : "ok"}`} onClick={() => void access(account)}>{account.active ? "Deactivate" : "Activate"}</button>
      </div></td></tr>)}</tbody></table></div>
      {accounts.length === 0 && <div style={{ padding: "0 20px 14px" }}><div className="empty"><HvIcon name="users" />No user accounts on this page.</div></div>}
      <nav aria-label="Account pages" className="pager"><button type="button" className="btn sm" disabled={offset === 0 || busy} onClick={() => setOffset(Math.max(0, offset - 50))}>Previous</button><span>Page {offset / 50 + 1}</span><button type="button" className="btn sm" disabled={accounts.length < 50 || busy} onClick={() => setOffset(offset + 50)}>Next</button></nav>
    </section>
    {rolesFor && <HvDialog icon="shield" title={`Roles for ${rolesFor.name}`} label={`Roles for ${rolesFor.name}`} sub={<>Main role: <strong>{roleLabels[rolesFor.role] ?? rolesFor.role}</strong>. Add the extra responsibilities this person also holds.</>} onClose={() => setRolesFor(null)}
      footer={<><button type="button" className="btn" onClick={() => setRolesFor(null)}>Cancel</button><button type="button" className="btn primary" disabled={busy} onClick={() => void saveRoles()}>Save roles</button></>}>
      <fieldset className="form" style={{ border: 0, padding: 0, margin: 0 }}><legend className={styles.srOnly}>Extra roles</legend>{assignableRoles.filter(role => role !== rolesFor.role).map(role => <label key={role} className={styles.roleOption}><input className="chk" type="checkbox" checked={extraRoles.includes(role)} disabled={busy} onChange={e => setExtraRoles(current => e.target.checked ? [...current, role] : current.filter(item => item !== role))} />{roleLabels[role]}</label>)}</fieldset>
      <div className="f" style={{ marginTop: 12 }}><span className="hint">Finance can see salaries and run payroll. Saving signs this person out of other sessions.</span></div>
    </HvDialog>}
    {selected && link && <HvDialog icon="link" title={`Employee link for ${selected.name}`} label={`Employee link for ${selected.name}`} sub={link.employee ? `Linked to ${link.employee.first_name} ${link.employee.last_name} (${link.employee.employee_code})` : "No employee linked. This account cannot access an employee's private self-service records."} onClose={() => setSelected(null)}
      footer={<><button type="button" className="btn" onClick={() => setSelected(null)}>Close</button>
        {!link.employee ? <button type="button" className="btn primary" disabled={busy || !employeeId} onClick={() => void linkEmployee()}>Save employee link</button> : <button type="button" className="btn no" disabled={busy} onClick={() => { if (window.confirm("Remove this account's employee self-service link?")) void linkEmployee(true); }}>Unlink employee</button>}</>}>
      <div className="form"><div className="f full"><label htmlFor="aw-link-employee">Employee</label><select id="aw-link-employee" className="input" disabled={!!link.employee || busy} value={employeeId} onChange={e => setEmployeeId(e.target.value)}><option value="">Select employee</option>{employees.map(e => <option key={e.id} value={e.id}>{e.firstName} {e.lastName} ({e.employeeCode})</option>)}</select></div></div>
    </HvDialog>}
  </>;
}

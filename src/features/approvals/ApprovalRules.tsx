"use client";

// Approval rules in the prototype language (rendered inside the Organization Setup `.hv` layout):
// `ph` header with the save action, rule cards in pairs, choices as selectable rows. Logic unchanged.

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import css from "./ApprovalRules.module.css";

type Rules = {
  leave: { mode: "manager_or_hr" | "manager_then_hr" | "hr_only"; hr_review_above_days: number };
  claims: { manager_step: "always" | "above_amount" | "never"; manager_threshold: number };
  attendance_corrections: { approver: "manager_or_hr" | "hr_only" };
  overtime: { approver: "manager_or_hr" | "hr_only" };
  exits: { manager_acceptance: boolean };
  job_changes: { managers_can_raise: boolean };
};
type Payload = { rules: Rules; version: number | null; updated_at: string | null };
type Choice<T> = { value: T; title: string; detail: string; flow: string[] };

const input = "input";

function Flow({ steps }: { steps: string[] }) {
  return <span className={css.flow}>{steps.map((step, index) => <Fragment key={step + index}>
    {index > 0 && <HvIcon name="chev" />}
    <span className="tag">{step}</span></Fragment>)}</span>;
}

function Options<T extends string | boolean>({ name, value, choices, disabled, onChange, extra }: {
  name: string; value: T; choices: Choice<T>[]; disabled: boolean; onChange: (value: T) => void; extra?: (value: T) => ReactNode;
}) {
  return <div role="radiogroup" aria-label={name} className={css.options}>{choices.map(choice => {
    const selected = choice.value === value;
    return <label key={String(choice.value)} className={`${css.choice}${selected ? ` ${css.on}` : ""}${disabled ? ` ${css.locked}` : ""}`}>
      <input type="radio" name={name} checked={selected} disabled={disabled} onChange={() => onChange(choice.value)} />
      <span className={css.body}><b>{choice.title}</b>
        <small>{choice.detail}</small><Flow steps={choice.flow} />
        {selected && extra?.(choice.value)}</span>
    </label>;
  })}</div>;
}

function Card({ icon, title, description, children }: { icon: string; title: string; description: string; children: ReactNode }) {
  return <section aria-label={title} className="card s6">
    <div className="ch"><span className="sq"><HvIcon name={icon} /></span>
      <div style={{ minWidth: 0, flex: 1 }}><h3>{title}</h3><p style={{ marginTop: 2, color: "var(--muted)", fontSize: 12 }}>{description}</p></div></div>
    {children}
  </section>;
}

/** Administrators choose who approves each workflow; HR and others see the rules read-only. */
export function ApprovalRules() {
  const [data, setData] = useState<Payload | null>(null), [rules, setRules] = useState<Rules | null>(null), [admin, setAdmin] = useState(false);
  const [reason, setReason] = useState(""), [error, setError] = useState(""), [notice, setNotice] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/approval-settings", { cache: "no-store" }).then(r => r.ok ? r.json() : Promise.reject(new Error("Approval rules could not be loaded."))),
      fetch("/api/v1/auth/me", { cache: "no-store" }).then(r => r.ok ? r.json() : null)])
      .then(([payload, me]) => { if (active) { setData(payload); setRules(payload.rules); setAdmin(Boolean(me?.roles?.includes("admin"))); } })
      .catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const dirty = !!data && !!rules && JSON.stringify(data.rules) !== JSON.stringify(rules);
  const set = <K extends keyof Rules>(section: K, patch: Partial<Rules[K]>) => { setNotice(""); setRules(r => r && ({ ...r, [section]: { ...r[section], ...patch } })); };
  async function save() {
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/approval-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules, expected_version: data?.version, reason }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "Approval rules could not be saved.");
      setData(value); setRules(value.rules); setReason(""); setNotice("Approval rules saved. They apply to new decisions from now on.");
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const locked = !admin || busy;
  return <>
    <div className="ph">
      <div><h1>Approval Rules</h1>
        <p>Choose who approves leave, claims, attendance corrections, overtime, resignations and job changes. Nobody can approve their own request, whatever the rule.</p></div>
      {admin && <div className="actions" style={{ alignItems: "center" }}>
        {dirty && <input aria-label="Reason for the change" value={reason} onChange={e => setReason(e.target.value)} maxLength={1000} placeholder="Reason for the change"
          className={`input ${css.reason}`} />}
        <button type="button" className="btn primary" disabled={!dirty || busy || reason.trim().length < 3} onClick={() => void save()}><HvIcon name="check" />{busy ? "Saving…" : "Save rules"}</button></div>}
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
    {data && !admin && <div className="info"><HvIcon name="lock" />Only an administrator can change approval rules.</div>}
    {!rules ? !error && <div className="empty"><HvIcon name="clock" />Loading approval rules…</div> :
      <div className="grid g12">
        <Card icon="cal" title="Leave requests" description="Who approves an employee's leave.">
          <Options name="Leave approval" value={rules.leave.mode} disabled={locked} onChange={mode => set("leave", { mode })} choices={[
            { value: "manager_or_hr", title: "Manager or HR", detail: "Either the reporting manager or HR approves.", flow: ["Employee", "Manager or HR"] },
            { value: "manager_then_hr", title: "Manager, then HR", detail: "The manager approves first; HR gives the final approval.", flow: ["Employee", "Manager", "HR"] },
            { value: "hr_only", title: "HR only", detail: "Managers can see their team's leave but HR decides.", flow: ["Employee", "HR"] },
          ]} extra={mode => mode === "manager_then_hr" && <span className={css.extra}><span>HR approves leave over</span>
            <input type="number" min={0} max={60} aria-label="Working days before HR approves" className={input} value={rules.leave.hr_review_above_days} disabled={locked} onChange={e => set("leave", { hr_review_above_days: Number(e.target.value) || 0 })} /><span>working days · 0 means always</span></span>} />
        </Card>
        <Card icon="receipt" title="Expense claims" description="Whether the manager reviews before Finance. Finance always reviews and pays.">
          <Options name="Claim approval" value={rules.claims.manager_step} disabled={locked} onChange={manager_step => set("claims", { manager_step })} choices={[
            { value: "always", title: "Manager always reviews first", detail: "Every claim goes to the reporting manager, then Finance.", flow: ["Employee", "Manager", "Finance", "Paid"] },
            { value: "above_amount", title: "Manager reviews larger claims", detail: "Small claims go straight to Finance.", flow: ["Employee", "Manager (above limit)", "Finance", "Paid"] },
            { value: "never", title: "Finance only", detail: "Claims go straight to Finance.", flow: ["Employee", "Finance", "Paid"] },
          ]} extra={step => step === "above_amount" && <span className={css.extra}>Manager reviews claims above ₹
            <input type="number" min={0} className={input} value={rules.claims.manager_threshold} disabled={locked} onChange={e => set("claims", { manager_threshold: Number(e.target.value) || 0 })} /></span>} />
        </Card>
        <Card icon="clock" title="Attendance corrections" description="Who approves a missed check-in or check-out correction.">
          <Options name="Correction approval" value={rules.attendance_corrections.approver} disabled={locked} onChange={approver => set("attendance_corrections", { approver })} choices={[
            { value: "manager_or_hr", title: "Manager or HR", detail: "Either the reporting manager or HR approves.", flow: ["Employee", "Manager or HR"] },
            { value: "hr_only", title: "HR only", detail: "Only HR can approve corrections.", flow: ["Employee", "HR"] },
          ]} />
        </Card>
        <Card icon="refresh" title="Overtime" description="Who approves overtime an employee claims from their attendance.">
          <Options name="Overtime approval" value={rules.overtime.approver} disabled={locked} onChange={approver => set("overtime", { approver })} choices={[
            { value: "manager_or_hr", title: "Manager or HR", detail: "Either the reporting manager or HR approves.", flow: ["Employee", "Manager or HR"] },
            { value: "hr_only", title: "HR only", detail: "Only HR can approve overtime.", flow: ["Employee", "HR"] },
          ]} />
        </Card>
        <Card icon="door" title="Resignations" description="Whether the reporting manager must accept a resignation before HR approves it.">
          <Options name="Resignation approval" value={rules.exits.manager_acceptance} disabled={locked} onChange={manager_acceptance => set("exits", { manager_acceptance })} choices={[
            { value: true, title: "Manager accepts first", detail: "HR approves after the manager accepts. Employees without a manager go straight to HR.", flow: ["Employee", "Manager", "HR"] },
            { value: false, title: "HR decides directly", detail: "The manager is informed but HR does not wait for them.", flow: ["Employee", "HR"] },
          ]} />
        </Card>
        <Card icon="trend" title="Promotions & transfers" description="Who can raise job changes. A different person always approves them.">
          <Options name="Job change requests" value={rules.job_changes.managers_can_raise} disabled={locked} onChange={managers_can_raise => set("job_changes", { managers_can_raise })} choices={[
            { value: true, title: "Managers and HR", detail: "Managers can propose changes for their own team.", flow: ["Manager or HR", "HR approves"] },
            { value: false, title: "HR only", detail: "Managers ask HR to raise changes for them.", flow: ["HR", "Another HR or admin approves"] },
          ]} />
        </Card>
      </div>}
    {data?.updated_at && <p style={{ fontSize: 11.5, color: "var(--muted)" }}>Last changed {new Date(data.updated_at).toLocaleString("en-IN")}</p>}
  </>;
}

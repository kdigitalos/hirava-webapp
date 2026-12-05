"use client";

import { useCallback, useEffect, useId, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

export type ProbationSettingsDto = {
  id: string;
  defaultDurationMonths: number;
  maxExtensions: number;
  autoConfirmationEnabled: boolean;
  fullTimeDurationMonths: number;
  contractDurationMonths: number;
  reminder30Enabled: boolean;
  reminder15Enabled: boolean;
  reminder7Enabled: boolean;
  departmentDurations: { departmentId: string; durationMonths: number }[];
  approvalWorkflow: { order: number; roleKey: string; label: string }[];
  updatedAt: string;
};

type Dept = { id: string; name: string };

const MONTH_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const EXTENSION_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

function monthLabel(m: number) {
  return `${m} month${m === 1 ? "" : "s"}`;
}

function extLabel(n: number) {
  return `${n} extension${n === 1 ? "" : "s"}`;
}

function ToggleRow({
  title,
  description,
  on,
  onChange,
  disabled,
}: {
  title: string;
  description: string;
  on: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="sw">
      <div style={{ minWidth: 0 }}>
        <b>{title}</b>
        <small>{description}</small>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={title}
        disabled={disabled}
        onClick={() => onChange(!on)}
        className={on ? "toggle on" : "toggle"}
        style={disabled ? { cursor: "not-allowed", opacity: 0.5 } : undefined}
      />
    </div>
  );
}

function SelectMonths({
  value,
  onChange,
  disabled,
  style,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  style?: CSSProperties;
}) {
  return (
    <select
      className="input"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
      style={style}
    >
      {MONTH_OPTIONS.map((m) => (
        <option key={m} value={m}>
          {monthLabel(m)}
        </option>
      ))}
    </select>
  );
}

function SelectExtensions({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
}) {
  return (
    <select
      className="input"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value))}
    >
      {EXTENSION_OPTIONS.map((n) => (
        <option key={n} value={n}>
          {extLabel(n)}
        </option>
      ))}
    </select>
  );
}

function moveStep(
  steps: { order: number; roleKey: string; label: string }[],
  index: number,
  dir: -1 | 1,
) {
  const j = index + dir;
  if (j < 0 || j >= steps.length) return steps;
  const next = [...steps];
  [next[index], next[j]] = [next[j]!, next[index]!];
  return next.map((s, i) => ({ ...s, order: i + 1 }));
}

export function ProbationPolicySettingsModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [departments, setDepartments] = useState<Dept[]>([]);
  const [deptMonths, setDeptMonths] = useState<Record<string, number>>({});

  const [defaultDurationMonths, setDefaultDurationMonths] = useState(6);
  const [maxExtensions, setMaxExtensions] = useState(2);
  const [autoConfirmation, setAutoConfirmation] = useState(false);
  const [fullTimeMonths, setFullTimeMonths] = useState(6);
  const [contractMonths, setContractMonths] = useState(3);
  const [r30, setR30] = useState(true);
  const [r15, setR15] = useState(true);
  const [r7, setR7] = useState(true);
  const [workflow, setWorkflow] = useState<
    { order: number; roleKey: string; label: string }[]
  >([]);

  useEffect(() => setMounted(true), []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        fetch("/api/probation-settings"),
        fetch("/api/departments"),
      ]);
      if (!sRes.ok) throw new Error("Could not load policy settings");
      if (!dRes.ok) throw new Error("Could not load departments");
      const s = (await sRes.json()) as ProbationSettingsDto;
      const depts = (await dRes.json()) as Dept[];
      setDepartments(Array.isArray(depts) ? depts : []);

      setDefaultDurationMonths(s.defaultDurationMonths);
      setMaxExtensions(s.maxExtensions);
      setAutoConfirmation(s.autoConfirmationEnabled);
      setFullTimeMonths(s.fullTimeDurationMonths);
      setContractMonths(s.contractDurationMonths);
      setR30(s.reminder30Enabled);
      setR15(s.reminder15Enabled);
      setR7(s.reminder7Enabled);
      setWorkflow(s.approvalWorkflow);

      const map: Record<string, number> = {};
      const fromApi = new Map(
        s.departmentDurations.map((d) => [d.departmentId, d.durationMonths]),
      );
      for (const d of depts) {
        map[d.id] = fromApi.get(d.id) ?? s.defaultDurationMonths;
      }
      setDeptMonths(map);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Load failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  const save = async () => {
    setSaving(true);
    try {
      const departmentDurations = departments.map((d) => ({
        departmentId: d.id,
        durationMonths: deptMonths[d.id] ?? defaultDurationMonths,
      }));
      const res = await fetch("/api/probation-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          defaultDurationMonths,
          maxExtensions,
          autoConfirmationEnabled: autoConfirmation,
          fullTimeDurationMonths: fullTimeMonths,
          contractDurationMonths: contractMonths,
          reminder30Enabled: r30,
          reminder15Enabled: r15,
          reminder7Enabled: r7,
          departmentDurations,
          approvalWorkflow: workflow,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Save failed (${res.status})`);
      }
      toast.success("Settings saved");
      onSaved?.();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  if (!mounted || !open) return null;

  const panel = "card";
  const panelStyle = { padding: 16 } as const;

  return createPortal(
    <div className="hv" data-page="probation">
      <div className="scrim open" role="presentation" onClick={() => (saving ? null : onClose())} />
      <div role="dialog" aria-modal aria-labelledby={titleId} className="drawer open">
        <div className="dh">
          <span className="sq" aria-hidden>
            <HvIcon name="settings2" />
          </span>
          <div>
            <h3 id={titleId}>Probation Policy Settings</h3>
            <p>Configure probation period policies and automation</p>
          </div>
        </div>

        <div className="db" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {loading ? (
            <p className="empty" role="status"><HvIcon name="clock" />Loading settings…</p>
          ) : (
            <>
              <section className={panel} style={panelStyle}>
                <div className="ch">
                  <h3>Default probation duration</h3>
                  <p>Set the standard probation period for new employees</p>
                </div>
                <div className="form">
                  <div className="f">
                    <label>Default duration (months)</label>
                    <SelectMonths
                      value={defaultDurationMonths}
                      onChange={setDefaultDurationMonths}
                      disabled={saving}
                    />
                  </div>
                  <div className="f">
                    <label>Maximum extensions allowed</label>
                    <SelectExtensions value={maxExtensions} onChange={setMaxExtensions} disabled={saving} />
                  </div>
                </div>
                <div style={{ marginTop: 8 }}>
                  <ToggleRow
                    title="Auto confirmation"
                    description="Automatically confirm employees when probation ends"
                    on={autoConfirmation}
                    onChange={setAutoConfirmation}
                    disabled={saving}
                  />
                </div>
              </section>

              <section className={panel} style={panelStyle}>
                <div className="ch">
                  <h3>Employment type duration</h3>
                  <p>Set probation duration based on employment type</p>
                </div>
                <div className="form">
                  <div className="f">
                    <label>Full-time employees</label>
                    <SelectMonths
                      value={fullTimeMonths}
                      onChange={setFullTimeMonths}
                      disabled={saving}
                    />
                  </div>
                  <div className="f">
                    <label>Contract employees</label>
                    <SelectMonths
                      value={contractMonths}
                      onChange={setContractMonths}
                      disabled={saving}
                    />
                  </div>
                </div>
              </section>

              <section className={panel} style={panelStyle}>
                <div className="ch">
                  <h3>Department-specific duration</h3>
                  <p>Override default duration for specific departments</p>
                </div>
                {departments.length === 0 ? (
                  <p className="empty"><HvIcon name="building" />No departments in the system yet.</p>
                ) : (
                  <div style={{ maxHeight: 256, overflowY: "auto", paddingRight: 4 }}>
                    {departments.map((d) => (
                      <div key={d.id} className="sw">
                        <b style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</b>
                        <SelectMonths
                          value={deptMonths[d.id] ?? defaultDurationMonths}
                          onChange={(m) => setDeptMonths((prev) => ({ ...prev, [d.id]: m }))}
                          disabled={saving}
                          style={{ width: 140, flex: "none" }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className={panel} style={panelStyle}>
                <div className="ch">
                  <h3>Reminder schedule</h3>
                  <p>Configure automatic reminder notifications</p>
                </div>
                <ToggleRow
                  title="30 days before"
                  description="Send reminder 30 days before probation end"
                  on={r30}
                  onChange={setR30}
                  disabled={saving}
                />
                <ToggleRow
                  title="15 days before"
                  description="Send reminder 15 days before probation end"
                  on={r15}
                  onChange={setR15}
                  disabled={saving}
                />
                <ToggleRow
                  title="7 days before"
                  description="Send reminder 7 days before probation end"
                  on={r7}
                  onChange={setR7}
                  disabled={saving}
                />
              </section>

              <section className={panel} style={panelStyle}>
                <div className="ch">
                  <h3>Approval workflow</h3>
                  <p>Define the approval hierarchy for confirmations</p>
                </div>
                <div className="list">
                  {workflow.map((step, i) => (
                    <div key={`${step.roleKey}-${i}`} className="li">
                      <span className="sq" style={{ width: 28, height: 28, fontSize: 12, fontWeight: 700 }}>
                        {i + 1}
                      </span>
                      <div className="t">
                        <b>{step.label}</b>
                      </div>
                      <div style={{ display: "flex", gap: 4 }}>
                        <button
                          type="button"
                          disabled={saving || i === 0}
                          onClick={() => setWorkflow((w) => moveStep(w, i, -1))}
                          className="ibtn"
                          style={saving || i === 0 ? { opacity: 0.3, cursor: "not-allowed" } : undefined}
                          aria-label="Move up"
                          title="Move up"
                        >
                          <span style={{ display: "grid", transform: "rotate(180deg)" }}>
                            <HvIcon name="down" />
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={saving || i === workflow.length - 1}
                          onClick={() => setWorkflow((w) => moveStep(w, i, 1))}
                          className="ibtn"
                          style={saving || i === workflow.length - 1 ? { opacity: 0.3, cursor: "not-allowed" } : undefined}
                          aria-label="Move down"
                          title="Move down"
                        >
                          <HvIcon name="down" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>

        <div className="df">
          <button className="btn" type="button" onClick={() => (saving ? null : onClose())}>
            Cancel
          </button>
          <button className="btn primary" type="button" onClick={() => void save()} disabled={saving || loading}>
            <HvIcon name="check" />
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

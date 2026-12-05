"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";

import drawerStyles from "./drawer.module.css";
import x from "./exit.module.css";

export type InitiateExitModalProps = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful API submission (e.g. refetch list + toast). */
  onSubmitted?: () => void | Promise<void>;
};

function RequiredMark() {
  return <i aria-hidden> *</i>;
}

// Prototype approval workflow (.wf steps in new screens/exit.html).
const APPROVAL_STEPS = [
  { label: "Employee", sub: "Submitted", variant: "done" as const, icon: "check" },
  { label: "Manager Approval", sub: "Pending", variant: "current" as const, icon: "clock" },
  { label: "HR Approval", sub: "Awaiting", variant: "upcoming" as const, icon: "shield" },
];

function ApprovalStep({ step }: { step: (typeof APPROVAL_STEPS)[number] }) {
  return (
    <div className={`st ${step.variant === "done" ? "done" : ""}`}>
      <span className="d" style={step.variant === "current" ? { boxShadow: "inset 0 0 0 2px var(--purple)" } : undefined}>
        <HvIcon name={step.icon} />
      </span>
      <div>
        <b>{step.label}</b>
        <small style={step.variant === "done" ? { color: "var(--green)" } : step.variant === "current" ? { color: "var(--purple)" } : undefined}>{step.sub}</small>
      </div>
    </div>
  );
}

type EmployeeOption = {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  status: string;
};

function emptyForm() {
  return {
    employeeId: "",
    exitType: "",
    resignationDate: "",
    lastWorkingDay: "",
    exitReason: "",
    additionalNotes: "",
    waiveNoticePeriod: false,
    files: [] as File[],
  };
}

// Matches the offboarding default notice (DEFAULT_NOTICE_DAYS in the API); HR can change the date.
const NOTICE_DAYS = 30;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

/** Match server UTC date-only arithmetic (see `/api/exit-requests` POST). */
function addDaysUtc(dateStr: string, days: number): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return "";
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y!, m! - 1, d!));
  if (isNaN(dt.getTime())) return "";
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function InitiateExitModal({ open, onClose, onSubmitted }: InitiateExitModalProps) {
  const titleId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState(emptyForm);
  const [mounted, setMounted] = useState(false);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const loadEmployees = useCallback(async () => {
    setLoadingEmployees(true);
    setError(null);
    try {
      const res = await fetch("/api/employees");
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || "Failed to load employees");
      }
      const rows = (await res.json()) as EmployeeOption[];
      setEmployees(rows.filter((e) => e.status !== "TERMINATED"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load employees");
      setEmployees([]);
    } finally {
      setLoadingEmployees(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      setForm(emptyForm());
      setError(null);
      void loadEmployees();
    }
  }, [open, loadEmployees]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function handleResignationDateChange(val: string) {
    const lwd = form.waiveNoticePeriod ? val : addDaysUtc(val, NOTICE_DAYS);
    setForm((f) => ({ ...f, resignationDate: val, lastWorkingDay: lwd }));
  }

  function handleWaiveChange(checked: boolean) {
    const lwd = checked ? form.resignationDate : addDaysUtc(form.resignationDate, NOTICE_DAYS);
    setForm((f) => ({ ...f, waiveNoticePeriod: checked, lastWorkingDay: lwd }));
  }

  function validateNewFiles(files: File[]): string | null {
    for (const file of files) {
      if (file.size > MAX_FILE_BYTES) {
        return `“${file.name}” is larger than 10MB`;
      }
      const lower = file.name.toLowerCase();
      const ext = lower.slice(lower.lastIndexOf("."));
      if (![".pdf", ".doc", ".docx"].includes(ext)) {
        return `“${file.name}” must be PDF, DOC, or DOCX`;
      }
    }
    return null;
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    const err = validateNewFiles(picked);
    if (err) {
      setError(err);
      e.target.value = "";
      return;
    }
    setError(null);
    setForm((f) => ({ ...f, files: [...f.files, ...picked] }));
    e.target.value = "";
  }

  function removeFile(idx: number) {
    setForm((f) => ({ ...f, files: f.files.filter((_, i) => i !== idx) }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!form.employeeId) {
      setError("Select an employee.");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("employeeId", form.employeeId);
      fd.append("exitType", form.exitType);
      fd.append("resignationDate", form.resignationDate);
      fd.append("lastWorkingDay", form.lastWorkingDay);
      fd.append("exitReason", form.exitReason);
      fd.append("additionalNotes", form.additionalNotes);
      fd.append("noticeWaived", form.waiveNoticePeriod ? "true" : "false");
      for (const file of form.files) {
        fd.append("attachments", file);
      }

      const res = await fetch("/api/exit-requests", {
        method: "POST",
        credentials: "include",
        body: fd,
      });
      if (!res.ok) {
        let msg = `Request failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      await Promise.resolve(onSubmitted?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!mounted || !open) return null;

  const modal = (
    <div className="hv" data-page="exit">
      <div className={`scrim open ${drawerStyles.backdrop}`} role="presentation" aria-label="Close dialog" onClick={onClose} />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`drawer open ${x.wide} ${drawerStyles.panel}`}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="door" /></span>
          <div>
            <h3 id={titleId}>Initiate Exit</h3>
            <p>Start the employee separation process</p>
          </div>
          <button type="button" onClick={onClose} className="ibtn x" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div className="db">
            <div className={x.split}>
              <div className="form">
                <p className="sect">Exit Information</p>

                {error && (
                  <div className="info red f full" role="alert">
                    {error}
                  </div>
                )}

                <div className="f">
                  <label>
                    Employee
                    <RequiredMark />
                  </label>
                  <select
                    className="input"
                    value={form.employeeId}
                    onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
                    required
                    disabled={loadingEmployees}
                  >
                    <option value="">
                      {loadingEmployees ? "Loading employees…" : "Select employee"}
                    </option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeCode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="f">
                  <label>
                    Exit Type
                    <RequiredMark />
                  </label>
                  <select
                    className="input"
                    value={form.exitType}
                    onChange={(e) => setForm((f) => ({ ...f, exitType: e.target.value }))}
                    required
                  >
                    <option value="">Select exit type</option>
                    <option value="Resignation">Resignation</option>
                    <option value="Termination">Termination</option>
                    <option value="Retirement">Retirement</option>
                    <option value="Contract End">Contract End</option>
                    <option value="Mutual Separation">Mutual Separation</option>
                  </select>
                </div>

                <div className="f">
                  <label>
                    Resignation Date
                    <RequiredMark />
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={form.resignationDate}
                    onChange={(e) => handleResignationDateChange(e.target.value)}
                    required
                  />
                </div>
                <div className="f">
                  <label>
                    Last Working Day
                    <RequiredMark />
                  </label>
                  <input
                    className="input"
                    type="date"
                    value={form.lastWorkingDay}
                    min={form.resignationDate || undefined}
                    onChange={(e) => setForm((f) => ({ ...f, lastWorkingDay: e.target.value }))}
                    required
                  />
                  <span className="hint">
                    {form.waiveNoticePeriod
                      ? "Matches resignation date when notice is waived"
                      : `Suggested from a ${NOTICE_DAYS}-day notice period. Change it for early release or a different notice.`}
                  </span>
                </div>
                <div className="f full">
                  <label>
                    Exit Reason
                    <RequiredMark />
                  </label>
                  <select
                    className="input"
                    value={form.exitReason}
                    onChange={(e) => setForm((f) => ({ ...f, exitReason: e.target.value }))}
                    required
                  >
                    <option value="">Select reason</option>
                    <option value="Better Opportunity">Better Opportunity</option>
                    <option value="Career Growth">Career Growth</option>
                    <option value="Relocation">Relocation</option>
                    <option value="Retirement">Retirement</option>
                    <option value="Higher Education">Higher Education</option>
                    <option value="Work-Life Balance">Work-Life Balance</option>
                    <option value="Health Reasons">Health Reasons</option>
                    <option value="Personal Reasons">Personal Reasons</option>
                  </select>
                </div>
                <div className="f full">
                  <label>Additional Notes</label>
                  <textarea
                    value={form.additionalNotes}
                    onChange={(e) => setForm((f) => ({ ...f, additionalNotes: e.target.value }))}
                    placeholder="Add any additional information..."
                    rows={3}
                  />
                </div>
                <label className="f full" style={{ flexDirection: "row", gap: 8, alignItems: "center", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    className="chk"
                    checked={form.waiveNoticePeriod}
                    onChange={(e) => handleWaiveChange(e.target.checked)}
                  />
                  <span style={{ fontSize: 12.5 }}>Waive notice period</span>
                </label>
                <div className="f full">
                  <label>Attachments</label>
                  <div
                    className="file"
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const dropped = Array.from(e.dataTransfer.files);
                      const err = validateNewFiles(dropped);
                      if (err) {
                        setError(err);
                        return;
                      }
                      setError(null);
                      setForm((f) => ({ ...f, files: [...f.files, ...dropped] }));
                    }}
                  >
                    <span className="fi"><HvIcon name="upload" /></span>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <b>Upload resignation letter or supporting documents</b>
                      <small>PDF, DOC, DOCX up to 10MB</small>
                    </div>
                    <button
                      type="button"
                      className="btn sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        fileInputRef.current?.click();
                      }}
                    >
                      Choose Files
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx"
                      multiple
                      hidden
                      onChange={handleFileChange}
                    />
                  </div>

                  {form.files.length > 0 && (
                    <div className="list">
                      {form.files.map((file, idx) => (
                        <div key={`${file.name}-${idx}`} className="li">
                          <span className="sq"><HvIcon name="file" /></span>
                          <div className="t"><b>{file.name}</b></div>
                          <button
                            type="button"
                            className="ibtn"
                            onClick={() => removeFile(idx)}
                            aria-label={`Remove ${file.name}`}
                          >
                            <HvIcon name="x" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <aside className="card" style={{ padding: 14, position: "sticky", top: 0 }}>
                <div className="ch"><h3>Approval Workflow</h3></div>
                <div className="wf">
                  {APPROVAL_STEPS.map((step) => (
                    <ApprovalStep key={step.label} step={step} />
                  ))}
                </div>
                <div className="info" style={{ fontSize: 11, display: "block" }}>
                  <b style={{ display: "block", marginBottom: 2 }}>Note</b>
                  Once submitted, the exit request will be sent to the reporting manager for
                  approval. HR will be notified after manager approval.
                </div>
              </aside>
            </div>
          </div>

          <div className="df">
            <button type="button" className="btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={submitting || loadingEmployees}>
              {submitting ? "Submitting…" : "Submit Exit Request"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );

  return createPortal(modal, document.body);
}

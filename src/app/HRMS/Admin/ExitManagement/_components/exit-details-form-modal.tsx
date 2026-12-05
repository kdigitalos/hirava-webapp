"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import drawerStyles from "./drawer.module.css";
import x from "./exit.module.css";
import { initialsOf } from "@/lib/initials";

export type ExitDetailsFormModalProps = {
  open: boolean;
  exitRequestId: string | null;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
};

type ApiAttachment = { fileName: string; relativePath: string };

type ApiRow = {
  id: string;
  status: string;
  exitType: string | null;
  resignationDate: string | null;
  lastWorkingDate: string | null;
  reason: string | null;
  additionalNotes: string | null;
  noticeWaived: boolean;
  attachmentsJson: ApiAttachment[] | null;
  createdAt: string;
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    hireDate: string | null;
    department: { name: string } | null;
    reportsToEmployee: {
      firstName: string;
      lastName: string;
      employeeCode: string;
    } | null;
  };
};

const EXIT_TYPES = [
  "Voluntary Resignation",
  "Resignation",
  "Termination",
  "Retirement",
  "Contract End",
  "Mutual Separation",
];

const EXIT_REASONS = [
  "Better Opportunity",
  "Personal Reasons",
  "Relocation",
  "Higher Education",
  "Health Issues",
  "Work-Life Balance",
  "Other",
];

function toInputDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

function noticeDaysBetween(a: string | null, b: string | null): number | null {
  if (!a || !b) return null;
  const da = new Date(a);
  const db = new Date(b);
  if (Number.isNaN(da.getTime()) || Number.isNaN(db.getTime())) return null;
  return Math.max(0, Math.round((db.getTime() - da.getTime()) / 86400000));
}

function tenureLabel(hireIso: string | null): string {
  if (!hireIso) return "—";
  const start = new Date(hireIso);
  if (Number.isNaN(start.getTime())) return "—";
  const now = new Date();
  if (start > now) return "Not joined yet";
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  if (now.getDate() < start.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years <= 0 && months <= 0) return "Less than a month";
  if (years > 0) return `${years} year${years === 1 ? "" : "s"}`;
  return `${months} month${months === 1 ? "" : "s"}`;
}

function initialsFor(first: string, last: string): string {
  return initialsOf(first, last);
}

type StageState = "done" | "pending" | "rejected" | "future";

function deriveWorkflow(status: string): { mgr: StageState; hr: StageState } {
  switch (status) {
    case "PENDING":
      return { mgr: "pending", hr: "future" };
    case "PENDING_HR":
      return { mgr: "done", hr: "pending" };
    case "APPROVED":
    case "IN_PROGRESS":
    case "COMPLETED":
      return { mgr: "done", hr: "done" };
    case "REJECTED":
      return { mgr: "rejected", hr: "future" };
    default:
      return { mgr: "pending", hr: "future" };
  }
}

// Prototype .wf step dot: done = filled purple tick, rejected = red cross, pending = ringed number, future = soft number.
function StageIndicator({
  index,
  state,
}: {
  index: number;
  state: StageState;
}) {
  if (state === "done") {
    return <span className="d" style={{ background: "var(--green-bg)", color: "var(--green)" }}><HvIcon name="check" /></span>;
  }
  if (state === "rejected") {
    return <span className="d" style={{ background: "var(--red-bg)", color: "var(--red)" }}><HvIcon name="x" /></span>;
  }
  return (
    <span
      className="d"
      style={{ fontSize: 11, fontWeight: 700, ...(state === "pending" ? { background: "#fff", boxShadow: "inset 0 0 0 2px var(--purple)" } : {}) }}
    >
      {index}
    </span>
  );
}

const stageColor = (s: StageState) =>
  s === "done" ? "var(--green)" : s === "rejected" ? "var(--red)" : s === "pending" ? "var(--purple)" : undefined;

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXT = new Set([".pdf", ".doc", ".docx"]);

function validateFile(f: File): string | null {
  if (f.size > MAX_BYTES) return `"${f.name}" exceeds 10MB`;
  const lower = f.name.toLowerCase();
  const dot = lower.lastIndexOf(".");
  const ext = dot >= 0 ? lower.slice(dot) : "";
  if (!ALLOWED_EXT.has(ext)) return `"${f.name}" must be PDF, DOC, or DOCX`;
  return null;
}

export function ExitDetailsFormModal({
  open,
  exitRequestId,
  onClose,
  onSaved,
}: ExitDetailsFormModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [row, setRow] = useState<ApiRow | null>(null);
  const [form, setForm] = useState({
    exitType: "",
    resignationDate: "",
    lastWorkingDate: "",
    reason: "",
    additionalNotes: "",
    noticeWaived: false,
  });
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => setMounted(true), []);

  const loadRow = useCallback(async () => {
    if (!exitRequestId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/exit-requests/${exitRequestId}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load exit case (${res.status})`);
      }
      const r = (await res.json()) as ApiRow;
      setRow(r);
      setForm({
        exitType: r.exitType ?? "",
        resignationDate: toInputDate(r.resignationDate),
        lastWorkingDate: toInputDate(r.lastWorkingDate),
        reason: r.reason ?? "",
        additionalNotes: r.additionalNotes ?? "",
        noticeWaived: r.noticeWaived,
      });
      setNewFiles([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load exit case");
    } finally {
      setLoading(false);
    }
  }, [exitRequestId]);

  useEffect(() => {
    if (!open || !exitRequestId) return;
    void loadRow();
  }, [open, exitRequestId, loadRow]);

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

  function pickFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    const accepted: File[] = [];
    for (const f of Array.from(files)) {
      const err = validateFile(f);
      if (err) {
        setError(err);
        return;
      }
      accepted.push(f);
    }
    setError(null);
    setNewFiles((prev) => [...prev, ...accepted]);
  }

  function removeNewFile(idx: number) {
    setNewFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!exitRequestId) return;
    setError(null);
    setSaving(true);
    try {
      const patchRes = await fetch(`/api/exit-requests/${exitRequestId}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          exitType: form.exitType.trim() || null,
          resignationDate: form.resignationDate || null,
          lastWorkingDate: form.lastWorkingDate || null,
          reason: form.reason.trim() || null,
          additionalNotes: form.additionalNotes.trim() || null,
          noticeWaived: form.noticeWaived,
        }),
      });
      if (!patchRes.ok) {
        const j = (await patchRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Save failed (${patchRes.status})`);
      }

      if (newFiles.length > 0) {
        const fd = new FormData();
        newFiles.forEach((f) => fd.append("attachments", f));
        const upRes = await fetch(
          `/api/exit-requests/${exitRequestId}/attachments`,
          {
            method: "POST",
            credentials: "include",
            body: fd,
          },
        );
        if (!upRes.ok) {
          const j = (await upRes.json().catch(() => null)) as { error?: string } | null;
          throw new Error(j?.error ?? `Attachment upload failed (${upRes.status})`);
        }
      }

      await Promise.resolve(onSaved?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || !open || !exitRequestId) return null;

  const emp = row?.employee;
  const name = emp ? `${emp.firstName} ${emp.lastName}`.trim() || "Employee" : "Employee";
  const empCode = emp?.employeeCode ?? "—";
  const department = emp?.department?.name?.trim() ?? "—";
  const initials = emp ? initialsFor(emp.firstName, emp.lastName) : "—";
  const submittedAt = fmtShortDate(row?.createdAt);
  const hireDate = fmtShortDate(emp?.hireDate ?? null);
  const computedNoticeDays = noticeDaysBetween(form.resignationDate, form.lastWorkingDate);
  const noticeDaysLabel =
    form.noticeWaived
      ? "Waived"
      : computedNoticeDays != null
        ? `${computedNoticeDays} days`
        : "—";
  const tenure = tenureLabel(emp?.hireDate ?? null);
  const workflow = deriveWorkflow(row?.status ?? "PENDING");
  const managerLabel = (() => {
    const rt = emp?.reportsToEmployee;
    if (!rt) return "—";
    const n = `${rt.firstName ?? ""} ${rt.lastName ?? ""}`.trim();
    return n || "—";
  })();
  const existingAttachments: ApiAttachment[] = row?.attachmentsJson ?? [];

  const modal = (
    <div className="hv" data-page="exit">
      <div className={`scrim open ${drawerStyles.backdrop}`} role="presentation" aria-label="Close dialog" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`drawer open ${drawerStyles.panel}`}
        style={{ width: "min(900px, calc(100vw - 24px))" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="file" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>Exit Details - {name}</h3>
            <p>View and manage exit details</p>
          </div>
          <button type="button" onClick={onClose} className="ibtn x" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
          <div className="db">
            {error ? (
              <div className="info red" role="alert" style={{ marginBottom: 14 }}>
                <HvIcon name="alert" />{error}
              </div>
            ) : null}

            {loading || !row ? (
              <div className="empty"><HvIcon name="clock" />Loading…</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {/* Employee + timeline | approval workflow */}
                <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
                  <section className="clr" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 12 }}>
                    <div className="who">
                      <Avatar name={name} initials={initials} size="" />
                      <div style={{ minWidth: 0 }}>
                        <b>{name}</b>
                        <small>
                          {empCode} • {department}
                        </small>
                      </div>
                    </div>
                    <div>
                      <h3 className="sr-only">Exit Timeline</h3>
                      <dl className="mini">
                        <div><small>Joining Date</small><b style={{ fontSize: 13 }}>{hireDate}</b></div>
                        <div><small>Notice Period</small><b style={{ fontSize: 13 }}>{noticeDaysLabel}</b></div>
                        <div><small>Tenure</small><b style={{ fontSize: 13 }}>{tenure}</b></div>
                      </dl>
                    </div>
                  </section>

                  <section className="clr">
                    <p className="sect" style={{ marginTop: 0, marginBottom: 12 }}>Approval Workflow</p>
                    <ol className={`wf ${x.wfRow}`} style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
                      <li className="st" style={{ paddingBottom: 0 }}>
                        <StageIndicator index={1} state="done" />
                        <div style={{ minWidth: 0 }}>
                          <b>Employee</b>
                          <small style={{ color: "var(--green)", display: "block" }}>Submitted</small>
                          <small style={{ display: "block" }}>{submittedAt}</small>
                        </div>
                      </li>
                      <li className="st" style={{ paddingBottom: 0 }}>
                        <StageIndicator index={2} state={workflow.mgr} />
                        <div style={{ minWidth: 0 }}>
                          <b>Manager Approval</b>
                          <small style={{ color: stageColor(workflow.mgr), display: "block" }}>
                            {workflow.mgr === "done"
                              ? "Approved"
                              : workflow.mgr === "rejected"
                                ? "Rejected"
                                : workflow.mgr === "pending"
                                  ? "Pending"
                                  : "Awaiting"}
                          </small>
                          <small style={{ display: "block" }}>{managerLabel}</small>
                        </div>
                      </li>
                      <li className="st" style={{ paddingBottom: 0 }}>
                        <StageIndicator index={3} state={workflow.hr} />
                        <div style={{ minWidth: 0 }}>
                          <b>HR Approval</b>
                          <small style={{ color: stageColor(workflow.hr), display: "block" }}>
                            {workflow.hr === "done"
                              ? "Approved"
                              : workflow.hr === "pending"
                                ? "Pending"
                                : "Awaiting"}
                          </small>
                        </div>
                      </li>
                    </ol>
                  </section>
                </div>

                {/* Exit Information */}
                <section className="form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                  <p className="sect">Exit Information</p>

                  <div className="f">
                    <label>
                      Exit Type <i>*</i>
                    </label>
                    <select
                      className="input"
                      value={form.exitType}
                      onChange={(e) => setForm((f) => ({ ...f, exitType: e.target.value }))}
                      required
                    >
                      <option value="">Select exit type</option>
                      {EXIT_TYPES.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <div className="f">
                    <label>
                      Resignation Date <i>*</i>
                    </label>
                    <input
                      className="input"
                      type="date"
                      value={form.resignationDate}
                      onChange={(e) => setForm((f) => ({ ...f, resignationDate: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="f">
                    <label>
                      Last Working Day <i>*</i>
                    </label>
                    <input
                      className="input"
                      type="date"
                      value={form.lastWorkingDate}
                      onChange={(e) => setForm((f) => ({ ...f, lastWorkingDate: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="f">
                    <label>
                      Exit Reason <i>*</i>
                    </label>
                    <select
                      className="input"
                      value={form.reason}
                      onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                      required
                    >
                      <option value="">Select reason</option>
                      {EXIT_REASONS.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </div>

                  <div className="info f full" style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center" }}>
                    <span>
                      {computedNoticeDays != null
                        ? `Notice period: ${computedNoticeDays} days`
                        : "Set resignation date and last working day to compute notice period"}
                    </span>
                    <label style={{ display: "inline-flex", gap: 8, alignItems: "center", cursor: "pointer", fontWeight: 600 }}>
                      <input
                        type="checkbox"
                        className="chk"
                        checked={form.noticeWaived}
                        onChange={(e) => setForm((f) => ({ ...f, noticeWaived: e.target.checked }))}
                      />
                      Waive notice period
                    </label>
                  </div>

                  <div className="f full">
                    <label>Additional Notes</label>
                    <textarea
                      value={form.additionalNotes}
                      onChange={(e) => setForm((f) => ({ ...f, additionalNotes: e.target.value }))}
                      rows={3}
                      placeholder="Add any additional information..."
                    />
                  </div>

                  <div className="f full">
                    <label>Attachments</label>

                    {existingAttachments.length > 0 ? (
                      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 6 }}>
                        {existingAttachments.map((a, i) => (
                          <div key={`${a.relativePath}-${i}`} className="li" style={{ border: "1px solid #f0edf7" }}>
                            <span className="sq"><HvIcon name="file" /></span>
                            <div className="t"><b>{a.fileName}</b></div>
                            <a href={`/uploads/${a.relativePath}`} target="_blank" rel="noreferrer" className="more">
                              View
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    <div
                      className="file"
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        pickFiles(e.dataTransfer.files);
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
                        multiple
                        accept=".pdf,.doc,.docx"
                        hidden
                        onChange={(e) => {
                          pickFiles(e.target.files);
                          if (fileInputRef.current) fileInputRef.current.value = "";
                        }}
                      />
                    </div>

                    {newFiles.length > 0 ? (
                      <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 6 }}>
                        {newFiles.map((f, i) => (
                          <div key={`${f.name}-${i}`} className="li" style={{ border: "1px solid var(--purple-line)", background: "#f7f3ff" }}>
                            <span className="sq"><HvIcon name="file" /></span>
                            <div className="t"><b>{f.name}</b></div>
                            <button type="button" className="btn link" style={{ color: "var(--red)" }} onClick={() => removeNewFile(i)} aria-label={`Remove ${f.name}`}>
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </section>
              </div>
            )}
          </div>

          <div className="df">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving || loading}>
              {saving ? "Saving…" : "Submit Exit Request"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );

  return createPortal(modal, document.body);
}
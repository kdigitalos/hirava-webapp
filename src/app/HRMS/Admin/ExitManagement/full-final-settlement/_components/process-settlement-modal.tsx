"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import x from "../../_components/exit.module.css";

import type { FnfSettlementListRow } from "../_lib/fnf-settlement-client-types";

export type ProcessSettlementModalProps = {
  open: boolean;
  /** When set, modal loads and updates this settlement; otherwise creates a new one. */
  editId: string | null;
  /**
   * When set (and editId is null), seeds the new-settlement form from this
   * exit request: pre-selects the employee, fills exit date / department, and
   * links the exit request. The employee dropdown is locked in this mode so
   * the settlement can't drift from the exit case it was opened from.
   */
  prefillExitRequestId?: string | null;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
};

type EmployeeOption = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  department: { name: string } | null;
};

type ExitReqOption = { id: string; employeeId: string; lastWorkingDate: string | null };

const FNF_STATUS_OPTIONS = [
  { value: "DRAFT", label: "Draft" },
  { value: "UNDER_REVIEW", label: "Under Review" },
  { value: "APPROVED", label: "Approved" },
  { value: "COMPLETED", label: "Completed" },
  { value: "OVERDUE", label: "Overdue" },
];

function paiseToRupeeInput(p: number): string {
  return String(Math.round(p) / 100);
}

export function ProcessSettlementModal({
  open,
  editId,
  prefillExitRequestId,
  onClose,
  onSaved,
}: ProcessSettlementModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [exitRequests, setExitRequests] = useState<ExitReqOption[]>([]);
  const [estimate, setEstimate] = useState<{ lines: { label: string; amount: string; kind: string }[]; notes: string[] } | null>(null);
  const [estimating, setEstimating] = useState(false);

  async function runEstimate() {
    if (!form.employeeId || !form.exitDate) {
      setError("Choose the employee and exit date first.");
      return;
    }
    setEstimating(true);
    setError(null);
    try {
      const query = new URLSearchParams({ employeeId: form.employeeId, exitDate: form.exitDate.slice(0, 10) });
      const res = await fetch(`/api/fnf-settlements/estimate?${query}`, { cache: "no-store" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? body?.detail ?? `Could not estimate (${res.status})`);
      setEstimate({ lines: body.lines ?? [], notes: body.notes ?? [] });
      setForm((f) => ({ ...f, netAmount: body.netAmount, companyPayout: body.companyPayout,
        employeeRecovery: Number(body.employeeRecovery) ? body.employeeRecovery : "" }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not estimate");
    } finally {
      setEstimating(false);
    }
  }

  const [form, setForm] = useState({
    employeeId: "",
    exitDate: "",
    departmentLabel: "",
    netAmount: "",
    companyPayout: "",
    employeeRecovery: "",
    exitRequestId: "",
    status: "DRAFT",
    notes: "",
  });

  const loadEmployeesAndExits = useCallback(async () => {
    try {
      const [er, ex] = await Promise.all([
        fetch("/api/employees", { credentials: "include", cache: "no-store" }),
        fetch("/api/exit-requests", { credentials: "include", cache: "no-store" }),
      ]);
      if (er.ok) {
        setEmployees((await er.json()) as EmployeeOption[]);
      }
      if (ex.ok) {
        const raw = (await ex.json()) as {
          id: string;
          employeeId: string;
          lastWorkingDate: string | Date | null;
        }[];
        setExitRequests(
          raw.map((r) => ({
            id: r.id,
            employeeId: r.employeeId,
            lastWorkingDate:
              r.lastWorkingDate == null
                ? null
                : typeof r.lastWorkingDate === "string"
                  ? r.lastWorkingDate.slice(0, 10)
                  : new Date(r.lastWorkingDate).toISOString().slice(0, 10),
          })),
        );
      }
    } catch {
      /* ignore — form still usable if lists empty */
    }
  }, []);

  const loadSettlement = useCallback(async () => {
    if (!editId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/fnf-settlements/${editId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Load failed (${res.status})`);
      }
      const j = (await res.json()) as { settlement: FnfSettlementListRow };
      const s = j.settlement;
      setForm({
        employeeId: s.employeeId,
        exitDate: s.exitDateIso,
        departmentLabel: s.department,
        netAmount: paiseToRupeeInput(s.netAmountPaise),
        companyPayout:
          s.companyPayoutPaise != null ? paiseToRupeeInput(s.companyPayoutPaise) : "",
        employeeRecovery:
          s.employeeRecoveryPaise != null ? paiseToRupeeInput(s.employeeRecoveryPaise) : "",
        exitRequestId: s.exitRequestId ?? "",
        status: s.status,
        notes: s.notes ?? "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load settlement");
    } finally {
      setLoading(false);
    }
  }, [editId]);

  const loadPrefill = useCallback(async (exitRequestId: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/exit-requests/${exitRequestId}`, {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load exit case (${res.status})`);
      }
      const r = (await res.json()) as {
        id: string;
        employeeId: string;
        lastWorkingDate: string | null;
        employee?: {
          id: string;
          department?: { name: string } | null;
        } | null;
      };
      const lwd =
        typeof r.lastWorkingDate === "string"
          ? r.lastWorkingDate.slice(0, 10)
          : "";
      const deptName = r.employee?.department?.name?.trim() ?? "";
      setForm({
        employeeId: r.employee?.id ?? r.employeeId ?? "",
        exitDate: lwd,
        departmentLabel: deptName,
        netAmount: "",
        companyPayout: "",
        employeeRecovery: "",
        exitRequestId: r.id,
        status: "DRAFT",
        notes: "",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load exit case");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    void loadEmployeesAndExits();
  }, [open, loadEmployeesAndExits]);

  useEffect(() => {
    if (!open) return;
    if (editId) {
      void loadSettlement();
    } else if (prefillExitRequestId) {
      void loadPrefill(prefillExitRequestId);
    } else {
      setError(null);
      setLoading(false);
      setForm({
        employeeId: "",
        exitDate: "",
        departmentLabel: "",
        netAmount: "",
        companyPayout: "",
        employeeRecovery: "",
        exitRequestId: "",
        status: "DRAFT",
        notes: "",
      });
    }
  }, [open, editId, prefillExitRequestId, loadSettlement, loadPrefill]);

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

  function onEmployeeChange(employeeId: string) {
    const emp = employees.find((e) => e.id === employeeId);
    setForm((f) => ({
      ...f,
      employeeId,
      departmentLabel: emp?.department?.name?.trim() ? emp.department.name : f.departmentLabel,
      exitRequestId: "",
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    const payload = {
      employeeId: form.employeeId.trim(),
      exitDate: form.exitDate.trim(),
      departmentLabel: form.departmentLabel.trim(),
      netAmount: form.netAmount.trim() === "" ? NaN : Number(form.netAmount.replace(/,/g, "")),
      companyPayout:
        form.companyPayout.trim() === "" ? null : Number(form.companyPayout.replace(/,/g, "")),
      employeeRecovery:
        form.employeeRecovery.trim() === ""
          ? null
          : Number(form.employeeRecovery.replace(/,/g, "")),
      exitRequestId: form.exitRequestId.trim() || null,
      status: form.status,
      notes: form.notes.trim() || null,
    };

    try {
      const url = editId ? `/api/fnf-settlements/${editId}` : "/api/fnf-settlements";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      let msg = `Save failed (${res.status})`;
      if (!res.ok) {
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success(editId ? "Settlement updated" : "Settlement created");
      await Promise.resolve(onSaved?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || !open) return null;

  const exitOpts = exitRequests.filter((r) => r.employeeId === form.employeeId);
  const isEdit = Boolean(editId);
  const isPrefilled = !isEdit && Boolean(prefillExitRequestId);
  const employeeLocked = isEdit || isPrefilled;

  const modal = (
    <div className="hv" data-page="exit">
      <div className="scrim open" role="presentation" aria-label="Close dialog" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="modal open"
        style={{ width: "min(780px, calc(100vw - 24px))", maxHeight: "min(90dvh, 760px)" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="wallet" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>{isEdit ? "Edit settlement" : "Process settlement"}</h3>
            <p>
              {isEdit ? "Update amounts, dates, and workflow status." : "Create a full & final record for an exiting employee."}
            </p>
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

            {loading && isEdit ? (
              <div className="empty"><HvIcon name="clock" />Loading…</div>
            ) : (
              <div className="form three">
                <div className={`f ${x.span2}`}>
                  <label>Employee</label>
                  <select
                    className="input"
                    required
                    value={form.employeeId}
                    onChange={(e) => onEmployeeChange(e.target.value)}
                    disabled={employeeLocked}
                  >
                    <option value="">Select employee</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {`${emp.firstName} ${emp.lastName}`.trim()} ({emp.employeeCode})
                      </option>
                    ))}
                  </select>
                  {isEdit ? (
                    <span className="hint">Employee cannot be changed when editing.</span>
                  ) : isPrefilled ? (
                    <span className="hint">Pre-filled from the selected exit case.</span>
                  ) : null}
                </div>

                <div className="f">
                  <label>Exit date</label>
                  <input
                    className="input"
                    type="date"
                    required
                    value={form.exitDate}
                    onChange={(e) => setForm((f) => ({ ...f, exitDate: e.target.value }))}
                  />
                </div>
                <div className="f">
                  <label>Status</label>
                  <select
                    className="input"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    {/* A new settlement always starts as a draft (the server refuses anything else); it is submitted for review from the list. */}
                    {(editId ? FNF_STATUS_OPTIONS : FNF_STATUS_OPTIONS.slice(0, 1)).map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="f">
                  <label>Department</label>
                  <input
                    className="input"
                    type="text"
                    required
                    value={form.departmentLabel}
                    onChange={(e) => setForm((f) => ({ ...f, departmentLabel: e.target.value }))}
                    placeholder="e.g. Engineering"
                  />
                </div>

                <div className="f">
                  <label>Linked exit request (optional)</label>
                  <select
                    className="input"
                    value={form.exitRequestId}
                    onChange={(e) => setForm((f) => ({ ...f, exitRequestId: e.target.value }))}
                    disabled={!form.employeeId}
                  >
                    <option value="">None</option>
                    {exitOpts.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.id.slice(0, 8)}…
                        {r.lastWorkingDate ? ` · LWD ${r.lastWorkingDate}` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="info f full" style={{ display: "block" }}>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontSize: 12 }}>Pre-fill the amounts from payroll, leave balances and unpaid claims, then adjust.</span>
                    <button type="button" className="btn sm" onClick={() => void runEstimate()} disabled={estimating}>
                      <HvIcon name="spark" />
                      {estimating ? "Estimating…" : "Estimate from Hirava data"}
                    </button>
                  </div>
                  {estimate && (
                    <div style={{ marginTop: 10, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "4px 24px", fontSize: 12, color: "var(--ink-2)" }}>
                      {estimate.lines.length ? estimate.lines.map((line) => (
                        <div key={line.label} style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                          <span>{line.label}</span>
                          <b style={{ fontVariantNumeric: "tabular-nums" }}>{line.kind === "recovery" ? "−" : ""}₹{Number(line.amount).toLocaleString("en-IN", { minimumFractionDigits: 2 })}</b>
                        </div>
                      )) : <p style={{ color: "var(--muted)" }}>Nothing to pay out was found.</p>}
                      {estimate.notes.map((note) => <p key={note} style={{ color: "var(--amber)" }}>{note}</p>)}
                    </div>
                  )}
                </div>

                <div className="f">
                  <label>Net settlement (INR)</label>
                  <input
                    className="input"
                    type="text"
                    inputMode="decimal"
                    required
                    value={form.netAmount}
                    onChange={(e) => setForm((f) => ({ ...f, netAmount: e.target.value }))}
                    placeholder="e.g. 111500"
                  />
                </div>
                <div className="f">
                  <label>Company payout (INR, optional)</label>
                  <input
                    className="input"
                    type="text"
                    inputMode="decimal"
                    value={form.companyPayout}
                    onChange={(e) => setForm((f) => ({ ...f, companyPayout: e.target.value }))}
                    placeholder="For charts / payable"
                  />
                </div>
                <div className="f">
                  <label>Employee recovery (INR, optional)</label>
                  <input
                    className="input"
                    type="text"
                    inputMode="decimal"
                    value={form.employeeRecovery}
                    onChange={(e) => setForm((f) => ({ ...f, employeeRecovery: e.target.value }))}
                    placeholder="Deductions / recoveries"
                  />
                </div>

                <div className="f full">
                  <label>Notes</label>
                  <textarea
                    value={form.notes}
                    onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                    rows={2}
                    placeholder="Internal notes"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="df">
            <button type="button" className="btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving || (isEdit && loading)}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Create settlement"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
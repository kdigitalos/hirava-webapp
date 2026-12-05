"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import type { EmployeeDetailsStored } from "@/app/Admin/EmployeeManagement/employee-directory/_lib/map-employee-directory-row";
import { HvIcon } from "@/features/hv/HvIcon";

export type InitiateConfirmationModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void | Promise<void>;
};

type ApiEmployee = {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  hireDate: string | null;
  employeeDetails?: unknown;
  department: { name: string } | null;
  reportsToEmployee?: { firstName: string; lastName: string } | null;
};

function parseDetails(raw: unknown): EmployeeDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as EmployeeDetailsStored;
}

function RequiredMark() {
  return (
    <i aria-hidden>
      {" "}
      *
    </i>
  );
}

function toDateInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function InitiateConfirmationModal({
  open,
  onClose,
  onSubmitted,
}: InitiateConfirmationModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [employees, setEmployees] = useState<ApiEmployee[]>([]);
  const [loadingEmp, setLoadingEmp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [employeeId, setEmployeeId] = useState("");
  const [departmentLabel, setDepartmentLabel] = useState("—");
  const [reportingManager, setReportingManager] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [probationStart, setProbationStart] = useState("");
  const [probationEnd, setProbationEnd] = useState("");
  const [extensions, setExtensions] = useState("0");
  const [formStatus, setFormStatus] = useState<"Active Probation" | "Extended" | "Confirmed">(
    "Active Probation",
  );

  useEffect(() => setMounted(true), []);

  const loadEmployees = useCallback(async () => {
    setLoadingEmp(true);
    setError(null);
    try {
      const res = await fetch("/api/employees", { credentials: "include", cache: "no-store" });
      if (!res.ok) throw new Error("Could not load employees");
      const raw = (await res.json()) as ApiEmployee[];
      setEmployees(Array.isArray(raw) ? raw : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load employees");
      setEmployees([]);
    } finally {
      setLoadingEmp(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setEmployeeId("");
    setDepartmentLabel("—");
    setReportingManager("");
    setJoiningDate("");
    setProbationStart("");
    setProbationEnd("");
    setExtensions("0");
    setFormStatus("Active Probation");
    void loadEmployees();
  }, [open, loadEmployees]);

  useEffect(() => {
    if (!employeeId) {
      setDepartmentLabel("—");
      setReportingManager("");
      return;
    }
    const emp = employees.find((e) => e.id === employeeId);
    if (!emp) return;
    setDepartmentLabel(emp.department?.name?.trim() || "—");
    const j = toDateInput(emp.hireDate);
    if (j) setJoiningDate(j);
    const fromReports = emp.reportsToEmployee
      ? `${emp.reportsToEmployee.firstName} ${emp.reportsToEmployee.lastName}`.trim()
      : "";
    const fromDetails = parseDetails(emp.employeeDetails).manager?.trim() ?? "";
    setReportingManager(fromReports || fromDetails);
  }, [employeeId, employees]);

  const mapStatus = (s: "Active Probation" | "Extended" | "Confirmed") => {
    if (s === "Confirmed") return "CONFIRMED" as const;
    if (s === "Extended") return "EXTENDED" as const;
    return "ACTIVE_PROBATION" as const;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!employeeId || !reportingManager.trim() || !joiningDate || !probationStart || !probationEnd) {
      setError("Please complete all required fields.");
      return;
    }
    const ext = Number.parseInt(extensions, 10);
    if (!Number.isInteger(ext) || ext < 0) {
      setError("Extensions must be a non-negative whole number.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/probation-records", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          reportingManager: reportingManager.trim(),
          joiningDate,
          probationStart,
          probationEnd,
          extensions: ext,
          status: mapStatus(formStatus),
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Save failed (${res.status})`);
      }
      toast.success("Probation record created");
      await onSubmitted?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted || !open) return null;

  return createPortal(
    <div className="hv" data-page="probation">
      <div className="scrim open" role="presentation" onClick={() => (submitting ? null : onClose())} />
      <form role="dialog" aria-modal aria-labelledby={titleId} className="modal open" onSubmit={handleSubmit}>
        <div className="dh">
          <span className="sq" aria-hidden>
            <HvIcon name="userplus" />
          </span>
          <div>
            <h3 id={titleId}>Initiate confirmation</h3>
          </div>
          <button
            type="button"
            onClick={() => (submitting ? null : onClose())}
            className="ibtn x"
            aria-label="Close"
          >
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db">
          {error && (
            <div className="info red" style={{ marginBottom: 14 }} role="alert">
              <HvIcon name="alert" />
              {error}
            </div>
          )}

          <div className="form">
            <div className="f">
              <label htmlFor={`${titleId}-emp`}>
                Employee<RequiredMark />
              </label>
              <select
                id={`${titleId}-emp`}
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                disabled={loadingEmp || submitting}
                className="input"
              >
                <option value="">{loadingEmp ? "Loading…" : "Select employee"}</option>
                {employees.map((o) => (
                  <option key={o.id} value={o.id}>
                    {`${o.firstName} ${o.lastName}`.trim()} ({o.employeeCode})
                  </option>
                ))}
              </select>
            </div>

            <div className="f">
              <label>Department</label>
              <input className="input" value={departmentLabel} disabled readOnly />
              <span className="hint">From employee profile</span>
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-mgr`}>
                Reporting manager<RequiredMark />
              </label>
              <input
                id={`${titleId}-mgr`}
                className="input"
                value={reportingManager}
                onChange={(e) => setReportingManager(e.target.value)}
                placeholder="e.g. Rahul Verma"
                required
                disabled={submitting}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-join`}>
                Joining date<RequiredMark />
              </label>
              <input
                id={`${titleId}-join`}
                type="date"
                required
                className="input"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-start`}>
                Probation start<RequiredMark />
              </label>
              <input
                id={`${titleId}-start`}
                type="date"
                required
                className="input"
                value={probationStart}
                onChange={(e) => setProbationStart(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-end`}>
                Probation end<RequiredMark />
              </label>
              <input
                id={`${titleId}-end`}
                type="date"
                required
                className="input"
                value={probationEnd}
                onChange={(e) => setProbationEnd(e.target.value)}
                disabled={submitting}
              />
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-ext`}>Extensions</label>
              <input
                id={`${titleId}-ext`}
                type="number"
                min={0}
                step={1}
                className="input"
                value={extensions}
                onChange={(e) => setExtensions(e.target.value)}
                disabled={submitting}
              />
              <span className="hint">Number of extension events</span>
            </div>

            <div className="f">
              <label htmlFor={`${titleId}-status`}>Status</label>
              <select
                id={`${titleId}-status`}
                className="input"
                value={formStatus}
                onChange={(e) =>
                  setFormStatus(e.target.value as "Active Probation" | "Extended" | "Confirmed")
                }
                disabled={submitting}
              >
                <option value="Active Probation">Active Probation</option>
                <option value="Extended">Extended</option>
                <option value="Confirmed">Confirmed</option>
              </select>
              <span className="hint">Overdue is set automatically when the end date has passed</span>
            </div>
          </div>
        </div>

        <div className="df">
          <button className="btn" type="button" onClick={() => onClose()} disabled={submitting}>
            Cancel
          </button>
          <button className="btn primary" type="submit" disabled={submitting || loadingEmp}>
            {submitting ? "Saving…" : "Submit"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

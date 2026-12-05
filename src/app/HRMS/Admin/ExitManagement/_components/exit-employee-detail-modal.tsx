"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { OffboardingPanel } from "@/features/offboarding/OffboardingPanel";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import drawerStyles from "./drawer.module.css";
import { initialsOf } from "@/lib/initials";

export type ExitEmployeeDetailModalProps = {
  open: boolean;
  exitRequestId: string | null;
  onClose: () => void;
  onEditDetails?: (exitRequestId: string) => void;
  onOpenClearance?: (exitRequestId: string) => void;
  onOpenFnf?: (exitRequestId: string) => void;
};

type ApiRow = {
  id: string;
  status: string;
  exitType: string | null;
  resignationDate: string | null;
  lastWorkingDate: string | null;
  reason: string | null;
  additionalNotes: string | null;
  noticeWaived: boolean;
  departmentEntered: string | null;
  managerEntered: string | null;
  contactEmail: string | null;
  clearanceJson: unknown;
  fnfSettlements?: { status: string; updatedAt?: string | Date | null }[];
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    email: string | null;
    phone: string | null;
    hireDate: string | null;
    workLocation: string | null;
    employeeDetails: unknown;
    department: { name: string } | null;
    jobTitle: { name: string } | null;
    reportsToEmployee: { firstName: string; lastName: string; employeeCode: string } | null;
  };
};

type ProcessStatus = "Pending" | "In Progress" | "Completed" | "Cancelled";

// Prototype chip colours.
const STATUS_STYLES: Record<ProcessStatus, string> = {
  Pending: "chip amber",
  "In Progress": "chip blue",
  Completed: "chip green",
  Cancelled: "chip red",
};

function clearanceFor(status: string, clearanceJson: unknown): ProcessStatus {
  if (status === "COMPLETED") return "Completed";
  if (status === "REJECTED") return "Cancelled";
  if (
    clearanceJson &&
    typeof clearanceJson === "object" &&
    Array.isArray((clearanceJson as { departments?: unknown }).departments)
  ) {
    const depts = (clearanceJson as { departments: unknown[] }).departments;
    if (depts.length > 0) {
      const statuses = depts.map((d) => {
        if (!d || typeof d !== "object") return null;
        const v = (d as { status?: unknown }).status;
        return typeof v === "string" ? v : null;
      });
      if (statuses.every((s) => s === "Approved")) return "Completed";
      if (statuses.some((s) => s === "Approved" || s === "Rejected"))
        return "In Progress";
      return "Pending";
    }
  }
  if (status === "IN_PROGRESS") return "In Progress";
  return "Pending";
}

function ffFor(
  status: string,
  settlements: { status: string }[] | undefined,
): ProcessStatus {
  const latest = settlements?.[0]?.status;
  if (latest === "APPROVED" || latest === "COMPLETED") return "Completed";
  if (
    latest === "DRAFT" ||
    latest === "UNDER_REVIEW" ||
    latest === "OVERDUE"
  ) {
    return "In Progress";
  }
  if (status === "COMPLETED") return "Completed";
  if (status === "REJECTED") return "Cancelled";
  return "Pending";
}

function parseDetailsLocation(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const o = raw as Record<string, unknown>;
  const loc = typeof o.location === "string" ? o.location.trim() : "";
  if (loc) return loc;
  const addr = typeof o.address === "string" ? o.address.trim() : "";
  return addr;
}

function fmtLongDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
}

function diffInDays(fromIso: string | null, toIso: string | null): number | null {
  if (!fromIso || !toIso) return null;
  const a = new Date(fromIso);
  const b = new Date(toIso);
  if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return null;
  return Math.max(0, Math.round((b.getTime() - a.getTime()) / 86400000));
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
  const parts: string[] = [];
  if (years > 0) parts.push(`${years} year${years === 1 ? "" : "s"}`);
  if (months > 0) parts.push(`${months} month${months === 1 ? "" : "s"}`);
  return parts.join(" ");
}

function initialsFor(first: string, last: string): string {
  return initialsOf(first, last);
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="li" style={{ padding: "6px 0" }}>
      <span className="sq" style={{ width: 30, height: 30, borderRadius: 9 }}><HvIcon name={icon} size={15} /></span>
      <div className="t">
        <small>{label}</small>
        <b title={value || undefined}>{value || "—"}</b>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="sect" style={{ marginTop: 0, marginBottom: 6 }}>{children}</p>;
}

export function ExitEmployeeDetailModal({
  open,
  exitRequestId,
  onClose,
  onEditDetails,
  onOpenClearance,
  onOpenFnf,
}: ExitEmployeeDetailModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [row, setRow] = useState<ApiRow | null>(null);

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
      setRow((await res.json()) as ApiRow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load exit case");
      setRow(null);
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

  if (!mounted || !open || !exitRequestId) return null;

  const emp = row?.employee;
  const name = emp ? `${emp.firstName} ${emp.lastName}`.trim() || "Employee" : "—";
  const initials = emp ? initialsFor(emp.firstName, emp.lastName) : "—";
  const jobTitle = emp?.jobTitle?.name?.trim() || "—";
  const empCode = emp?.employeeCode || "—";
  const department =
    emp?.department?.name?.trim() || row?.departmentEntered?.trim() || "—";
  const managerName = (() => {
    const rt = emp?.reportsToEmployee;
    if (rt) {
      const n = `${rt.firstName ?? ""} ${rt.lastName ?? ""}`.trim();
      if (n) return n;
    }
    return row?.managerEntered?.trim() || "—";
  })();
  const email = emp?.email?.trim() || row?.contactEmail?.trim() || "—";
  const phone = emp?.phone?.trim() || "—";
  const location =
    emp?.workLocation?.trim() ||
    (emp ? parseDetailsLocation(emp.employeeDetails) : "") ||
    "—";
  const exitType = row?.exitType?.trim() || "—";
  const exitReason = row?.reason?.trim() || "—";
  const noticeStart = fmtLongDate(row?.resignationDate ?? null);
  const lastWorkingDay = fmtLongDate(row?.lastWorkingDate ?? null);
  const noticeDays = diffInDays(
    row?.resignationDate ?? null,
    row?.lastWorkingDate ?? null,
  );
  const noticeLabel =
    row?.noticeWaived ? "Waived" : noticeDays != null ? `${noticeDays} days` : "—";
  const hireDate = fmtLongDate(emp?.hireDate ?? null);
  const tenure = tenureLabel(emp?.hireDate ?? null);
  const clearance = row ? clearanceFor(row.status, row.clearanceJson) : "Pending";
  const ff = row ? ffFor(row.status, row.fnfSettlements) : "Pending";

  const modal = (
    <div className="hv" data-page="exit">
      <div className={`scrim open ${drawerStyles.backdrop}`} role="presentation" aria-label="Close dialog" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`drawer open ${drawerStyles.panel}`}
        style={{ width: "min(880px, calc(100vw - 24px))" }}
      >
        <div className="dh">
          <Avatar name={name} initials={initials} size="lg" />
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id={titleId}>{name}</h3>
            <p>{jobTitle} · {empCode}</p>
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <span className={STATUS_STYLES[clearance]}>Clearance: {clearance}</span>
            <span className={STATUS_STYLES[ff]}>F&amp;F: {ff}</span>
          </div>
          <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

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
              {/* Personal | Work | Exit Information */}
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: 14 }}>
                <section className="clr">
                  <SectionTitle>Personal Information</SectionTitle>
                  <InfoRow icon="mail" label="Email" value={email} />
                  <InfoRow icon="phone" label="Phone" value={phone} />
                  <InfoRow icon="pin" label="Location" value={location} />
                </section>

                <section className="clr">
                  <SectionTitle>Work Information</SectionTitle>
                  <InfoRow icon="building" label="Department" value={department} />
                  <InfoRow icon="users" label="Reporting Manager" value={managerName} />
                  <InfoRow icon="cal" label="Date of Joining" value={hireDate} />
                  <InfoRow icon="clock" label="Total Tenure" value={tenure} />
                </section>

                <section className="clr">
                  <SectionTitle>Exit Information</SectionTitle>
                  <div className="mini" style={{ gridTemplateColumns: "1fr 1fr", marginBottom: 4 }}>
                    <div style={{ background: "var(--amber-bg)", borderColor: "#fde68a", minWidth: 0 }}>
                      <small style={{ color: "var(--amber)" }}>Exit Type</small>
                      <b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={exitType}>{exitType}</b>
                    </div>
                    <div style={{ background: "var(--red-bg)", borderColor: "#fecaca", minWidth: 0 }}>
                      <small style={{ color: "var(--red)" }}>Exit Reason</small>
                      <b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={exitReason}>{exitReason}</b>
                    </div>
                  </div>
                  <InfoRow icon="cal" label="Notice Start Date" value={noticeStart} />
                  <InfoRow icon="cal" label="Last Working Day" value={lastWorkingDay} />
                  <InfoRow icon="clock" label="Notice Period" value={noticeLabel} />
                </section>
              </div>

              {/* Process Status */}
              <section>
                <SectionTitle>Process Status</SectionTitle>
                <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 10 }}>
                  <div className="clr" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px" }}>
                    <b>Clearance Status</b>
                    <span className={STATUS_STYLES[clearance]}>{clearance}</span>
                  </div>
                  <div className="clr" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", marginTop: 0 }}>
                    <b>F&amp;F Settlement</b>
                    <span className={STATUS_STYLES[ff]}>{ff}</span>
                  </div>
                </div>
              </section>

              <OffboardingPanel key={`${exitRequestId}:${row.status}`} exitId={exitRequestId} />
            </div>
          )}
        </div>

        <div className="df">
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!exitRequestId) return;
              onEditDetails?.(exitRequestId);
            }}
            disabled={!row}
          >
            <HvIcon name="file" />
            View Exit Details
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              if (!exitRequestId) return;
              onOpenClearance?.(exitRequestId);
            }}
            disabled={!row}
          >
            <HvIcon name="check" />
            Clearance
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              if (!exitRequestId) return;
              onOpenFnf?.(exitRequestId);
            }}
            disabled={!row}
          >
            <HvIcon name="wallet" />
            F&amp;F Settlement
          </button>
        </div>
      </aside>
    </div>
  );

  return createPortal(modal, document.body);
}

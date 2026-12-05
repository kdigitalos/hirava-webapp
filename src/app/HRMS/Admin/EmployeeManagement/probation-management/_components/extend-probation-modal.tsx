"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import type { ProbationDetailResponse } from "../_lib/probation-detail-types";

export type ExtendProbationModalProps = {
  open: boolean;
  record: ProbationDetailResponse;
  onClose: () => void;
  onExtended?: (next: ProbationDetailResponse) => void;
};

const MAX_MONTHS = 6;

function EmployeeAvatar({ d }: { d: ProbationDetailResponse }) {
  const [failed, setFailed] = useState(false);
  if (d.avatarPhoto && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={d.avatarPhoto}
        alt=""
        className="avatar"
        style={{ objectFit: "cover" }}
        onError={() => setFailed(true)}
      />
    );
  }
  return <Avatar name={d.name} initials={d.initials} size="" />;
}

export function ExtendProbationModal({
  open,
  record,
  onClose,
  onExtended,
}: ExtendProbationModalProps) {
  const titleId = useId();
  const periodId = useId();
  const reasonId = useId();
  const notifyId = useId();
  const [mounted, setMounted] = useState(false);
  const [months, setMonths] = useState("");
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setMonths("");
    setReason("");
    setNotify(true);
    setError(null);
  }, [open]);

  const departmentLine = useMemo(() => {
    const parts = [record.role, record.department].filter(
      (v) => v && v !== "—",
    );
    return parts.join(" • ");
  }, [record.role, record.department]);

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const m = Number.parseInt(months, 10);
      if (!Number.isInteger(m) || m < 1) {
        setError("Enter a valid extension period in whole months.");
        return;
      }
      if (m > MAX_MONTHS) {
        setError(`Maximum extension period is ${MAX_MONTHS} months.`);
        return;
      }
      if (!reason.trim()) {
        setError("Please provide a reason for the extension.");
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch(`/api/probation-records/${encodeURIComponent(record.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "extend",
            monthsAdded: m,
            note: reason.trim(),
            notifyEmployee: notify,
          }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || `Request failed (${res.status})`);
        }
        const next = (await res.json()) as ProbationDetailResponse;
        toast.success("Probation extended");
        onExtended?.(next);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not extend probation");
      } finally {
        setSubmitting(false);
      }
    },
    [months, notify, onClose, onExtended, reason, record.id],
  );

  if (!mounted || !open) return null;

  return createPortal(
    <div className="hv" data-page="probation">
      <div className="scrim open" role="presentation" onClick={() => (submitting ? null : onClose())} />
      <form
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
        className="modal open"
        onSubmit={handleSubmit}
      >
        <div className="dh">
          <span className="sq" aria-hidden>
            <HvIcon name="clock" />
          </span>
          <div>
            <h3 id={titleId}>Extend Probation Period</h3>
            <p>Extend probation duration for employee</p>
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
          <div className="form">
            <div className="info f full" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <EmployeeAvatar d={record} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{record.name}</b>
                {departmentLine ? (
                  <small style={{ display: "block", opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{departmentLine}</small>
                ) : null}
              </div>
              <div style={{ flex: "none", textAlign: "right" }}>
                <small style={{ display: "block", opacity: 0.8 }}>Current Probation End</small>
                <b>{record.probationEnd}</b>
              </div>
            </div>

            {error && (
              <div className="info red f full" style={{ flexDirection: "row" }} role="alert">
                <HvIcon name="alert" />
                {error}
              </div>
            )}

            <p className="sect">Extension Details</p>

            <div className="f">
              <label htmlFor={periodId}>
                Extension Period (months) <i>*</i>
              </label>
              <input
                id={periodId}
                type="number"
                min={1}
                max={MAX_MONTHS}
                step={1}
                inputMode="numeric"
                value={months}
                onChange={(e) => setMonths(e.target.value)}
                placeholder="e.g., 3"
                disabled={submitting}
                className="input"
              />
              <span className="hint">Maximum extension period is {MAX_MONTHS} months</span>
            </div>

            <div className="f">
              <label>Current Extensions</label>
              <input className="input" value={record.extensions} disabled readOnly />
              <span className="hint">Total probation extensions for this employee</span>
            </div>

            <div className="f full">
              <label htmlFor={reasonId}>
                Reason for Extension <i>*</i>
              </label>
              <textarea
                id={reasonId}
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Provide detailed reason for extending probation period..."
                disabled={submitting}
              />
              <span className="hint">This will be shared with the employee and recorded in their file</span>
            </div>

            <div className="f full" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <input
                id={notifyId}
                type="checkbox"
                checked={notify}
                onChange={(e) => setNotify(e.target.checked)}
                disabled={submitting}
                className="chk"
              />
              <label htmlFor={notifyId} style={{ cursor: "pointer", fontWeight: 500, fontSize: 12.5 }}>
                Record notification request{" "}
                <span className="hint">— Records the request only. Email delivery is not connected yet.</span>
              </label>
            </div>
          </div>
        </div>

        <div className="df">
          <button className="btn" type="button" onClick={() => onClose()} disabled={submitting}>
            Cancel
          </button>
          <button className="btn primary" type="submit" disabled={submitting}>
            {submitting ? "Saving…" : "Extend Probation"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

"use client";

import type { FormEvent } from "react";
import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import type { ProbationDetailResponse } from "../_lib/probation-detail-types";

export type TerminateProbationModalProps = {
  open: boolean;
  record: ProbationDetailResponse;
  onClose: () => void;
  onTerminated?: (next: ProbationDetailResponse) => void;
};

const MAX_REASON = 2000;

function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function TerminateProbationModal({ open, record, onClose, onTerminated }: TerminateProbationModalProps) {
  const titleId = useId();
  const reasonId = useId();
  const dateId = useId();
  // Rendered only while open, so every opening starts with a fresh form.
  const [reason, setReason] = useState("");
  const [lastDay, setLastDay] = useState(() => {
    const inTwoWeeks = new Date();
    inTwoWeeks.setDate(inTwoWeeks.getDate() + 14);
    return isoDate(inTwoWeeks);
  });
  const [noticeWaived, setNoticeWaived] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = isoDate(new Date());

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setError("Enter the reason for termination.");
      return;
    }
    if (!lastDay) {
      setError("Choose the last working day.");
      return;
    }
    if (lastDay < today || (lastDay === today && !noticeWaived)) {
      setError("The last working day must be after today, or today when notice is waived.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/probation-records/${encodeURIComponent(record.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ action: "terminate", note: trimmed, lastWorkingDate: lastDay, noticeWaived }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { detail?: string; error?: string };
        throw new Error(j.detail || j.error || `Request failed (${res.status})`);
      }
      const next = (await res.json()) as ProbationDetailResponse;
      toast.success("Termination started. Another HR person or an administrator must approve it in Exit Management.");
      onTerminated?.(next);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start the termination");
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return createPortal(
    <div className="hv" data-page="probation">
      <div className="scrim open" role="presentation" onClick={() => (submitting ? null : onClose())} />
      <form role="dialog" aria-modal aria-labelledby={titleId} className="modal open" onSubmit={handleSubmit}>
        <div className="dh">
          <span className="sq" style={{ background: "var(--red-bg)", color: "var(--red)" }} aria-hidden>
            <HvIcon name="door" />
          </span>
          <div>
            <h3 id={titleId}>Terminate during probation</h3>
            <p>
              {record.name} · probation {record.probationStart} – {record.probationEnd}
            </p>
          </div>
        </div>

        <div className="db">
          <div className="form">
            <div className="info red f full" style={{ flexDirection: "row" }}>
              <HvIcon name="alert" />
              <span>
                This starts an exit of type <strong>Probation Termination</strong>. Another HR person or an
                administrator must approve it, then it goes through clearance and Full &amp; Final settlement like
                any other exit. The employee and their manager are notified.
              </span>
            </div>

            {error && (
              <div className="info amber f full" style={{ flexDirection: "row" }} role="alert">
                <HvIcon name="alert" />
                {error}
              </div>
            )}

            <div className="f full">
              <label htmlFor={reasonId}>
                Reason <i>*</i>
              </label>
              <textarea
                id={reasonId}
                rows={4}
                maxLength={MAX_REASON}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Which expectations were not met, and what was done to support the employee"
                disabled={submitting}
              />
            </div>

            <div className="f">
              <label htmlFor={dateId}>
                Last working day <i>*</i>
              </label>
              <input
                id={dateId}
                type="date"
                min={today}
                value={lastDay}
                onChange={(e) => setLastDay(e.target.value)}
                disabled={submitting}
                className="input"
              />
              <span className="hint">Use the notice period in the offer letter or company policy.</span>
            </div>

            <label className="f" style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "center", fontWeight: 500, fontSize: 12.5 }}>
              <input
                type="checkbox"
                checked={noticeWaived}
                onChange={(e) => setNoticeWaived(e.target.checked)}
                disabled={submitting}
                className="chk"
                style={{ accentColor: "var(--red)" }}
              />
              Notice waived (pay in lieu of notice)
            </label>
          </div>
        </div>

        <div className="df">
          <button className="btn" type="button" onClick={() => onClose()} disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="btn primary"
            style={{ background: "#dc2626", borderColor: "#dc2626" }}
          >
            {submitting ? "Starting…" : "Start termination"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

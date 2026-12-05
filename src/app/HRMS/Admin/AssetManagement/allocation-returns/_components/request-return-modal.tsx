"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";

import { HvIcon } from "@/features/hv/HvIcon";

import type { AssetReturnRequestRowDto } from "@/contracts/api/asset-return-requests";

function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function parseJsonError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const j = JSON.parse(text) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* ignore */
  }
  return text.slice(0, 200) || `Request failed (${res.status})`;
}

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful POST; may be async (e.g. refetch lists). */
  onSubmitted: () => void | Promise<void>;
  assignmentId: string;
  assetTag: string;
  assetName: string;
  employeeName: string;
};

export function RequestReturnModal({
  open,
  onClose,
  onSubmitted,
  assignmentId,
  assetTag,
  assetName,
  employeeName,
}: Props) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [expectedReturnDate, setExpectedReturnDate] = useState(todayIsoDate);
  const [reason, setReason] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const reset = useCallback(() => {
    setExpectedReturnDate(todayIsoDate());
    setReason("");
    setSubmitting(false);
  }, []);

  useEffect(() => {
    if (open) reset();
  }, [open, reset]);

  if (!open || !mounted) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expectedReturnDate || !reason.trim()) {
      toast.error("Expected return date and reason are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/asset-return-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          assetAssignmentId: assignmentId,
          expectedReturnDate,
          reason: reason.trim(),
        }),
      });
      if (!res.ok) {
        throw new Error(await parseJsonError(res));
      }
      await res.json() as AssetReturnRequestRowDto;
      toast.success("Return request submitted");
      await Promise.resolve(onSubmitted());
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  };

  const overlay = (
    <div className="hv" data-page="assets">
      <div className="scrim open" role="presentation" style={{ zIndex: 300 }} onClick={onClose} />
      <form
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ zIndex: 301, width: "min(520px, calc(100vw - 24px))" }}
        onSubmit={submit}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="refresh" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>Request asset return</h3>
            <p style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {assetTag} — {assetName}
              {employeeName ? ` · ${employeeName}` : null}
            </p>
          </div>
          <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>
        <div className="db">
          <div className="form">
            <div className="f">
              <label htmlFor={`${titleId}-date`}>Expected return date <i>*</i></label>
              <input
                id={`${titleId}-date`}
                type="date"
                className="input"
                required
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
              />
            </div>
            <div className="f full">
              <label htmlFor={`${titleId}-reason`}>Reason <i>*</i></label>
              <textarea
                id={`${titleId}-reason`}
                required
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Resignation, transfer, upgrade cycle…"
              />
            </div>
          </div>
        </div>
        <div className="df">
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button
            type="submit"
            className="btn primary"
            disabled={submitting}
            style={submitting ? { pointerEvents: "none", opacity: 0.6 } : undefined}
          >
            {submitting ? "Submitting…" : "Submit request"}
          </button>
        </div>
      </form>
    </div>
  );

  return createPortal(overlay, document.body);
}

"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";

import type { FnfSettlementListRow } from "../_lib/fnf-settlement-client-types";

export function ViewSettlementModal({
  row,
  onClose,
}: {
  row: FnfSettlementListRow | null;
  onClose: () => void;
}) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!row) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [row]);

  useEffect(() => {
    if (!row) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [row, onClose]);

  if (!mounted || !row) return null;

  const payoutDisplay =
    row.companyPayoutPaise != null
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: row.companyPayoutPaise % 100 === 0 ? 0 : 2,
        }).format(row.companyPayoutPaise / 100)
      : "—";
  const recoveryDisplay =
    row.employeeRecoveryPaise != null && row.employeeRecoveryPaise > 0
      ? new Intl.NumberFormat("en-IN", {
          style: "currency",
          currency: "INR",
          maximumFractionDigits: row.employeeRecoveryPaise % 100 === 0 ? 0 : 2,
        }).format(row.employeeRecoveryPaise / 100)
      : row.employeeRecoveryPaise === 0
        ? "₹0"
        : "—";

  const cell = { minWidth: 0 } as const;
  const modal = (
    <div className="hv" data-page="exit">
      <div className="scrim open" role="presentation" aria-label="Close dialog" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal open">
        <div className="dh">
          <span className="sq"><HvIcon name="wallet" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>Settlement details</h3>
            <p>
              {row.name} · {row.empId}
            </p>
          </div>
          <button type="button" onClick={onClose} className="ibtn x" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>
        <div className="db">
          <div className="mini" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))" }}>
            <div style={cell}>
              <small>Exit date</small>
              <b style={{ fontSize: 14 }}>{row.exitDateDisplay}</b>
            </div>
            <div style={cell}>
              <small>Department</small>
              <b style={{ fontSize: 14, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.department}</b>
            </div>
            <div style={cell}>
              <small>Status</small>
              <b style={{ fontSize: 14 }}>{row.statusLabel}</b>
            </div>
            <div style={{ ...cell, background: "var(--purple-soft)", borderColor: "var(--purple-line)" }}>
              <small style={{ color: "var(--purple)" }}>Net amount</small>
              <b style={{ fontSize: 14 }}>{row.netAmountDisplay}</b>
            </div>
            <div style={{ ...cell, background: "var(--green-bg)", borderColor: "#a7f3d0" }}>
              <small style={{ color: "var(--green)" }}>Company payout</small>
              <b style={{ fontSize: 14 }}>{payoutDisplay}</b>
            </div>
            <div style={{ ...cell, background: "var(--amber-bg)", borderColor: "#fde68a" }}>
              <small style={{ color: "var(--amber)" }}>Employee recovery</small>
              <b style={{ fontSize: 14 }}>{recoveryDisplay}</b>
            </div>
            {row.notes ? (
              <div style={{ gridColumn: "1 / -1", background: "#fff" }}>
                <small>Notes</small>
                <p style={{ marginTop: 4, whiteSpace: "pre-wrap", fontSize: 13 }}>{row.notes}</p>
              </div>
            ) : null}
          </div>
        </div>
        <div className="df">
          <button type="button" className="btn primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

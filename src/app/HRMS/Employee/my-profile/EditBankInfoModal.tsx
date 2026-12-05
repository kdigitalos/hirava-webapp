"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

export type EditableBankInfo = {
  bankName: string;
  bankAccountNumber: string;
  bankRoutingNumber: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  initial: EditableBankInfo;
};

/** "****5678" → "" so the user types a fresh value; preserves any plain (unmasked) existing value. */
function stripMask(v: string): string {
  return /^\*+\d*$/.test(v.trim()) ? "" : v;
}

export function EditBankInfoModal({ open, onClose, initial }: Props) {
  const router = useRouter();
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [bankName, setBankName] = useState(initial.bankName);
  const [accountNumber, setAccountNumber] = useState("");
  const [routingNumber, setRoutingNumber] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setBankName(initial.bankName);
      setAccountNumber(stripMask(initial.bankAccountNumber));
      setRoutingNumber(stripMask(initial.bankRoutingNumber));
      setError(null);
      setSubmitting(false);
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [open, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSave() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/my-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankName: bankName.trim() || null,
          bankAccountNumber: accountNumber.trim() || null,
          bankRoutingNumber: routingNumber.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { error?: string; detail?: string }
        | null;
      if (!res.ok) {
        const head = data?.error ?? `Update failed (HTTP ${res.status}).`;
        const tail = data?.detail ? ` — ${data.detail}` : "";
        setError(`${head}${tail}`);
        return;
      }
      router.refresh();
      onClose();
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : "Network error";
      setError(`Could not reach the server: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <HvDialog
      page="self-service"
      icon="wallet"
      title="Edit Bank Information"
      titleId="edit-bank-info-title"
      sub="Payroll will use these details for your salary deposits."
      onClose={onClose}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={handleSave} disabled={submitting}>
          {submitting ? "Saving…" : "Save Changes"}
        </button>
      </>}
    >
      <div className="form">
        <div className="f full">
          <label htmlFor="bank-info-name">Bank Name</label>
          <input id="bank-info-name"
            ref={firstInputRef}
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="input"
            placeholder="e.g. Chase Bank"
          />
        </div>
        <div className="f">
          <label htmlFor="bank-info-account">Account Number</label>
          <input id="bank-info-account"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            className="input"
            placeholder="Enter full account number"
            inputMode="numeric"
            autoComplete="off"
          />
        </div>
        <div className="f">
          <label htmlFor="bank-info-routing">Routing Number</label>
          <input id="bank-info-routing"
            value={routingNumber}
            onChange={(e) => setRoutingNumber(e.target.value)}
            className="input"
            placeholder="Enter routing number"
            inputMode="numeric"
            autoComplete="off"
          />
        </div>
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

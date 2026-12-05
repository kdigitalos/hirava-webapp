"use client";

// Create-ticket pop-up: prototype `.modal` (new screens/ask-me.html #newTicket) via HvDialog.
import { useEffect, useRef, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";

import { CreateTicketForm } from "./create-ticket-form";

type Props = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful create (e.g. refresh a client-side list). */
  onCreated?: () => void;
  /** When set, create flow is for the signed-in user’s employee (employee portal). */
  selfEmployeeId?: string;
  subline?: string;
};

export function CreateTicketModal({ open, onClose, onCreated, selfEmployeeId, subline }: Props) {
  const [mounted, setMounted] = useState(false);
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (open && !wasOpen.current) {
      setFormKey((k) => k + 1);
    }
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      const prev = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = prev;
      };
    }
  }, [open]);

  if (!mounted || !open) return null;

  return (
    <HvDialog
      page="ask-me"
      icon="inbox"
      titleId="create-ticket-title"
      title="Create ticket"
      sub={subline ?? "Log a new help-desk request for an employee"}
      onClose={onClose}
    >
      <CreateTicketForm
        key={formKey}
        variant="modal"
        onSuccess={() => {
          onClose();
          onCreated?.();
        }}
        onCancel={onClose}
        selfEmployeeId={selfEmployeeId}
      />
    </HvDialog>
  );
}

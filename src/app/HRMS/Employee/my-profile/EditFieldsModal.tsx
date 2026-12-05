"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";
import { PROFILE_CHANGE_SUBMITTED_EVENT } from "./ProfileChangeRequestBanner";

export type FieldType = "text" | "email" | "tel" | "date" | "textarea" | "select";

export type FieldSpec = {
  /** JSON key sent to PATCH /api/my-profile */
  key: string;
  label: string;
  type?: FieldType;
  placeholder?: string;
  /** Render full-width on the 2-column grid */
  fullWidth?: boolean;
  /** Only for type === "select" */
  options?: Array<{ value: string; label: string }>;
  /** Strip typical masked display values ("****4525") before pre-filling */
  stripMask?: boolean;
  inputMode?: "numeric" | "text" | "tel" | "email";
};

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  fields: FieldSpec[];
  initial: Record<string, string>;
};

function stripIfMasked(v: string): string {
  return /^\*+[\d\w-]*$/.test(v.trim()) || /^[\d\w-]*\*{2,}[\d\w-]*$/.test(v.trim()) ? "" : v;
}

export function EditFieldsModal({ open, onClose, title, description, fields, initial }: Props) {
  const router = useRouter();
  const firstInputRef = useRef<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(null);

  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const seeded: Record<string, string> = {};
      for (const f of fields) {
        const raw = initial[f.key] ?? "";
        seeded[f.key] = f.stripMask ? stripIfMasked(raw) : raw;
      }
      setValues(seeded);
      setError(null);
      setSubmitting(false);
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [open, fields, initial]);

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
      const payload: Record<string, string | null> = {};
      for (const f of fields) {
        const v = (values[f.key] ?? "").trim();
        payload[f.key] = v.length > 0 ? v : null;
      }
      const res = await fetch("/api/my-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => null)) as
        | { error?: string; detail?: string; pending?: boolean; message?: string }
        | null;
      if (!res.ok) {
        const head = data?.error ?? `Update failed (HTTP ${res.status}).`;
        const tail = data?.detail ? ` — ${data.detail}` : "";
        setError(`${head}${tail}`);
        return;
      }
      toast.success(
        data?.message ?? "Your changes have been submitted for admin approval.",
      );
      window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_SUBMITTED_EVENT));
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
      icon="edit"
      title={title}
      titleId="edit-fields-modal-title"
      sub={<>{description}<b className={css.approval}>Changes are submitted for admin approval before they take effect.</b></>}
      onClose={onClose}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={handleSave} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit for Approval"}
        </button>
      </>}
    >
      <div className="form">
        {fields.map((f, idx) => (
          <FieldControl
            key={f.key}
            field={f}
            value={values[f.key] ?? ""}
            onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
            inputRef={idx === 0 ? firstInputRef : undefined}
          />
        ))}
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

function FieldControl({
  field,
  value,
  onChange,
  inputRef,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
  inputRef?: React.Ref<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>;
}) {
  const type = field.type ?? "text";
  const id = `profile-field-${field.key}`;

  return (
    <div className={field.fullWidth ? "f full" : "f"}>
      <label htmlFor={id}>{field.label}</label>
      {type === "textarea" ? (
        <textarea
          id={id}
          ref={inputRef as React.Ref<HTMLTextAreaElement>}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          rows={3}
        />
      ) : type === "select" ? (
        <select
          id={id}
          ref={inputRef as React.Ref<HTMLSelectElement>}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="input"
        >
          <option value="">Select…</option>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={id}
          ref={inputRef as React.Ref<HTMLInputElement>}
          type={type}
          inputMode={field.inputMode}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          className="input"
          autoComplete="off"
        />
      )}
    </div>
  );
}

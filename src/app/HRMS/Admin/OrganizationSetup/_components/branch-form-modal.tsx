"use client";

import { useEffect, useState } from "react";
import { HvDialog } from "@/features/hr-operations/hv-kit";
import { toast } from "@/lib/toast";

export type BranchFormPayload = {
  id: string;
  name: string;
  code: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  description: string;
  email: string;
  phone: string;
  isActive: boolean;
  branchHeadEmployeeId?: string | null;
};

type FormState = {
  name: string;
  code: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
  description: string;
  email: string;
  phone: string;
  active: boolean;
};

const EMPTY: FormState = {
  name: "",
  code: "",
  street: "",
  city: "",
  state: "",
  zip: "",
  country: "",
  description: "",
  email: "",
  phone: "",
  active: true,
};

function payloadToForm(p: BranchFormPayload): FormState {
  return {
    name: p.name,
    code: p.code,
    street: p.street,
    city: p.city,
    state: p.state,
    zip: p.zip,
    country: p.country,
    description: p.description,
    email: p.email,
    phone: p.phone,
    active: p.isActive,
  };
}

type BranchFormModalProps = {
  mode: "create" | "edit";
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  /** Required when mode is `edit` */
  initial?: BranchFormPayload | null;
};

export function BranchFormModal({ mode, open, onClose, onSaved, initial }: BranchFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initial) {
      setForm(payloadToForm(initial));
    } else if (mode === "create") {
      setForm(EMPTY);
    }
  }, [open, mode, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  function scrollToField(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const code = form.code.trim();
    const street = form.street.trim();
    const city = form.city.trim();
    const state = form.state.trim();
    const zip = form.zip.trim();
    const country = form.country.trim();
    const description = form.description.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();

    if (!name) {
      toast.error("Branch Name is required (scroll to the top of this form).");
      scrollToField("branch-name");
      return;
    }
    if (!code) {
      toast.error("Branch Code is required (scroll to the top of this form).");
      scrollToField("branch-code");
      return;
    }
    const missing: string[] = [];
    if (!street) missing.push("Street Address");
    if (!city) missing.push("City");
    if (!state) missing.push("State");
    if (!zip) missing.push("ZIP Code");
    if (!country) missing.push("Country");
    if (!description) missing.push("Description");
    if (!email) missing.push("Email");
    if (!phone) missing.push("Phone");
    if (missing.length) {
      toast.error(`Please fill: ${missing.join(", ")}`);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      scrollToField("branch-email");
      return;
    }

    const headId =
      mode === "edit" && initial?.branchHeadEmployeeId?.trim() ? initial.branchHeadEmployeeId.trim() : null;
    const jsonBody = {
      name,
      code,
      street,
      city,
      state,
      zip,
      country,
      description,
      email,
      phone,
      active: form.active,
      isActive: form.active,
      branchHeadEmployeeId: headId,
    };

    setSubmitting(true);
    try {
      const url = mode === "edit" && initial ? `/api/branches/${initial.id}` : "/api/branches";
      const method = mode === "edit" ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jsonBody),
      });
      const text = await res.text();
      let data: { error?: string } = {};
      try {
        data = text ? (JSON.parse(text) as { error?: string }) : {};
      } catch {
        throw new Error(text?.slice(0, 200) || `Failed (${res.status})`);
      }
      if (!res.ok) {
        throw new Error(typeof data?.error === "string" ? data.error : `Failed (${res.status})`);
      }
      toast.success(mode === "edit" ? "Branch updated successfully" : "Branch created successfully");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  }

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  if (!open) return null;

  const titleId = mode === "edit" ? "edit-branch-title" : "add-branch-title";

  return (
    <HvDialog
      page="organization"
      icon="pin"
      titleId={titleId}
      title={mode === "edit" ? "Edit Branch" : "Add New Branch"}
      sub={mode === "edit" ? "Update branch details below." : "Enter details to create a new branch"}
      onClose={onClose}
      onSubmit={(e) => void onSubmit(e)}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Saving…" : mode === "edit" ? "Save changes" : "Create Branch"}
          </button>
        </>
      }
    >
      <div className="form">
        <Field htmlFor="branch-name" label="Branch Name" required>
          <input id="branch-name" type="text" className="input" value={form.name} onChange={(e) => update("name", e.target.value)} autoComplete="organization" placeholder="e.g. Bangalore Office" />
        </Field>
        <Field htmlFor="branch-code" label="Branch Code" required>
          <input id="branch-code" type="text" className="input" value={form.code} onChange={(e) => update("code", e.target.value)} autoComplete="off" placeholder="e.g. BG-002" />
        </Field>
        <Field htmlFor="branch-street" label="Street Address" required full>
          <input id="branch-street" type="text" className="input" value={form.street} onChange={(e) => update("street", e.target.value)} />
        </Field>
        <Field htmlFor="branch-city" label="City" required>
          <input id="branch-city" type="text" className="input" value={form.city} onChange={(e) => update("city", e.target.value)} />
        </Field>
        <Field htmlFor="branch-state" label="State" required>
          <input id="branch-state" type="text" className="input" value={form.state} onChange={(e) => update("state", e.target.value)} />
        </Field>
        <Field htmlFor="branch-zip" label="ZIP Code" required>
          <input id="branch-zip" type="text" className="input" value={form.zip} onChange={(e) => update("zip", e.target.value)} />
        </Field>
        <Field htmlFor="branch-country" label="Country" required>
          <input id="branch-country" type="text" className="input" value={form.country} onChange={(e) => update("country", e.target.value)} />
        </Field>
        <Field htmlFor="branch-description" label="Description" required full>
          <textarea id="branch-description" value={form.description} onChange={(e) => update("description", e.target.value)} rows={4} />
        </Field>
        <Field htmlFor="branch-email" label="Email" required>
          <input id="branch-email" type="email" className="input" value={form.email} onChange={(e) => update("email", e.target.value)} />
        </Field>
        <Field htmlFor="branch-phone" label="Phone" required>
          <input id="branch-phone" type="tel" className="input" value={form.phone} onChange={(e) => update("phone", e.target.value)} />
        </Field>
        <div className="sw full">
          <div><b>Active Branch</b></div>
          <button
            type="button"
            onClick={() => update("active", !form.active)}
            role="switch"
            aria-checked={form.active}
            aria-label="Active Branch"
            className={`toggle${form.active ? " on" : ""}`}
          />
        </div>
      </div>
    </HvDialog>
  );
}

function Field({
  label,
  required,
  full,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={`f${full ? " full" : ""}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required ? <i> *</i> : null}
      </label>
      {children}
    </div>
  );
}

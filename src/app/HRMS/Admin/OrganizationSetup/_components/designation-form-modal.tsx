"use client";

import { useEffect, useState } from "react";
import { HvDialog } from "@/features/hr-operations/hv-kit";
import { toast } from "@/lib/toast";

export type DesignationFormInitial = {
  id: string;
  title: string;
  hierarchyLevel: string;
  description: string;
};

type FormState = {
  title: string;
  hierarchyLevel: string;
  description: string;
};

const EMPTY: FormState = {
  title: "",
  hierarchyLevel: "",
  description: "",
};

function initialToForm(i: DesignationFormInitial): FormState {
  return {
    title: i.title,
    hierarchyLevel: i.hierarchyLevel,
    description: i.description,
  };
}

type DesignationFormModalProps = {
  mode: "create" | "edit";
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  departmentId: string;
  initial: DesignationFormInitial | null;
};

const TITLE_MAX = 255;
const LEVEL_MAX = 128;
const DESC_MAX = 8000;

function clip(s: string, max: number): string {
  return s.trim().slice(0, max);
}

export function DesignationFormModal({
  mode,
  open,
  onClose,
  onSaved,
  departmentId,
  initial,
}: DesignationFormModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initial) {
      setForm(initialToForm(initial));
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

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!departmentId.trim()) {
      toast.error("No department selected.");
      return;
    }
    const title = clip(form.title, TITLE_MAX);
    if (!title) {
      toast.error("Designation title is required.");
      return;
    }
    const hierarchyLevel = clip(form.hierarchyLevel, LEVEL_MAX);
    if (!hierarchyLevel) {
      toast.error("Hierarchy level is required.");
      return;
    }
    const description = clip(form.description, DESC_MAX);
    if (!description) {
      toast.error("Description is required.");
      return;
    }

    setSubmitting(true);
    try {
      const isEdit = mode === "edit" && initial;
      const url = isEdit ? `/api/designations/${initial.id}` : `/api/departments/${departmentId}/designations`;
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, hierarchyLevel, description }),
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
      toast.success(isEdit ? "Designation updated successfully" : "Designation created successfully");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  const titleId = mode === "edit" ? "edit-desig-title" : "add-desig-title";

  return (
    <HvDialog
      page="organization"
      icon="brief"
      titleId={titleId}
      title={mode === "edit" ? "Edit Designation" : "Add New Designation"}
      sub={mode === "edit" ? "Update the fields below." : "Enter details to create a new designation."}
      onClose={onClose}
      onSubmit={(e) => void onSubmit(e)}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Saving…" : mode === "edit" ? "Save changes" : "Create Designation"}
          </button>
        </>
      }
    >
      <div className="form">
        <Field htmlFor="desig-title" label="Designation title" required>
          <input id="desig-title" type="text" className="input" value={form.title} onChange={(e) => update("title", e.target.value)} />
        </Field>
        <Field htmlFor="desig-level" label="Hierarchy level" required>
          <input
            id="desig-level"
            type="text"
            className="input"
            value={form.hierarchyLevel}
            onChange={(e) => update("hierarchyLevel", e.target.value)}
            placeholder="e.g. Level 4, Manager"
          />
        </Field>
        <Field htmlFor="desig-description" label="Description" required full>
          <textarea id="desig-description" value={form.description} onChange={(e) => update("description", e.target.value)} rows={4} />
        </Field>
      </div>
    </HvDialog>
  );
}

function Field({
  htmlFor,
  label,
  required,
  full,
  children,
}: {
  htmlFor: string;
  label: string;
  required?: boolean;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? "f full" : "f"}>
      <label htmlFor={htmlFor}>
        {label}
        {required ? <i> *</i> : null}
      </label>
      {children}
    </div>
  );
}

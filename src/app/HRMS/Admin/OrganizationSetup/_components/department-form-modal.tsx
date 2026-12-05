"use client";

import { useEffect, useState } from "react";
import { HvDialog } from "@/features/hr-operations/hv-kit";
import { toast } from "@/lib/toast";

export type DepartmentFormInitial = {
  id: string;
  name: string;
  code: string;
  description: string;
  departmentHeadEmployeeId: string;
};

export type EmployeeOption = {
  id: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
};

type FormState = {
  name: string;
  code: string;
  departmentHeadEmployeeId: string;
  description: string;
};

const EMPTY: FormState = {
  name: "",
  code: "",
  departmentHeadEmployeeId: "",
  description: "",
};

function initialToForm(i: DepartmentFormInitial): FormState {
  return {
    name: i.name,
    code: i.code,
    departmentHeadEmployeeId: i.departmentHeadEmployeeId,
    description: i.description,
  };
}

type DepartmentFormModalProps = {
  mode: "create" | "edit";
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  initial: DepartmentFormInitial | null;
  employees: EmployeeOption[];
};

const NAME_MAX = 255;
const CODE_MAX = 64;
const DESC_MAX = 8000;

function clip(s: string, max: number): string {
  return s.trim().slice(0, max);
}

function labelForEmployee(e: EmployeeOption): string {
  return `${e.firstName} ${e.lastName} (${e.employeeCode})`.trim();
}

export function DepartmentFormModal({
  mode,
  open,
  onClose,
  onSaved,
  initial,
  employees,
}: DepartmentFormModalProps) {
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
    const name = clip(form.name, NAME_MAX);
    if (!name) {
      toast.error("Department name is required.");
      return;
    }
    // The head is optional so departments can be set up before any employee exists.
    const headId = form.departmentHeadEmployeeId.trim();
    const description = clip(form.description, DESC_MAX);
    if (!description) {
      toast.error("Description is required.");
      return;
    }
    const code = clip(form.code, CODE_MAX);

    setSubmitting(true);
    try {
      const isEdit = mode === "edit" && initial;
      const url = isEdit ? `/api/departments/${initial.id}` : "/api/departments";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          code: code.length ? code : null,
          description,
          departmentHeadEmployeeId: headId || null,
        }),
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
      toast.success(isEdit ? "Department updated successfully" : "Department created successfully");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  const titleId = mode === "edit" ? "edit-dept-title" : "add-dept-title";
  const hasEmployees = employees.length > 0;

  return (
    <HvDialog
      page="organization"
      icon="layers"
      titleId={titleId}
      title={mode === "edit" ? "Edit Department" : "Add New Department"}
      sub={mode === "edit" ? "Update details below." : "Enter details to create a new department."}
      onClose={onClose}
      onSubmit={(e) => void onSubmit(e)}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Saving…" : mode === "edit" ? "Save changes" : "Create Department"}
          </button>
        </>
      }
    >
      <div className="form">
        <Field htmlFor="dept-name" label="Department name" required>
          <input
            id="dept-name"
            type="text"
            className="input"
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            autoComplete="organization"
          />
        </Field>

        <Field htmlFor="dept-code" label="Abbreviation" required={false}>
          <input
            id="dept-code"
            type="text"
            className="input"
            value={form.code}
            onChange={(e) => update("code", e.target.value)}
            autoComplete="off"
            placeholder="e.g. HR, ENG"
          />
        </Field>

        <Field htmlFor="dept-head" label="Department head" required={false} full>
          <select
            id="dept-head"
            className="input"
            value={form.departmentHeadEmployeeId}
            onChange={(e) => update("departmentHeadEmployeeId", e.target.value)}
            disabled={!hasEmployees}
          >
            <option value="">{hasEmployees ? "No head yet" : "No employees yet"}</option>
            {employees.map((em) => (
              <option key={em.id} value={em.id}>
                {labelForEmployee(em)}
              </option>
            ))}
          </select>
          {!hasEmployees ? <span className="hint">You can assign a head after adding employees.</span> : null}
        </Field>

        <Field htmlFor="dept-description" label="Description" required full>
          <textarea
            id="dept-description"
            value={form.description}
            onChange={(e) => update("description", e.target.value)}
            rows={4}
          />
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

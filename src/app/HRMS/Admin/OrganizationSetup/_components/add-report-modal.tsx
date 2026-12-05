"use client";

// "Add Direct Report" pop-up: prototype modal (HvDialog) with a two-column `form`.

import { useEffect, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";
import { HvDialog } from "@/features/hr-operations/hv-kit";

import type { DepartmentOption, OrgNode } from "./reporting-hierarchy-types";

type AddReportModalProps = {
  parent: OrgNode | null;
  departmentOptions: DepartmentOption[];
  onClose: () => void;
  onCreated: (parentId: string) => void;
};

type FormState = {
  firstName: string;
  lastName: string;
  email: string;
  title: string;
  departmentId: string;
};

const EMPTY: FormState = {
  firstName: "",
  lastName: "",
  email: "",
  title: "",
  departmentId: "",
};

export function AddReportModal({
  parent,
  departmentOptions,
  onClose,
  onCreated,
}: AddReportModalProps) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const open = parent !== null;

  useEffect(() => {
    if (open) setForm(EMPTY);
  }, [open]);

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
    if (!parent) return;
    const firstName = form.firstName.trim();
    if (!firstName) {
      toast.error("First name is required.");
      return;
    }
    const email = form.email.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      toast.error("Enter a valid email address.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reporting-hierarchy/employees", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          managerId: parent.id,
          firstName,
          lastName: form.lastName.trim(),
          email: email || null,
          title: form.title.trim() || null,
          departmentId: form.departmentId || null,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Failed (${res.status})`);
      }
      toast.success("Direct report created successfully");
      onCreated(parent.id);
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add direct report");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open || !parent) return null;

  return (
    <HvDialog
      page="organization"
      icon="userplus"
      title="Add Direct Report"
      titleId="add-report-title"
      sub={<>New employee will report to <b style={{ color: "var(--purple)" }}>{parent.name}</b>.</>}
      onClose={onClose}
      onSubmit={(e) => void onSubmit(e)}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={submitting}>
            <HvIcon name="plus" />
            {submitting ? "Adding…" : "Add Report"}
          </button>
        </>
      }
    >
      <div className="form">
        <div className="f">
          <label htmlFor="ar-first">First name <i>*</i></label>
          <input
            id="ar-first"
            className="input"
            type="text"
            value={form.firstName}
            onChange={(e) => update("firstName", e.target.value)}
            autoFocus
          />
        </div>
        <div className="f">
          <label htmlFor="ar-last">Last name</label>
          <input
            id="ar-last"
            className="input"
            type="text"
            value={form.lastName}
            onChange={(e) => update("lastName", e.target.value)}
          />
        </div>
        <div className="f">
          <label htmlFor="ar-email">Email</label>
          <input
            id="ar-email"
            className="input"
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="name@company.com"
          />
        </div>
        <div className="f">
          <label htmlFor="ar-title">Designation / Title</label>
          <input
            id="ar-title"
            className="input"
            type="text"
            value={form.title}
            onChange={(e) => update("title", e.target.value)}
            placeholder="e.g. Software Engineer"
          />
        </div>
        <div className="f full">
          <label htmlFor="ar-dept">Department</label>
          <select
            id="ar-dept"
            className="input"
            value={form.departmentId}
            onChange={(e) => update("departmentId", e.target.value)}
          >
            <option value="">No department</option>
            {departmentOptions.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </HvDialog>
  );
}

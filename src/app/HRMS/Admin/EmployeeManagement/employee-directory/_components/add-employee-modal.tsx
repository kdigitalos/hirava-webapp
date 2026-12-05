"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import { DialogHead, Field, HvDialog, fileInputClass } from "./hv-ui";

export type AddEmployeeModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void | Promise<void>;
};

type Option = { id: string; name: string };

function emptyForm() {
  return {
    firstName: "",
    lastName: "",
    contact: "",
    email: "",
    userName: "",
    employeeCode: "",
    address: "",
    departmentId: "",
    designation: "",
    hireDate: "",
    location: "",
    manager: "",
    accountHolderName: "",
    accountNumber: "",
    bankName: "",
    branchName: "",
  };
}

export function AddEmployeeModal({ open, onClose, onSubmitted }: AddEmployeeModalProps) {
  const titleId = useId();
  const photoRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [photo, setPhoto] = useState<File | null>(null);
  const [departments, setDepartments] = useState<Option[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setError(null);
    try {
      const dRes = await fetch("/api/departments");
      if (!dRes.ok) throw new Error("Could not load departments");
      const dJson = (await dRes.json()) as Option[];
      setDepartments(Array.isArray(dJson) ? dJson : []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load form options");
      setDepartments([]);
    } finally {
      setLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setForm(emptyForm());
    setPhoto(null);
    if (photoRef.current) photoRef.current.value = "";
    setError(null);
    void loadMeta();
  }, [open, loadMeta]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function validatePhoto(file: File | null): string | null {
    if (!file || file.size === 0) return null; // Photo is optional; it can be added from the profile later.
    const max = 5 * 1024 * 1024;
    if (file.size > max) return "Photo must be 5MB or smaller.";
    const lower = file.name.toLowerCase();
    const ext = lower.slice(lower.lastIndexOf("."));
    if (![".jpg", ".jpeg", ".png", ".webp"].includes(ext)) {
      return "Photo must be JPG, PNG, or WebP.";
    }
    return null;
  }

  function handlePhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    const err = validatePhoto(f);
    if (err) {
      setError(err);
      setPhoto(null);
      e.target.value = "";
      return;
    }
    setError(null);
    setPhoto(f);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const photoErr = validatePhoto(photo);
    if (photoErr) {
      setError(photoErr);
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append("firstName", form.firstName.trim());
      fd.append("lastName", form.lastName.trim());
      fd.append("contact", form.contact.trim());
      fd.append("email", form.email.trim());
      fd.append("userName", form.userName.trim());
      fd.append("employeeCode", form.employeeCode.trim());
      fd.append("address", form.address.trim());
      fd.append("departmentId", form.departmentId.trim());
      fd.append("designation", form.designation.trim());
      fd.append("hireDate", form.hireDate.trim());
      fd.append("location", form.location.trim());
      fd.append("manager", form.manager.trim());
      fd.append("accountHolderName", form.accountHolderName.trim());
      fd.append("accountNumber", form.accountNumber.trim());
      fd.append("bankName", form.bankName.trim());
      fd.append("branchName", form.branchName.trim());
      if (photo) fd.append("employeePhoto", photo);

      const res = await fetch("/api/employees", { method: "POST", body: fd });
      if (!res.ok) {
        let msg = `Request failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      await Promise.resolve(onSubmitted?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  }

  if (!mounted || !open) return null;

  const set = (key: keyof ReturnType<typeof emptyForm>) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <HvDialog kind="drawer" labelledBy={titleId} onClose={onClose}>
      <DialogHead icon="userplus" title="Add New Employee" titleId={titleId} sub="Personal, employment and bank details" onClose={onClose} />

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div className="db">
          {error && (
            <div className="info red" role="alert" style={{ marginBottom: 14 }}>
              <HvIcon name="alert" />
              {error}
            </div>
          )}

          <div className="form">
            <p className="sect">Personal &amp; employment</p>
            <Field label="First Name" required>
              <input className="input" value={form.firstName} onChange={set("firstName")} required autoComplete="given-name" />
            </Field>
            <Field label="Last Name" required>
              <input className="input" value={form.lastName} onChange={set("lastName")} required autoComplete="family-name" />
            </Field>
            <Field label="Contact Number" required>
              <input className="input" value={form.contact} onChange={set("contact")} required inputMode="tel" autoComplete="tel" />
            </Field>
            <Field label="Email" required>
              <input type="email" className="input" value={form.email} onChange={set("email")} required autoComplete="email" />
            </Field>
            <Field label="User Name" optional>
              <input className="input" value={form.userName} onChange={set("userName")} autoComplete="username" />
            </Field>
            <Field label="Employee ID" required>
              <input className="input" value={form.employeeCode} onChange={set("employeeCode")} required />
            </Field>
            <Field label="Address" optional full>
              <textarea value={form.address} onChange={set("address")} rows={3} />
            </Field>
            <Field label="Department">
              <select className="input" value={form.departmentId} onChange={set("departmentId")} disabled={loadingMeta}>
                <option value="">Select department (optional)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Designation" required>
              <input className="input" value={form.designation} onChange={set("designation")} required placeholder="e.g. Software Engineer" autoComplete="organization-title" />
            </Field>
            <Field label="Joining Date" required>
              <input type="date" className="input" value={form.hireDate} onChange={set("hireDate")} required />
            </Field>
            <Field label="Location" optional>
              <input className="input" value={form.location} onChange={set("location")} placeholder="e.g. Hyderabad" />
            </Field>
            <Field label="Manager" optional full>
              <input className="input" value={form.manager} onChange={set("manager")} placeholder="Shown on the profile; set reporting in Manager Mapping" />
            </Field>

            <p className="sect">Bank &amp; documents</p>
            <Field label="Account Holder Name" optional>
              <input className="input" value={form.accountHolderName} onChange={set("accountHolderName")} />
            </Field>
            <Field label="Account Number" optional>
              <input className="input" value={form.accountNumber} onChange={set("accountNumber")} />
            </Field>
            <Field label="Bank Name" optional>
              <input className="input" value={form.bankName} onChange={set("bankName")} />
            </Field>
            <Field label="Branch Name" optional>
              <input className="input" value={form.branchName} onChange={set("branchName")} />
            </Field>
            <Field label="Employee Photo" optional full>
              <span className="file">
                <span className="fi"><HvIcon name="upload" /></span>
                <span>
                  <b>{photo ? photo.name : "Choose a photo"}</b>
                  <small>{photo ? `Selected: ${photo.name} (${Math.round(photo.size / 1024)} KB)` : "JPG, PNG or WebP · max 5MB"}</small>
                </span>
                <input
                  ref={photoRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                  className={fileInputClass}
                  onChange={handlePhotoChange}
                />
              </span>
            </Field>
          </div>
        </div>

        <div className="df">
          <button type="submit" className="btn primary" disabled={submitting || loadingMeta}>
            {submitting ? "Submitting…" : "Submit"}
          </button>
        </div>
      </form>
    </HvDialog>
  );
}

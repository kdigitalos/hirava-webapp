"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import { DialogHead, Field, HvDialog, fileInputClass } from "../../employee-directory/_components/hv-ui";

export const DOCUMENT_TYPE_OPTIONS = [
  "Contract",
  "Identity",
  "Tax",
  "NDA",
  "Training",
  "Medical",
  "Onboarding",
  "Other",
] as const;

export type UploadDocumentModalProps = {
  open: boolean;
  onClose: () => void;
  onSubmitted?: () => void | Promise<void>;
};

type EmpOption = { id: string; label: string };

export function UploadDocumentModal({ open, onClose, onSubmitted }: UploadDocumentModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [employees, setEmployees] = useState<EmpOption[]>([]);
  const [loadingEmp, setLoadingEmp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employeeId, setEmployeeId] = useState("");
  const [documentName, setDocumentName] = useState("");
  const [documentType, setDocumentType] = useState<string>(DOCUMENT_TYPE_OPTIONS[0]!);
  const [expiryDate, setExpiryDate] = useState("");
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => setMounted(true), []);

  const loadEmployees = useCallback(async () => {
    setLoadingEmp(true);
    setError(null);
    try {
      const res = await fetch("/api/employees");
      if (!res.ok) throw new Error("Could not load employees");
      const raw = (await res.json()) as {
        id: string;
        firstName: string;
        lastName: string;
        employeeCode: string;
      }[];
      if (!Array.isArray(raw)) {
        setEmployees([]);
        return;
      }
      setEmployees(
        raw.map((r) => ({
          id: r.id,
          label: `${r.firstName} ${r.lastName}`.trim() + ` (${r.employeeCode})`,
        })),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load employees");
      setEmployees([]);
    } finally {
      setLoadingEmp(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setEmployeeId("");
    setDocumentName("");
    setDocumentType(DOCUMENT_TYPE_OPTIONS[0]!);
    setExpiryDate("");
    setFile(null);
    setError(null);
    void loadEmployees();
  }, [open, loadEmployees]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!employeeId || !documentName.trim() || !file) {
      setError("Please fill all required fields and choose a file.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.set("employeeId", employeeId);
      fd.set("documentName", documentName.trim());
      fd.set("documentType", documentType);
      if (expiryDate) fd.set("expiryDate", expiryDate);
      fd.set("file", file);
      const res = await fetch("/api/documents/upload", {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Upload failed (${res.status})`);
      }
      toast.success("Document uploaded successfully");
      await onSubmitted?.();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (!mounted || !open) return null;

  const close = () => (submitting ? null : onClose());

  return (
    <HvDialog labelledBy={titleId} onClose={close}>
      <DialogHead icon="upload" title="Upload document" titleId={titleId} onClose={close} />

      <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
        <div className="db">
          {error && (
            <div className="info amber" role="alert" style={{ marginBottom: 14 }}>
              <HvIcon name="alert" />
              {error}
            </div>
          )}

          <div className="form">
            <Field label="Employee" required>
              <select
                className="input"
                required
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                disabled={loadingEmp || submitting}
              >
                <option value="">{loadingEmp ? "Loading…" : "Select employee"}</option>
                {employees.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Document name" required>
              <input
                className="input"
                value={documentName}
                onChange={(e) => setDocumentName(e.target.value)}
                placeholder="e.g. Employment contract"
                required
                disabled={submitting}
              />
            </Field>

            <Field label="Type" required>
              <select
                className="input"
                value={documentType}
                onChange={(e) => setDocumentType(e.target.value)}
                disabled={submitting}
              >
                {DOCUMENT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Expiry date">
              <input
                type="date"
                className="input"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                disabled={submitting}
              />
              <span className="hint">Optional — for compliance tracking</span>
            </Field>

            <Field label="File" required full>
              <span className="file">
                <span className="fi"><HvIcon name="upload" /></span>
                <span>
                  <b>{file ? file.name : "Choose a file"}</b>
                  <small>{file ? `${Math.round(file.size / 1024)} KB` : "PDF, image, Word or Excel"}</small>
                </span>
                <input
                  type="file"
                  className={fileInputClass}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  disabled={submitting}
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx"
                />
              </span>
            </Field>
          </div>
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={() => onClose()} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={submitting || loadingEmp}>
            {submitting ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>
    </HvDialog>
  );
}

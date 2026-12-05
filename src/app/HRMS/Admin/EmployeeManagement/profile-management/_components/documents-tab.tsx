"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";

import pm from "./profile.module.css";
import { HvModal, ProfileSummaryCard } from "./profile-summary";

import {
  DOCUMENT_TYPE_OPTIONS,
  formatBytes,
  formatUploadDate,
  type DocumentStatus,
  type EmployeeDocumentRow,
} from "../_lib/documents-types";
import {
  apiRowToProfileCard,
  buildBasicInfoFormFromApi,
  type ApiEmployeeProfileRow,
} from "../_lib/profile-from-api";

function StatusBadge({ status }: { status: DocumentStatus }) {
  const tone = status === "APPROVED" ? "green" : status === "REJECTED" ? "red" : "amber";
  const label =
    status === "APPROVED" ? "Approved" : status === "REJECTED" ? "Rejected" : "Pending";
  return <span className={`chip dot ${tone}`}>{label}</span>;
}

function FileTypeIcon({ mimeType }: { mimeType: string }) {
  const isPdf = mimeType === "application/pdf";
  return (
    <span className={`${pm.fi} ${isPdf ? pm.fiPdf : ""}`} aria-hidden>
      <HvIcon name="file" />
    </span>
  );
}

function UploadModal({
  open,
  onClose,
  onUpload,
  uploading,
}: {
  open: boolean;
  onClose: () => void;
  onUpload: (file: File, title: string, documentType: string) => Promise<void>;
  uploading: boolean;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [documentType, setDocumentType] = useState<string>(DOCUMENT_TYPE_OPTIONS[0]);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setTitle("");
      setDocumentType(DOCUMENT_TYPE_OPTIONS[0]);
    }
  }, [open]);

  if (!open) return null;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please choose a file");
      return;
    }
    await onUpload(file, title.trim() || file.name.replace(/\.[^.]+$/, ""), documentType);
  };

  return (
    <HvModal icon="upload" title="Upload Document" onClose={onClose}>
      <form onSubmit={onSubmit} className={pm.mform}>
        <div className="db">
          <div className="form">
            <div className="f">
              <label>Document Title</label>
              <input
                className="input"
                type="text"
                aria-label="Document Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Employment Contract"
              />
            </div>

            <div className="f">
              <label>Type</label>
              <select className="input" aria-label="Type" value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
                {DOCUMENT_TYPE_OPTIONS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="f full">
              <label>File</label>
              <input
                type="file"
                aria-label="File"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className={pm.fileIn}
              />
              <p className="hint">PDF, JPG or PNG · max 10 MB</p>
            </div>
          </div>
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose} disabled={uploading}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={uploading || !file}>
            {uploading ? "Uploading…" : "Upload"}
          </button>
        </div>
      </form>
    </HvModal>
  );
}

export function DocumentsTab({
  employeeId,
  employeeRow,
  onEditPersonalDetails,
}: {
  employeeId: string;
  employeeRow: ApiEmployeeProfileRow;
  onEditPersonalDetails: () => void;
}) {
  const header = apiRowToProfileCard(employeeRow);
  const basic = useMemo(() => buildBasicInfoFormFromApi(employeeRow), [employeeRow]);

  const [rows, setRows] = useState<EmployeeDocumentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const inflight = useRef(false);

  const load = useCallback(async () => {
    if (inflight.current) return;
    inflight.current = true;
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/documents`);
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const list = (await res.json()) as EmployeeDocumentRow[];
      setRows(list);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load documents");
      setRows([]);
    } finally {
      setLoading(false);
      inflight.current = false;
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const upload = async (file: File, title: string, documentType: string) => {
    setUploading(true);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60_000);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("title", title);
      fd.append("documentType", documentType);
      fd.append("category", documentType.toLowerCase().replace(/\s+/g, "-"));
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/documents`, {
        method: "POST",
        body: fd,
        signal: controller.signal,
      });
      if (!res.ok) {
        const t = await res.text().catch(() => "");
        throw new Error(t || `Upload failed (${res.status})`);
      }
      toast.success("Document uploaded");
      setUploadOpen(false);
      await load();
    } catch (e) {
      const msg =
        e instanceof DOMException && e.name === "AbortError"
          ? "Upload timed out — check that the dev server is running and not stuck compiling."
          : e instanceof Error
            ? e.message
            : "Upload failed";
      toast.error(msg);
    } finally {
      clearTimeout(timeout);
      setUploading(false);
    }
  };

  const setStatus = async (docId: string, status: DocumentStatus) => {
    const rejectionReason = status === "REJECTED" ? window.prompt("Why is this document rejected?")?.trim() : undefined;
    if (status === "REJECTED" && !rejectionReason) return;
    setBusyId(docId);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(docId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status, rejectionReason }),
        },
      );
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success(`Marked as ${status.toLowerCase()}`);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (docId: string) => {
    if (!confirm("Delete this document? This cannot be undone.")) return;
    setBusyId(docId);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(docId)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const t = await res.text();
        throw new Error(t || `Delete failed (${res.status})`);
      }
      toast.success("Document deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusyId(null);
    }
  };

  const viewUrl = (docId: string) =>
    `/api/employees/${encodeURIComponent(employeeId)}/documents/${encodeURIComponent(docId)}/download`;
  const downloadUrl = (docId: string) => `${viewUrl(docId)}?download=1`;

  return (
    <>
      <ProfileSummaryCard emp={header} basic={basic} onEdit={onEditPersonalDetails} heroEdit />

      <section className="card flush">
        <div className="ch">
          <h3>Document Repository</h3>
          <div className="r">
            <button type="button" className="btn primary" onClick={() => setUploadOpen(true)}>
              <HvIcon name="upload" />
              Upload Document
            </button>
          </div>
        </div>

        {err ? (
          <div className="info red" role="alert" style={{ margin: "0 20px 12px" }}>
            <HvIcon name="alert" />
            {err}
          </div>
        ) : null}

        <div className="tw">
          <table style={{ minWidth: 760 }}>
            <thead>
              <tr>
                <th>Document Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Upload Date</th>
                <th>Size</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty" role="status"><HvIcon name="clock" />Loading documents…</div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="empty">
                      <HvIcon name="file" />
                      No documents uploaded yet.
                      <button type="button" onClick={() => setUploadOpen(true)} className={pm.linkBtn}>
                        Upload the first document
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <div className={pm.docName}>
                        <FileTypeIcon mimeType={d.mimeType} />
                        <div style={{ minWidth: 0 }}>
                          <b>{d.title}</b>
                          <small>{d.originalFilename}</small>
                        </div>
                      </div>
                    </td>
                    <td>{d.documentType ?? "—"}</td>
                    <td>
                      <StatusBadge status={d.status} />
                    </td>
                    <td>{formatUploadDate(d.uploadedAt)}</td>
                    <td>{formatBytes(d.sizeBytes)}</td>
                    <td>
                      <div className={`act ${pm.actR}`}>
                        <a href={viewUrl(d.id)} target="_blank" rel="noreferrer" title="View" className="ibtn">
                          <HvIcon name="eye" />
                        </a>
                        <a href={downloadUrl(d.id)} title="Download" className="ibtn">
                          <HvIcon name="download" />
                        </a>
                        {d.status !== "APPROVED" ? (
                          <button
                            type="button"
                            onClick={() => setStatus(d.id, "APPROVED")}
                            disabled={busyId === d.id}
                            title="Approve"
                            className={`ibtn ${pm.okBtn} ${pm.ibtnRow}`}
                          >
                            <HvIcon name="check" />
                          </button>
                        ) : null}
                        {d.status !== "REJECTED" ? (
                          <button
                            type="button"
                            onClick={() => setStatus(d.id, "REJECTED")}
                            disabled={busyId === d.id}
                            title="Reject"
                            className={`ibtn ${pm.noBtn} ${pm.ibtnRow}`}
                          >
                            <HvIcon name="x" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => remove(d.id)}
                          disabled={busyId === d.id}
                          title="Delete"
                          className={`ibtn ${pm.delBtn} ${pm.ibtnRow}`}
                        >
                          <HvIcon name="trash" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <UploadModal
          open={uploadOpen}
          onClose={() => (uploading ? null : setUploadOpen(false))}
          onUpload={upload}
          uploading={uploading}
        />
      </section>
    </>
  );
}

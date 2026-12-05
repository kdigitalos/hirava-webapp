"use client";

import { useEffect, useRef, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";

import type { RequiredDocument, UploadedDocument } from "./profile-view-model";

type DocumentTabProps = {
  initialDocuments: UploadedDocument[];
  requiredDocuments: RequiredDocument[];
  canUpload: boolean;
};

type ApiDocument = {
  id: string;
  category: string;
  title: string;
  originalFilename: string;
  mimeType: string;
  sizeBytes: number;
  documentType: string | null;
  expiresAt: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectionReason: string | null;
  uploadedAt: string;
  updatedAt: string;
};

const REQUIRED_CATEGORY_MAP: Record<string, string> = {
  "Driver License or State ID": "driver-license",
  "Passport (for international employees)": "passport",
  "Social Security Card": "ssn",
  "Bank Account Details": "bank-account",
};

function statusDisplay(status: ApiDocument["status"]): UploadedDocument["status"] {
  if (status === "APPROVED") return "Approved";
  if (status === "REJECTED") return "Rejected";
  return "Pending";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function apiToDisplay(row: ApiDocument): UploadedDocument {
  return {
    id: row.id,
    title: row.title,
    filename: row.originalFilename,
    type: row.documentType || row.category,
    size: formatBytes(row.sizeBytes),
    uploadDate: formatDate(row.uploadedAt),
    expiresDate: formatDate(row.expiresAt),
    status: statusDisplay(row.status),
    rejectionReason: row.rejectionReason || undefined,
  };
}

export function DocumentTab({
  initialDocuments,
  requiredDocuments,
  canUpload,
}: DocumentTabProps) {
  const [docs, setDocs] = useState<UploadedDocument[]>(initialDocuments);
  const [categories, setCategories] = useState<Map<string, string>>(new Map()); // docId -> category
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pendingCategoryRef = useRef<string>("general");

  async function refresh() {
    try {
      const res = await fetch("/api/employee-documents", { cache: "no-store" });
      if (!res.ok) return;
      const rows = (await res.json()) as ApiDocument[];
      const nextCategories = new Map<string, string>();
      rows.forEach((r) => nextCategories.set(r.id, r.category));
      setDocs(rows.map(apiToDisplay));
      setCategories(nextCategories);
      setLoaded(true);
    } catch {
      // keep existing docs on failure
    }
  }

  useEffect(() => {
    if (canUpload) {
      refresh();
    } else {
      setLoaded(true);
    }
  }, [canUpload]);

  function openPickerFor(category: string) {
    if (!canUpload || uploading) return;
    setError(null);
    pendingCategoryRef.current = category;
    fileInputRef.current?.click();
  }

  async function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("category", pendingCategoryRef.current);
      const res = await fetch("/api/employee-documents", {
        method: "POST",
        body: fd,
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string; detail?: string } | null;
        throw new Error(data?.detail || data?.error || `Upload failed (${res.status})`);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function onDelete(id: string) {
    if (!canUpload) return;
    if (!confirm("Delete this document?")) return;
    setError(null);
    try {
      const res = await fetch(`/api/employee-documents/${id}`, { method: "DELETE" });
      if (!res.ok && res.status !== 204) {
        throw new Error(`Delete failed (${res.status})`);
      }
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    }
  }

  function previewUrl(id: string) {
    return `/api/employee-documents/${id}/download`;
  }
  function downloadUrl(id: string) {
    return `/api/employee-documents/${id}/download?download=1`;
  }

  // Compute live required-doc statuses from uploaded categories.
  const liveRequired = requiredDocuments.map((r) => {
    const category = REQUIRED_CATEGORY_MAP[r.name];
    if (!category) return r;
    const match = canUpload
      ? Array.from(categories.entries()).find(([, cat]) => cat === category)
      : null;
    return {
      ...r,
      status: match ? ("uploaded" as const) : ("required" as const),
      _docId: match?.[0] ?? null,
    } as RequiredDocument & { _docId?: string | null };
  });

  return (
    <>
      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        hidden
        onChange={onFileChange}
      />

      <div className={css.docTop}>
        {/* Upload Document */}
        <section className={`card ${css.stretch}`}>
          <div className="ch"><span className="sq"><HvIcon name="upload" /></span><h3>Upload Document</h3></div>
          <div
            onClick={() => openPickerFor("general")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openPickerFor("general");
              }
            }}
            role="button"
            tabIndex={canUpload ? 0 : -1}
            aria-disabled={!canUpload || uploading}
            className={`file ${css.drop} ${!canUpload || uploading ? css.dropOff : ""}`}
          >
            <span className="fi"><HvIcon name="upload" /></span>
            <div className={css.dropText}>
              <b>{uploading ? "Uploading…" : "Upload Your Document"}</b>
              <small>Drag and drop files here, or click to Browse</small>
              <small>Support formats: PDF,JPG,PNG (Max 10 MB)</small>
            </div>
            <button
              type="button"
              className="btn primary sm"
              disabled={!canUpload || uploading}
              onClick={(e) => {
                e.stopPropagation();
                openPickerFor("general");
              }}
            >
              <HvIcon name="upload" />
              {uploading ? "Uploading…" : "Upload"}
            </button>
          </div>
          {!canUpload ? (
            <div className="info amber" style={{ marginTop: 12 }}><HvIcon name="alert" />Uploads are disabled: no employee record is linked to your account yet.</div>
          ) : null}
          {error ? (
            <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>
          ) : null}
        </section>

        {/* Required Document */}
        <section className="card">
          <div className="ch"><span className="sq"><HvIcon name="shield" /></span><h3>Required Document</h3></div>
          <div className="list">
            {liveRequired.map((doc) => {
              const isUploaded = doc.status === "uploaded";
              const category = REQUIRED_CATEGORY_MAP[doc.name] ?? "general";
              const docId = (doc as { _docId?: string | null })._docId ?? null;
              return (
                <div key={doc.name} className="li">
                  <span className={`sq ${isUploaded ? "ic-green" : "ic-amber"}`}>
                    <HvIcon name={isUploaded ? "check" : "alert"} />
                  </span>
                  <div className="t"><b>{doc.name}</b></div>
                  {isUploaded && docId ? (
                    <a
                      href={previewUrl(docId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn sm primary"
                    >
                      <HvIcon name="file" />
                      Uploaded files
                    </a>
                  ) : (
                    <button
                      type="button"
                      className="btn sm"
                      disabled={!canUpload || uploading}
                      onClick={() => openPickerFor(category)}
                    >
                      Required
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* My Document */}
      <section className="card">
        <div className="ch">
          <span className="sq"><HvIcon name="file" /></span><h3>My Document</h3>
          {docs.length > 0 ? <div className="r"><span className="chip grey">{docs.length}</span></div> : null}
        </div>
        {docs.length === 0 ? (
          <div className="empty"><HvIcon name={loaded ? "inbox" : "clock"} />{loaded ? "No documents uploaded yet." : "Loading…"}</div>
        ) : (
          <div className={css.docGrid}>
            {docs.map((doc) => {
              const chip =
                doc.status === "Approved"
                  ? "chip green dot"
                  : doc.status === "Rejected"
                    ? "chip red dot"
                    : "chip amber dot";
              const isLiveDoc = canUpload && /^[a-z0-9]{20,}$/i.test(doc.id);
              return (
                <div key={doc.id} className={css.docItem}>
                  <div className={css.docHead}>
                    <span className="sq"><HvIcon name="file" /></span>
                    <div className={css.docName}>
                      <b>{doc.title}</b>
                      <small>{doc.filename}</small>
                    </div>
                    <span className={chip}>{doc.status}</span>
                    <div className={css.docActs}>
                      {isLiveDoc ? (
                        <>
                          <a href={previewUrl(doc.id)} target="_blank" rel="noopener noreferrer" className="ibtn" aria-label="Preview document">
                            <HvIcon name="eye" />
                          </a>
                          <a href={downloadUrl(doc.id)} className="ibtn" aria-label="Download document">
                            <HvIcon name="download" />
                          </a>
                          <button type="button" className="ibtn" onClick={() => onDelete(doc.id)} aria-label="Delete document">
                            <HvIcon name="trash" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="ibtn" aria-label="Preview document"><HvIcon name="eye" /></button>
                          <button type="button" className="ibtn" aria-label="Download document"><HvIcon name="download" /></button>
                          <button type="button" className="ibtn" aria-label="Delete document"><HvIcon name="trash" /></button>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="kv2">
                    <div><small>Type:</small><b>{doc.type}</b></div>
                    <div><small>Size:</small><b>{doc.size}</b></div>
                    <div><small>Upload:</small><b>{doc.uploadDate}</b></div>
                    <div><small>Expires:</small><b>{doc.expiresDate}</b></div>
                  </div>
                  {doc.status === "Rejected" && doc.rejectionReason ? (
                    <div className="info red">
                      <HvIcon name="alert" />
                      <span><b>Rejection Reason:</b> {doc.rejectionReason}</span>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

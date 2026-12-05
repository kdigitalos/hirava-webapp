"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";

// ─────────────────────────────────────────────────────────────────────────────
// Return button — confirms, then PATCHes /api/asset-assignments/{id}
// ─────────────────────────────────────────────────────────────────────────────

export function ReturnAssetButton({
  assignmentId,
  assetName,
  className,
}: {
  assignmentId: string;
  assetName: string;
  className?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    const reason = window.prompt(`Why do you want to return "${assetName}"?`)?.trim();
    if (!reason) return;
    const expectedReturnDate = window.prompt("Expected return date (YYYY-MM-DD)", new Date().toISOString().slice(0,10));
    if (!expectedReturnDate) return;
    setBusy(true);
    try {
      const res = await fetch("/api/asset-return-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetAssignmentId: assignmentId, reason, expectedReturnDate }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        window.alert(data?.error ?? `Return failed (HTTP ${res.status})`);
        return;
      }
      window.alert("Return requested. HR will review it; the asset remains assigned until received.");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Network error";
      window.alert(`Could not reach the server: ${msg}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className={className ?? "btn sm"}
    >
      <HvIcon name="refresh" />
      {busy ? "Returning…" : "Request return"}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Report Incident modal — POSTs multipart to /api/lost-damage-incidents
// ─────────────────────────────────────────────────────────────────────────────

type ReportIncidentModalProps = {
  open: boolean;
  onClose: () => void;
  assetId: string;
  assetName: string;
  reporterEmployeeId: string;
};

function todayUtcDateOnly(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function ReportIncidentModal({
  open,
  onClose,
  assetId,
  assetName,
  reporterEmployeeId,
}: ReportIncidentModalProps) {
  const router = useRouter();
  const firstInputRef = useRef<HTMLSelectElement>(null);

  const [incidentType, setIncidentType] = useState<"LOST" | "DAMAGED">("DAMAGED");
  const [incidentDate, setIncidentDate] = useState(todayUtcDateOnly());
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [estimatedCost, setEstimatedCost] = useState("");
  const [priority, setPriority] = useState<"LOW" | "MEDIUM" | "HIGH">("MEDIUM");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setIncidentType("DAMAGED");
      setIncidentDate(todayUtcDateOnly());
      setLocation("");
      setDescription("");
      setEstimatedCost("");
      setPriority("MEDIUM");
      setFiles([]);
      setError(null);
      setSubmitting(false);
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [open]);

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
    if (!reporterEmployeeId) {
      setError("Your employee record was not found. Please refresh and try again.");
      return;
    }
    if (!location.trim()) {
      setError("Location is required.");
      return;
    }
    if (!description.trim()) {
      setError("Please describe what happened.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("assetId", assetId);
      fd.append("reporterEmployeeId", reporterEmployeeId);
      fd.append("incidentType", incidentType);
      fd.append("incidentDate", incidentDate);
      fd.append("location", location.trim());
      fd.append("description", description.trim());
      fd.append("priority", priority);
      if (estimatedCost.trim()) fd.append("estimatedCost", estimatedCost.trim());
      files.forEach((f) => fd.append("attachments", f));

      const res = await fetch("/api/lost-damage-incidents", {
        method: "POST",
        body: fd,
      });
      const data = (await res.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!res.ok) {
        setError(data?.error ?? `Submission failed (HTTP ${res.status}).`);
        return;
      }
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
      icon="alert"
      title="Report Incident"
      titleId="report-incident-title"
      sub={<>Reporting issue with <b>{assetName}</b></>}
      onClose={onClose}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={handleSave} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Report"}
        </button>
      </>}
    >
      <div className="form">
        <div className="f">
          <label htmlFor="incident-type">Incident Type</label>
          <select id="incident-type" className="input"
            ref={firstInputRef}
            value={incidentType}
            onChange={(e) => setIncidentType(e.target.value as "LOST" | "DAMAGED")}
          >
            <option value="DAMAGED">Damaged</option>
            <option value="LOST">Lost</option>
          </select>
        </div>
        <div className="f">
          <label htmlFor="incident-priority">Priority</label>
          <select id="incident-priority" className="input"
            value={priority}
            onChange={(e) => setPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH")}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>
        <div className="f">
          <label htmlFor="incident-date">Incident Date</label>
          <input id="incident-date" className="input"
            type="date"
            value={incidentDate}
            onChange={(e) => setIncidentDate(e.target.value)}
          />
        </div>
        <div className="f">
          <label htmlFor="incident-cost">Estimated Cost (₹)</label>
          <input id="incident-cost" className="input"
            inputMode="decimal"
            value={estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="Optional"
          />
        </div>
        <div className="f full">
          <label htmlFor="incident-location">Location</label>
          <input id="incident-location" className="input"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Office, Bengaluru – HSR Layout"
          />
        </div>
        <div className="f full">
          <label htmlFor="incident-description">What happened?</label>
          <textarea id="incident-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={4}
            placeholder="Describe the incident in detail."
          />
        </div>
        <div className="f full">
          <label htmlFor="incident-files">Attachments (optional, JPG/PNG/PDF, ≤8MB each)</label>
          <label className="file" htmlFor="incident-files">
            <span className="fi"><HvIcon name="upload" /></span>
            <div>
              <b>{files.length > 0 ? `${files.length} file${files.length === 1 ? "" : "s"} selected` : "Choose files"}</b>
              <small>{files.length > 0 ? files.map((f) => f.name).join(", ") : "JPG, PNG, WEBP or PDF"}</small>
            </div>
          </label>
          <input id="incident-files"
            type="file"
            multiple
            hidden
            accept=".jpg,.jpeg,.png,.webp,.pdf"
            onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          />
        </div>
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Convenience: pair of buttons for an asset row
// ─────────────────────────────────────────────────────────────────────────────

export function AssetRowActions({
  assignmentId,
  assetId,
  assetName,
  reporterEmployeeId,
}: {
  assignmentId: string;
  assetId: string;
  assetName: string;
  reporterEmployeeId: string;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  const canReport = Boolean(reporterEmployeeId);

  return (
    <div className={css.rowActs}>
      <ReturnAssetButton assignmentId={assignmentId} assetName={assetName} />
      <button
        type="button"
        className="btn sm primary"
        onClick={() => setReportOpen(true)}
        disabled={!canReport}
        title={canReport ? undefined : "Employee record not linked yet"}
      >
        <HvIcon name="plus" />
        Report Incident
      </button>
      <ReportIncidentModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        assetId={assetId}
        assetName={assetName}
        reporterEmployeeId={reporterEmployeeId}
      />
    </div>
  );
}

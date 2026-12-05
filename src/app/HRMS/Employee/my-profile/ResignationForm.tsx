"use client";

import { useEffect, useRef, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";

type Props = {
  open: boolean;
  onClose: () => void;
  employeeId: string | null;
  employeeCode: string;
  displayName: string;
  department: string;
  managerName: string;
};

const RESIGNATION_REASONS = [
  "Better Opportunity",
  "Personal Reasons",
  "Relocation",
  "Higher Education",
  "Health Issues",
  "Work-Life Balance",
  "Other",
];

const NOTICE_PERIODS = [
  { label: "30 Days", days: 30 },
  { label: "60 Days", days: 60 },
  { label: "90 Days", days: 90 },
];

function addDays(date: Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0]!;
}

function todayStr(): string {
  return new Date().toISOString().split("T")[0]!;
}

export function ResignationModal({
  open,
  onClose,
  employeeId,
  employeeCode,
  displayName,
  department,
  managerName,
}: Props) {
  const [noticeDays, setNoticeDays] = useState(60);
  const [lastWorkingDay, setLastWorkingDay] = useState(() => addDays(new Date(), 60));
  const [reason, setReason] = useState("");
  const [comments, setComments] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [policyAccepted, setPolicyAccepted] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [employeeCodeField, setEmployeeCodeField] = useState(employeeCode);
  const [displayNameField, setDisplayNameField] = useState(displayName);
  const [departmentField, setDepartmentField] = useState(department);
  const [managerNameField, setManagerNameField] = useState(managerName);
  const fileRef = useRef<HTMLInputElement>(null);

  // Keep local editable fields in sync when the modal is re-opened with fresh props
  useEffect(() => {
    if (open) {
      setEmployeeCodeField(employeeCode);
      setDisplayNameField(displayName);
      setDepartmentField(department);
      setManagerNameField(managerName);
    }
  }, [open, employeeCode, displayName, department, managerName]);

  // Lock body scroll while modal is open
  useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function reset() {
    setNoticeDays(60);
    setLastWorkingDay(addDays(new Date(), 60));
    setReason("");
    setComments("");
    setContactEmail("");
    setPolicyAccepted(false);
    setFiles([]);
    setError(null);
    setSuccess(false);
    setEmployeeCodeField(employeeCode);
    setDisplayNameField(displayName);
    setDepartmentField(department);
    setManagerNameField(managerName);
  }

  function handleClose() {
    reset();
    onClose();
  }

  function handleNoticePeriodChange(days: number) {
    setNoticeDays(days);
    setLastWorkingDay(addDays(new Date(), days));
  }

  function handleFilesDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    setFiles((prev) => [...prev, ...Array.from(e.dataTransfer.files)]);
  }

  function handleFilesInput(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files) setFiles((prev) => [...prev, ...Array.from(e.target.files!)]);
  }

  function removeFile(idx: number) {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  async function submitForm(asDraft = false) {
    if (!employeeId) { setError("Employee record not found. Please contact HR."); return; }
    if (!reason && !asDraft) { setError("Please select a resignation reason."); return; }
    if (!policyAccepted && !asDraft) { setError("You must accept the company exit policy to proceed."); return; }

    setSubmitting(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("employeeId", employeeId);
      fd.append("exitType", "Resignation");
      fd.append("resignationDate", todayStr());
      fd.append("lastWorkingDay", lastWorkingDay);
      fd.append("exitReason", reason || "Draft");
      fd.append("additionalNotes", comments);
      fd.append("noticeWaived", "false");
      fd.append("draft", asDraft ? "true" : "false");
      fd.append("employeeCodeEntered", employeeCodeField.trim());
      fd.append("fullNameEntered", displayNameField.trim());
      fd.append("departmentEntered", departmentField.trim());
      fd.append("managerEntered", managerNameField.trim());
      fd.append("contactEmail", contactEmail.trim());
      fd.append("policyAccepted", policyAccepted ? "true" : "false");
      files.forEach((f) => fd.append("attachments", f));

      let res: Response;
      try {
        res = await fetch("/api/exit-requests", { method: "POST", body: fd });
      } catch (netErr) {
        const msg = netErr instanceof Error ? netErr.message : "Network error";
        setError(`Could not reach the server: ${msg}`);
        return;
      }

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        const parsed = data as { error?: string; detail?: string } | null;
        const head = parsed?.error ?? `Submission failed (HTTP ${res.status}).`;
        const tail = parsed?.detail ? ` — ${parsed.detail}` : "";
        setError(`${head}${tail}`);
        console.error("[Resignation submit] server rejected:", parsed);
        return;
      }
      setSuccess(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  if (success) {
    return (
      <HvDialog
        page="self-service"
        icon="check"
        title="Resignation Submitted"
        onClose={handleClose}
        footer={<button type="button" className="btn primary" onClick={handleClose}>Close</button>}
      >
        <div className="info green"><HvIcon name="check" />Your resignation has been submitted successfully. HR will be in touch shortly.</div>
      </HvDialog>
    );
  }

  return (
    <HvDialog
      page="self-service"
      wide
      icon="door"
      title="Submit Resignation"
      sub="Complete the form below to formally submit your resignation"
      onClose={handleClose}
      footer={<>
        <button type="button" className="btn" onClick={handleClose}>Cancel</button>
        <button type="button" className="btn" onClick={() => submitForm(true)} disabled={submitting}>Save as Draft</button>
        <button type="button" className="btn primary" onClick={() => submitForm(false)} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Resignation"}
        </button>
      </>}
    >
      <div className="form">
        <p className="sect">Employee Information</p>
        <p className={`f full ${css.note}`}>Your details are auto-filled from the system</p>
        <div className="f">
          <label htmlFor="resign-code">Employee ID</label>
          <input id="resign-code" className="input"
            value={employeeCodeField}
            onChange={(e) => setEmployeeCodeField(e.target.value)}
            placeholder="EMP001"
          />
        </div>
        <div className="f">
          <label htmlFor="resign-name">Full Name</label>
          <input id="resign-name" className="input"
            value={displayNameField}
            onChange={(e) => setDisplayNameField(e.target.value)}
            placeholder="Your full name"
          />
        </div>
        <div className="f">
          <label htmlFor="resign-dept">Department</label>
          <input id="resign-dept" className="input"
            value={departmentField}
            onChange={(e) => setDepartmentField(e.target.value)}
            placeholder="Department"
          />
        </div>
        <div className="f">
          <label htmlFor="resign-manager">Reporting Manager</label>
          <input id="resign-manager" className="input"
            value={managerNameField}
            onChange={(e) => setManagerNameField(e.target.value)}
            placeholder="Reporting manager"
          />
        </div>

        <p className="sect">Resignation Details</p>
        <div className="f">
          <label htmlFor="resign-lwd">Proposed Last Working Date</label>
          <input id="resign-lwd" className="input"
            type="date"
            value={lastWorkingDay}
            min={addDays(new Date(), 1)}
            onChange={(e) => setLastWorkingDay(e.target.value)}
            required
          />
          <span className="hint">Minimum notice period based on your contract</span>
        </div>
        <div className="f">
          <label htmlFor="resign-notice">Noticed Period</label>
          <select id="resign-notice" className="input"
            value={noticeDays}
            onChange={(e) => handleNoticePeriodChange(Number(e.target.value))}
          >
            <option value="" disabled>select notice period</option>
            {NOTICE_PERIODS.map((np) => (
              <option key={np.days} value={np.days}>{np.label}</option>
            ))}
          </select>
          <span className={`hint ${css.hintRed}`}>Notice period must comply with company policy</span>
        </div>

        <p className="sect">Reason &amp; Comments</p>
        <div className="f full">
          <label htmlFor="resign-reason">Resignation Reason</label>
          <select id="resign-reason" className="input"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            <option value="" disabled>Select Reason</option>
            {RESIGNATION_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <div className="f full">
          <label htmlFor="resign-comments">Additional Comments (optional)</label>
          <textarea id="resign-comments"
            value={comments}
            onChange={(e) => setComments(e.target.value)}
            rows={4}
            placeholder="Share any additional details about your resignation"
          />
        </div>

        <p className="sect">Evidence &amp; Files</p>
        <div className="f full">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={handleFilesDrop}
            onClick={() => fileRef.current?.click()}
            className={`file ${dragOver ? css.dragOver : ""}`}
          >
            <span className="fi"><HvIcon name="upload" /></span>
            <div>
              <b>Upload Your Document</b>
              <small>Drag &amp; drop files here or click to browse</small>
            </div>
            <input ref={fileRef} type="file" multiple accept=".pdf,.doc,.docx" onChange={handleFilesInput} hidden />
          </div>
          {files.length > 0 && (
            <div className="list">
              {files.map((f, i) => (
                <div key={i} className="li">
                  <span className="sq"><HvIcon name="file" /></span>
                  <div className="t"><b>{f.name}</b></div>
                  <button type="button" className="ibtn" onClick={() => removeFile(i)} aria-label="Remove"><HvIcon name="x" /></button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="f full">
          <label htmlFor="resign-contact">Preferred Contact During Exit</label>
          <input id="resign-contact" className="input"
            type="email"
            value={contactEmail}
            onChange={(e) => setContactEmail(e.target.value)}
            placeholder="your . email@example.com"
          />
        </div>

        <label className={`f full ${css.check}`}>
          <input type="checkbox" className="chk" checked={policyAccepted} onChange={() => setPolicyAccepted((v) => !v)} />
          <span>
            <b>I understand and accept the company exit policy</b>
            <small>
              Including notice period requirements, clearance procedures, and settlement terms.{" "}
              <span className="more">Read policy</span>
            </small>
          </span>
        </label>

        <div className="f full"><div className="info"><HvIcon name="help" />You can withdraw your resignation from your profile until HR approves it.</div></div>
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

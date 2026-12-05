"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";
import { PROFILE_CHANGE_SUBMITTED_EVENT } from "./ProfileChangeRequestBanner";

export type EditableEmployeeInfo = {
  employeeCode: string;
  jobTitle: string;
  department: string;
  employmentType: string;
  workLocation: string;
  workSchedule: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  initial: EditableEmployeeInfo;
};

export function EditEmployeeInfoModal({ open, onClose, initial }: Props) {
  const router = useRouter();
  const firstInputRef = useRef<HTMLInputElement>(null);

  const [jobTitle, setJobTitle] = useState(initial.jobTitle);
  const [department, setDepartment] = useState(initial.department);
  const [employmentType, setEmploymentType] = useState(initial.employmentType);
  const [workLocation, setWorkLocation] = useState(initial.workLocation);
  const [workSchedule, setWorkSchedule] = useState(initial.workSchedule);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Reset local state when reopened with fresh props
  useEffect(() => {
    if (open) {
      setJobTitle(initial.jobTitle);
      setDepartment(initial.department);
      setEmploymentType(initial.employmentType);
      setWorkLocation(initial.workLocation);
      setWorkSchedule(initial.workSchedule);
      setError(null);
      setSubmitting(false);
      setTimeout(() => firstInputRef.current?.focus(), 50);
    }
  }, [open, initial]);

  // Close on Escape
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
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/my-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobTitleName: jobTitle.trim() || null,
          departmentName: department.trim() || null,
          employmentType: employmentType.trim() || null,
          workLocation: workLocation.trim() || null,
          workSchedule: workSchedule.trim() || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { error?: string; detail?: string; pending?: boolean; message?: string }
        | null;
      if (!res.ok) {
        const head = data?.error ?? `Update failed (HTTP ${res.status}).`;
        const tail = data?.detail ? ` — ${data.detail}` : "";
        setError(`${head}${tail}`);
        return;
      }
      toast.success(
        data?.message ?? "Your changes have been submitted for admin approval.",
      );
      window.dispatchEvent(new CustomEvent(PROFILE_CHANGE_SUBMITTED_EVENT));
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
      icon="edit"
      title="Edit Employee Information"
      titleId="edit-emp-info-title"
      sub="Update your job details. Employee ID cannot be changed. Changes are submitted for admin approval before they take effect."
      onClose={onClose}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={handleSave} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit for Approval"}
        </button>
      </>}
    >
      <div className="form">
        <div className="f full">
          <label htmlFor="emp-info-code">Employee ID</label>
          <input id="emp-info-code" readOnly value={initial.employeeCode} className={`input ${css.readonly}`} />
        </div>
        <div className="f">
          <label htmlFor="emp-info-title">Job Title</label>
          <input id="emp-info-title"
            ref={firstInputRef}
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            className="input"
            placeholder="e.g. Senior Software Engineer"
          />
        </div>
        <div className="f">
          <label htmlFor="emp-info-dept">Department</label>
          <input id="emp-info-dept"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="input"
            placeholder="e.g. Engineering"
          />
        </div>
        <div className="f">
          <label htmlFor="emp-info-type">Employment Type</label>
          <select id="emp-info-type"
            value={employmentType}
            onChange={(e) => setEmploymentType(e.target.value)}
            className="input"
          >
            <option value="">Select type</option>
            <option value="Full time">Full time</option>
            <option value="Part time">Part time</option>
            <option value="Contract">Contract</option>
            <option value="Intern">Intern</option>
            <option value="Consultant">Consultant</option>
          </select>
        </div>
        <div className="f">
          <label htmlFor="emp-info-loc">Location</label>
          <input id="emp-info-loc"
            value={workLocation}
            onChange={(e) => setWorkLocation(e.target.value)}
            className="input"
            placeholder="e.g. New Delhi"
          />
        </div>
        <div className="f full">
          <label htmlFor="emp-info-sched">Work Schedule</label>
          <input id="emp-info-sched"
            value={workSchedule}
            onChange={(e) => setWorkSchedule(e.target.value)}
            className="input"
            placeholder="e.g. Mon–Fri, 9:00 AM – 6:00 PM"
          />
        </div>
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

"use client";

import type { FormEvent } from "react";
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { HvIcon } from "@/features/hv/HvIcon";
import { useOrgOptions, withCurrent } from "@/features/org/useOrgOptions";

import css from "../../_components/onboarding.module.css";

import { inputClass, selectClass } from "@/app/Admin/Onboarding/_components/fields";
import { ScheduleDateField } from "@/app/Admin/Onboarding/groups/create/_components/schedule-date-field";

import {
  DEPARTMENT_LABELS,
  MANAGER_LABELS,
  POLICY_LABELS,
  ROLE_LABELS,
} from "../_lib/candidate-options";
import type { CandidateRow, NewCandidatePayload } from "../_lib/candidates-types";

export type AddCandidateModalProps = {
  open: boolean;
  onClose: () => void;
  /** When set, form saves via `onUpdated` instead of creating. */
  candidateToEdit?: CandidateRow | null;
  onCreated: (payload: NewCandidatePayload) => void | Promise<void>;
  onUpdated?: (recordId: string, payload: NewCandidatePayload) => void | Promise<void>;
};

function rowToForm(row: CandidateRow) {
  const safeName =
    row.name.trim() !== "" && row.name !== "—" ? row.name.trim() : "";
  return {
    candidateName: safeName,
    email: row.email.trim(),
    startDate: row.startDateIso,
    department: row.department,
    role: row.role,
    assignTemplate:
      row.template !== "—" && row.template.trim() !== "" ? row.template.trim() : "",
    assignProbationPolicy: row.probationPolicy,
    assignManager: row.manager,
    description: row.description,
  };
}

function emptyForm() {
  return {
    candidateName: "",
    email: "",
    startDate: "",
    department: "",
    role: "",
    assignTemplate: "",
    assignProbationPolicy: "",
    assignManager: "",
    description: "",
  };
}

function RequiredMark() {
  return <i aria-hidden> *</i>;
}

/**
 * Modal form to add a single onboarding candidate; submits into parent list state.
 */
export function AddCandidateModal({
  open,
  onClose,
  candidateToEdit = null,
  onCreated,
  onUpdated,
}: AddCandidateModalProps) {
  const titleId = useId();
  const [form, setForm] = useState(emptyForm);
  const org = useOrgOptions();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  const editingRecordId = candidateToEdit?.recordId ?? "";

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setBusy(false);
    setForm(candidateToEdit ? rowToForm(candidateToEdit) : emptyForm());
  }, [open, editingRecordId, candidateToEdit]);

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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);
    setBusy(true);
    try {
      const departmentLabel = DEPARTMENT_LABELS[form.department] ?? form.department;
      const roleLabel = ROLE_LABELS[form.role] ?? form.role;
      const managerLabel = MANAGER_LABELS[form.assignManager] ?? form.assignManager;
      const probationLabel =
        POLICY_LABELS[form.assignProbationPolicy] ?? form.assignProbationPolicy;

      const payload: NewCandidatePayload = {
        email: form.email.trim(),
        name: form.candidateName.trim(),
        startDateIso: form.startDate,
        department: form.department,
        departmentLabel,
        role: form.role,
        roleLabel,
        template: form.assignTemplate.trim(),
        probationPolicy: form.assignProbationPolicy,
        probationLabel,
        manager: form.assignManager,
        managerLabel,
        description: form.description.trim(),
      };

      if (candidateToEdit) {
        if (!onUpdated) {
          throw new Error("Edit handler is missing");
        }
        await Promise.resolve(onUpdated(candidateToEdit.recordId, payload));
      } else {
        await Promise.resolve(onCreated(payload));
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Could not save candidate");
    } finally {
      setBusy(false);
    }
  }

  if (!mounted || !open) return null;

  const modal = (
    <div className="hv" data-page="onboarding">
      <div className="scrim open" onClick={onClose} aria-hidden />
      <div
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ width: "min(900px, calc(100vw - 24px))" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="userplus" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id={titleId}>{candidateToEdit ? "Edit candidate" : "Add Candidate"}</h3>
            <p>Candidate details, template, probation and manager</p>
          </div>
          <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", minHeight: 0, flex: 1 }}>
          <div className="db">
            {submitError ? (
              <div className="info red" role="alert" style={{ marginBottom: 14 }}>
                <HvIcon name="alert" />
                {submitError}
              </div>
            ) : null}

            <div className={`form ${css.four}`}>
              <label className="f">
                <span className={css.fl}>Candidate<RequiredMark /></span>
                <input
                  type="text"
                  value={form.candidateName}
                  onChange={(e) => setForm((f) => ({ ...f, candidateName: e.target.value }))}
                  className={inputClass}
                  placeholder="Full name"
                  required
                  autoComplete="name"
                />
              </label>

              <label className="f">
                <span className={css.fl}>Work email<RequiredMark /></span>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  className={inputClass}
                  placeholder="name@company.com"
                  required
                  autoComplete="email"
                />
              </label>

              <ScheduleDateField
                label="Start Date"
                value={form.startDate}
                onChange={(v) => setForm((f) => ({ ...f, startDate: v }))}
                required
              />

              <label className="f">
                <span className={css.fl}>Department<RequiredMark /></span>
                <select
                  value={form.department}
                  onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
                  className={selectClass}
                  required
                >
                  <option value="">Select department</option>
                  {withCurrent(org.departments, form.department).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
                {org.loaded && !org.departments.length && <span className={css.warn}>Add departments in Organization Setup first.</span>}
              </label>

              <label className="f">
                <span className={css.fl}>Role<RequiredMark /></span>
                <select
                  value={form.role}
                  onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
                  className={selectClass}
                  required
                >
                  <option value="">Select role</option>
                  {withCurrent(org.roles, form.role).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
                {org.loaded && !org.roles.length && <span className={css.warn}>Add job titles in Organization Setup first.</span>}
              </label>

              <label className="f">
                <span className={css.fl}>Assign Template<RequiredMark /></span>
                <select
                  value={form.assignTemplate}
                  onChange={(e) => setForm((f) => ({ ...f, assignTemplate: e.target.value }))}
                  className={selectClass}
                  required
                >
                  <option value="">Select template</option>
                  {withCurrent(org.templates, form.assignTemplate).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
                {org.loaded && !org.templates.length && <span className={css.warn}>Create an onboarding template first (On Boarding → Templates).</span>}
              </label>

              <label className="f">
                <span className={css.fl}>Assign Probation Policy<RequiredMark /></span>
                <select
                  value={form.assignProbationPolicy}
                  onChange={(e) => setForm((f) => ({ ...f, assignProbationPolicy: e.target.value }))}
                  className={selectClass}
                  required
                >
                  <option value="">Select policy</option>
                  <option value="standard-90">Standard 90-day</option>
                  <option value="extended-120">Extended 120-day</option>
                  <option value="contractor">Contractor track</option>
                </select>
              </label>

              <label className="f">
                <span className={css.fl}>Assign Manager<RequiredMark /></span>
                <select
                  value={form.assignManager}
                  onChange={(e) => setForm((f) => ({ ...f, assignManager: e.target.value }))}
                  className={selectClass}
                  required
                >
                  <option value="">Select manager</option>
                  {withCurrent(org.managers, form.assignManager).map(value => <option key={value} value={value}>{value}</option>)}
                </select>
              </label>

              <label className="f full">
                <span className={css.fl}>Description<RequiredMark /></span>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  rows={3}
                  placeholder="Notes for this candidate"
                  required
                />
              </label>
            </div>
          </div>

          <div className="df">
            <button type="button" onClick={onClose} disabled={busy} className="btn">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn primary">
              {busy ? "Saving…" : candidateToEdit ? "Save changes" : "Create candidate"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

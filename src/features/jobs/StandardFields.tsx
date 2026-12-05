"use client";

import type { InputHTMLAttributes } from "react";

/**
 * Built-in fields of the public application form (same set as the earlier RMS candidate form). The AI applicant
 * ranking reads several of them, so they stay fixed fields; per job a recruiter can hide one or make it required
 * (job_details.standard_fields, enforced by the API on submit). Without settings every field is shown except
 * gender and date of birth (sensitive personal data), and none is required.
 */
export type StandardKey = "total_experience" | "notice_period" | "current_job_title" | "current_company" | "current_ctc" | "expected_ctc"
  | "current_location" | "location_preference" | "skills" | "linkedin" | "referred_by" | "available_time" | "gender" | "date_of_birth";
export type StandardSetting = { show: boolean; required: boolean };
export type StandardSettings = Record<StandardKey, StandardSetting>;
type Definition = { key: StandardKey; label: string; hint: string; ranking?: boolean; hiddenByDefault?: boolean; choices?: string[];
  input?: InputHTMLAttributes<HTMLInputElement> };

export const STANDARD_FIELDS: Definition[] = [
  { key: "total_experience", label: "Total experience (years)", hint: "Number", ranking: true, input: { type: "number", min: 0, max: 60, step: "0.1", placeholder: "e.g. 4.5" } },
  { key: "notice_period", label: "Notice period (days)", hint: "Number", ranking: true, input: { type: "number", min: 0, max: 365, step: "1", placeholder: "0 if you can join now" } },
  { key: "current_job_title", label: "Current job title", hint: "Text", input: { maxLength: 255, placeholder: "e.g. Staff Nurse" } },
  { key: "current_company", label: "Current company", hint: "Text", input: { maxLength: 255, placeholder: "e.g. Apollo Hospitals" } },
  { key: "current_ctc", label: "Current CTC (per year, ₹)", hint: "Amount", input: { type: "number", min: 0, step: "1000", placeholder: "e.g. 800000" } },
  { key: "expected_ctc", label: "Expected CTC (per year, ₹)", hint: "Amount", ranking: true, input: { type: "number", min: 0, step: "1000", placeholder: "e.g. 1000000" } },
  { key: "current_location", label: "Current location", hint: "Text", ranking: true, input: { maxLength: 100, autoComplete: "address-level2", placeholder: "e.g. Hyderabad" } },
  { key: "location_preference", label: "Location preference", hint: "Text", input: { maxLength: 255, placeholder: "e.g. Hyderabad, Bengaluru" } },
  { key: "skills", label: "Key skills", hint: "Text", ranking: true, input: { maxLength: 500, placeholder: "e.g. Java, Spring Boot, AWS" } },
  { key: "linkedin", label: "LinkedIn profile URL", hint: "Link", input: { maxLength: 255, type: "url", placeholder: "https://linkedin.com/in/…" } },
  { key: "referred_by", label: "Referred by", hint: "Text", input: { maxLength: 255, placeholder: "Name of the person who referred you" } },
  { key: "available_time", label: "Available time for a call", hint: "Text", input: { maxLength: 100, placeholder: "e.g. Weekdays after 6 pm" } },
  { key: "gender", label: "Gender", hint: "Choice", hiddenByDefault: true, choices: ["Female", "Male", "Other", "Prefer not to say"] },
  { key: "date_of_birth", label: "Date of birth", hint: "Date", hiddenByDefault: true, input: { type: "date" } },
];

/** Settings from a job's details (recruiter side) or the public job's standard_fields list (apply page). */
export function standardSettings(source: unknown): StandardSettings {
  const stored: Record<string, unknown> = Array.isArray(source)
    ? Object.fromEntries(source.filter(f => f && typeof f === "object" && "key" in f).map(f => [String((f as { key: unknown }).key), f]))
    : source && typeof source === "object" ? source as Record<string, unknown> : {};
  return Object.fromEntries(STANDARD_FIELDS.map(({ key, hiddenByDefault }) => {
    const value = (stored[key] && typeof stored[key] === "object" ? stored[key] : {}) as { show?: unknown; required?: unknown };
    const show = typeof value.show === "boolean" ? value.show : !hiddenByDefault;
    return [key, { show, required: show && value.required === true }];
  })) as StandardSettings;
}

/** The shown standard fields as form inputs (names match what the API reads). */
export function StandardFieldInputs({ settings }: { settings: StandardSettings }) {
  const shown = STANDARD_FIELDS.filter(f => settings[f.key].show);
  if (!shown.length) return null;
  const anyRequired = shown.some(f => settings[f.key].required);
  return <>
    <p className="sect">Your details <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 500 }}>({anyRequired ? "" : "optional, "}helps us match you to the role)</span></p>
    {shown.map(({ key, label, input, choices }) => {
      const required = settings[key].required;
      return <div key={key} className="f">
        <label htmlFor={`apply-${key}`}>{label}{required && <> <i>*</i></>}</label>
        {choices ? <select data-ui="field" id={`apply-${key}`} className="input" name={key} required={required} defaultValue="">
          <option value="" disabled={required}>Select</option>{choices.map(choice => <option key={choice}>{choice}</option>)}</select>
          : <input data-ui="field" id={`apply-${key}`} className="input" name={key} required={required} {...input} />}
      </div>;
    })}
  </>;
}

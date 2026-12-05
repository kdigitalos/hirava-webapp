"use client";

// Privacy policy create/edit form: ph header with the record actions, full-width cards with a three-column
// `form` (prototype organization.html "Basic Information" pattern) and the policy text editor.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

type PolicyStatus = "ACTIVE" | "DRAFT" | "INACTIVE";

export type PolicyFormInitial = {
  title: string;
  policyType: string;
  applicableTo: string;
  description: string;
  content: string;
  regionSpecific: boolean;
  status: PolicyStatus;
};

const DEFAULT_CONTENT = `# Data Access and Control Policy

This policy outlines the procedures for accessing and controlling employee personal data...

## Scope
Applies to all employees and contractors.

## Access Rights
- Employees can request access to their data at any time
- Requests must be fulfilled within 30 days
- Data portability is supported`;

const POLICY_TYPES = [
  "Data Access & Control",
  "Communication Monitoring",
  "Data Retention",
  "Biometric/Device Data Usage",
  "Third-Party Sharing",
  "Security Policy",
  "Other",
];

const APPLICABLE_TO_OPTIONS = [
  "All Employees",
  "Contractors",
  "Managers",
  "Admins",
  "Specific Department",
];

type PolicyFormProps = {
  mode?: "create" | "edit";
  policyId?: string;
  initial?: PolicyFormInitial;
};

export function PolicyForm({ mode = "create", policyId, initial }: PolicyFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(policyId && initial);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [policyType, setPolicyType] = useState(initial?.policyType ?? "");
  const [applicableTo, setApplicableTo] = useState(initial?.applicableTo ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [regionSpecific, setRegionSpecific] = useState(initial?.regionSpecific ?? false);
  const [content, setContent] = useState(initial?.content ?? DEFAULT_CONTENT);

  const [policyOpen, setPolicyOpen] = useState(true);
  const [contentOpen, setContentOpen] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(status: PolicyStatus) {
    setError(null);
    if (!title.trim()) return setError("Policy Title is required");
    if (!policyType.trim()) return setError("Policy Type is required");
    if (!applicableTo.trim()) return setError("Applicable To is required");
    if (!description.trim()) return setError("Description is required");

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        policyType: policyType.trim(),
        applicableTo: applicableTo.trim(),
        description: description.trim(),
        content,
        regionSpecific,
        status,
      };
      const res = isEdit
        ? await fetch(`/api/privacy-policies/${policyId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          })
        : await fetch("/api/privacy-policies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to save policy");
      }
      router.push("/Admin/OrganizationSetup/privacy-policy");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save policy");
      setSubmitting(false);
    }
  }

  const heading = isEdit ? "Edit Policy" : "New Policy";

  return (
    <>
      <Link href="/Admin/OrganizationSetup/privacy-policy" className="back">← Back</Link>
      <div className="ph">
        <div>
          <span className="crumb">Organization Setup / Privacy Policy / <b>{heading}</b></span>
          <h1>{heading}</h1>
        </div>
        <div className="actions">
          <Link href="/Admin/OrganizationSetup/privacy-policy" className="btn">
            Cancel
          </Link>
          <button type="button" className="btn" disabled={submitting} onClick={() => submit("DRAFT")}>
            <HvIcon name="check" />
            Save as Draft
          </button>
          <button type="button" className="btn primary" disabled={submitting} onClick={() => submit("ACTIVE")}>
            <HvIcon name="send" />
            {submitting ? "Saving..." : "Publish Policy"}
          </button>
        </div>
      </div>

      {error ? <div role="alert" className="info red"><HvIcon name="alert" />{error}</div> : null}

      {/* Policy Information card */}
      <section className="card">
        <div className="ch" style={policyOpen ? undefined : { marginBottom: 0 }}>
          <span className="sq"><HvIcon name="shield" /></span>
          <h3>Policy information</h3>
          <div className="r">
            <button
              type="button"
              className="ibtn"
              onClick={() => setPolicyOpen((v) => !v)}
              aria-expanded={policyOpen}
              aria-label={policyOpen ? "Collapse policy information" : "Expand policy information"}
              style={{ transform: policyOpen ? "rotate(180deg)" : undefined }}
            >
              <HvIcon name="down" />
            </button>
          </div>
        </div>

        {policyOpen ? (
          <div className="form three">
            <div className="f">
              <label htmlFor="pp-title">Policy Title <i>*</i></label>
              <input
                id="pp-title"
                className="input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g data access and control policy"
              />
            </div>

            <div className="f">
              <label htmlFor="pp-type">policy Type <i>*</i></label>
              <SelectInput
                id="pp-type"
                value={policyType}
                onChange={setPolicyType}
                placeholder="e.g data access and control policy"
                options={POLICY_TYPES}
              />
            </div>

            <div className="f">
              <label htmlFor="pp-applicable">Applicable To <i>*</i></label>
              <SelectInput
                id="pp-applicable"
                value={applicableTo}
                onChange={setApplicableTo}
                placeholder="e.g data access and control policy"
                options={APPLICABLE_TO_OPTIONS}
              />
            </div>

            <div className="f" style={{ gridColumn: "span 2" }}>
              <label htmlFor="pp-description">Description <i>*</i></label>
              <input
                id="pp-description"
                className="input"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g data access and control policy"
              />
            </div>

            <div className="li" style={{ alignSelf: "end", border: "1px solid #f0edf7", borderRadius: 12, padding: "10px 12px" }}>
              <button
                type="button"
                onClick={() => setRegionSpecific((v) => !v)}
                role="switch"
                aria-checked={regionSpecific}
                aria-label="Region Specific Policy"
                className={`toggle${regionSpecific ? " on" : ""}`}
              />
              <div className="t">
                <b>Region Specific Policy</b>
                <small style={{ whiteSpace: "normal" }}>Enable if this policy applies to specific regulatory regions</small>
              </div>
              <span className="sq" style={{ width: 30, height: 30 }}><HvIcon name="pin" /></span>
            </div>
          </div>
        ) : null}
      </section>

      {/* Policy Content card */}
      <section className="card">
        <div className="ch" style={contentOpen ? undefined : { marginBottom: 0 }}>
          <span className="sq"><HvIcon name="file" /></span>
          <h3>Policy Content</h3>
          <div className="r">
            <button
              type="button"
              className="ibtn"
              onClick={() => setContentOpen((v) => !v)}
              aria-expanded={contentOpen}
              aria-label={contentOpen ? "Collapse policy content" : "Expand policy content"}
              style={{ transform: contentOpen ? "rotate(180deg)" : undefined }}
            >
              <HvIcon name="down" />
            </button>
          </div>
        </div>

        {contentOpen ? (
          <div className="form">
            <div className="f full">
              <label htmlFor="pp-content">Full Policy Text</label>
              <span className="hint">Enter the complete policy text. You can use Markdown formatting.</span>
              <textarea
                id="pp-content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={12}
                style={{ fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace", fontSize: 12, lineHeight: 1.6, minHeight: 260 }}
              />
            </div>
          </div>
        ) : null}
      </section>
    </>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function SelectInput({
  id,
  value,
  onChange,
  placeholder,
  options,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  options: string[];
}) {
  return (
    <select
      id={id}
      className="input"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={value ? undefined : { color: "var(--muted-2)" }}
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => (
        <option key={opt} value={opt}>
          {opt}
        </option>
      ))}
    </select>
  );
}

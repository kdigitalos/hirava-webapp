"use client";
import { useId, useRef, useState } from "react";
import RichTextEditor from "@/components/job-openings/RichTextEditor";
import { AssistantProgress, aiStyles as ui } from "../ai/Assistant";
import styles from "./InterviewEmailEditor.module.css";

export type EmailContext = {
  candidate_id: number; job_id: number; company: string; date: string; time: string;
  timezone: string; duration: string; platform: string; interview_type: string;
};
export function InterviewEmailEditor({ value, onChange, context, disabled = false }: {
  value: string; onChange: (html: string) => void; context: EmailContext; disabled?: boolean;
}) {
  return <div className={styles.editor}>
    <RichTextEditor value={value} onChange={onChange} disabled={disabled} />
    <EmailAssistant key={JSON.stringify(context)} context={context} onUse={onChange} disabled={disabled} hasContent={Boolean(value.trim())} />
  </div>;
}
function EmailAssistant({ context, onUse, disabled, hasContent }: {
  context: EmailContext; onUse: (html: string) => void; disabled: boolean; hasContent: boolean;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [joining, setJoining] = useState("");
  const [draft, setDraft] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const active = useRef(false);
  const valid = Number.isSafeInteger(context.candidate_id) && context.candidate_id > 0 && Number.isSafeInteger(context.job_id) && context.job_id > 0;
  async function generate() {
    if (active.current) return;
    active.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/recruiter-ai/interview-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...context, joining_details: joining, allow_provider_processing: confirmed }) });
      const result = await response.json();
      if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Unable to draft the email.");
      setDraft(result.sections.map((section: { text: string }) => section.text).join("\n\n")); setWarnings(result.limitations);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to draft the email."); }
    finally { active.current = false; setBusy(false); }
  }
  function apply() {
    const escaped = draft.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
    onUse(escaped.split(/\n\n+/).map(paragraph => `<p>${paragraph.replace(/\n/g, "<br>")}</p>`).join(""));
    setNotice("Draft inserted. Review the email before creating the interview."); setOpen(false);
  }
  return <>
    <div className={styles.tools}>
      {notice && <span role="status" className={styles.notice}>{notice}</span>}
      <button data-ui="button" type="button" className={styles.sparkle} title="Draft email with Hirava AI" aria-label="Draft email with Hirava AI" aria-expanded={open} aria-controls={panelId} disabled={disabled} onClick={() => setOpen(value => !value)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/><path d="M20 2v4M18 4h4"/></svg>
      </button>
    </div>
    {open && <div id={panelId} className={styles.preview}>
      <div className={ui.header}><strong>Draft email with Hirava AI</strong><button data-ui="button" type="button" className={ui.secondary} onClick={() => setOpen(false)}>Close</button></div>
      <p className={ui.subtitle}>Uses the candidate and interview details from this form. Generating uses AI credits. Nothing is sent by this tool. Timezone: {context.timezone}.</p>
      {!valid && <p role="status">Select a job and candidate first.</p>}
      <label className="block text-sm">Meeting link or location (optional)<textarea data-ui="field" className={ui.field} rows={2} maxLength={2000} disabled={busy || disabled} value={joining} onChange={e => setJoining(e.target.value)} /></label>
      <label className="flex gap-2 my-3 text-sm"><input data-ui="field" type="checkbox" checked={confirmed} disabled={busy || disabled} onChange={e => setConfirmed(e.target.checked)} />I confirm these interview details may be processed for AI drafting.</label>
      <button data-ui="button" type="button" className={ui.primary} disabled={!valid || !confirmed || busy || disabled} onClick={() => void generate()}>{busy ? "Drafting..." : draft ? "Generate again" : "Draft email"}</button>
      {busy && <AssistantProgress label="Drafting your invitation" detail="Using the interview details you entered." />}
      {error && <p role="alert" className={ui.error}>{error}</p>}
      {draft && <div className={ui.reveal}>
        <label className="block text-sm mt-4">Review and edit email<textarea data-ui="field" className={ui.field} rows={9} maxLength={20000} value={draft} disabled={busy || disabled} onChange={e => setDraft(e.target.value)} /></label>
        {warnings.map((warning, index) => <p className="text-sm text-amber-800 my-2" key={index}>{warning}</p>)}
        {hasContent && <p className={ui.subtitle}>Use draft replaces the current email text.</p>}
        <button data-ui="button" type="button" className={ui.primary} disabled={busy || disabled || !draft.trim()} onClick={apply}>Use draft</button>
      </div>}
    </div>}
  </>;
}

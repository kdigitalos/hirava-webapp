"use client";

import { useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { STANDARD_FIELDS, StandardFieldInputs, standardSettings, type StandardKey, type StandardSettings } from "./StandardFields";

export type QuestionType = "short_text" | "long_text" | "yes_no" | "single_choice" | "multiple_choice" | "number" | "date";
export type ApplicationQuestion = { id: string; label: string; type: QuestionType; required: boolean; help_text?: string; options?: string[] };
type Job = { id: string; version: number; status: string; job_details: Record<string, unknown> };

export const questionTypes: Record<QuestionType, string> = {
  short_text: "Short answer", long_text: "Paragraph", yes_no: "Yes / No", single_choice: "Single choice",
  multiple_choice: "Multiple choice", number: "Number", date: "Date",
};
const choiceTypes: QuestionType[] = ["single_choice", "multiple_choice"];

export function savedQuestions(details: Record<string, unknown>): ApplicationQuestion[] {
  const value = details.application_questions;
  return Array.isArray(value) ? value.filter((q): q is ApplicationQuestion => !!q && typeof q === "object" && typeof q.id === "string") : [];
}

const LOCKED_FIELDS: [string, string][] = [["Full name", "Text"], ["Email address", "Email"], ["Phone (with country code)", "Phone"], ["Résumé", "PDF, PNG or JPEG"]];
const cardHead = { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8, marginBottom: 4 } as const;
const fieldCard = (on: boolean) => ({ border: `1px solid ${on ? "rgba(124,58,237,.18)" : "rgba(15,23,42,.08)"}`, borderRadius: 12, padding: "12px 14px",
  background: on ? "#fff" : "rgba(248,247,252,.9)", opacity: on ? 1 : .75, textAlign: "left" as const });

const newId = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);

function problems(questions: ApplicationQuestion[]) {
  for (const [index, q] of questions.entries()) {
    const name = `Question ${index + 1}`;
    if (!q.label.trim()) return `${name} needs the question text.`;
    if (choiceTypes.includes(q.type)) {
      const options = (q.options ?? []).map(o => o.trim());
      if (options.length < 2 || options.some(o => !o)) return `${name} needs at least two filled-in choices.`;
      if (new Set(options.map(o => o.toLowerCase())).size !== options.length) return `${name} has the same choice twice.`;
    }
  }
  return "";
}

/** Questions candidates answer on the public application link. Saved separately from the job draft. */
export function ApplicationQuestions({ job, canEdit, onSaved }: { job: Job; canEdit: boolean; onSaved: (job: Job) => void }) {
  const [questions, setQuestions] = useState<ApplicationQuestion[]>(() => savedQuestions(job.job_details));
  const [standard, setStandard] = useState<StandardSettings>(() => standardSettings(job.job_details.standard_fields));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const editable = canEdit && job.status !== "closed";

  function addQuestion() {
    const id = newId();
    change([...questions, { id, label: "", type: "short_text", required: false, help_text: "", options: [] }]);
    setTimeout(() => { const input = document.getElementById(`q-${id}-label`); input?.scrollIntoView({ block: "center", behavior: "smooth" }); input?.focus(); }, 50);
  }
  function change(next: ApplicationQuestion[]) { setQuestions(next); setDirty(true); setMessage(""); setError(""); }
  function setField(key: StandardKey, patch: Partial<{ show: boolean; required: boolean }>) {
    setStandard(current => {
      const next = { ...current[key], ...patch };
      if (!next.show) next.required = false; // a hidden field cannot be required
      if (patch.required) next.show = true;
      return { ...current, [key]: next };
    });
    setDirty(true); setMessage(""); setError("");
  }
  function update(index: number, patch: Partial<ApplicationQuestion>) {
    change(questions.map((q, i) => {
      if (i !== index) return q;
      const next = { ...q, ...patch };
      if (patch.type) next.options = choiceTypes.includes(patch.type) ? (q.options?.length ? q.options : ["", ""]) : [];
      return next;
    }));
  }
  function move(index: number, step: number) {
    const next = [...questions];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    change(next);
  }

  async function save() {
    const problem = problems(questions);
    if (problem) { setError(problem); return; }
    setBusy(true); setError(""); setMessage("");
    const body = { expected_version: job.version, questions: questions.map(q => ({ id: q.id, label: q.label.trim(), type: q.type,
      required: q.required, help_text: (q.help_text ?? "").trim(), options: choiceTypes.includes(q.type) ? (q.options ?? []).map(o => o.trim()) : [] })),
      standard_fields: standard };
    try {
      const response = await fetch(`/api/v1/rms/requisitions/${job.id}/application-questions`, { method: "PUT", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => String(d.msg ?? "").replace(/^Value error, /, "")).join(" ") : value.detail;
        throw new Error(typeof detail === "string" && detail ? detail : "We couldn't save the questions. Please try again.");
      }
      setDirty(false);
      setMessage("Saved. Candidates will see these fields and questions on the application link.");
      onSaved(value as Job);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="card" aria-labelledby={`questions-${job.id}`}>
    <div className="ch"><h3 id={`questions-${job.id}`} data-ui="section-title">Application questions</h3>
      <p>Everything candidates fill in on the public job link. Choose which fields to show and which are required for this job, and add your own fields. You can change them at any time; answers already submitted keep the wording the candidate saw.</p></div>
    <p className="sect" style={{ margin: "0 0 8px" }}>Fields on the application form</p>
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(245px, 1fr))", gap: 12, marginBottom: 18 }}>
      {LOCKED_FIELDS.map(([label, hint]) => <div key={label} style={fieldCard(true)}>
        <div style={cardHead}><b style={{ fontSize: 13 }}>{label}</b><span className="chip grey">Always</span></div>
        <small style={{ color: "var(--muted)" }}>{hint} · required</small>
      </div>)}
      {STANDARD_FIELDS.map(({ key, label, hint, ranking, hiddenByDefault }) => <div key={key} style={fieldCard(standard[key].show)}>
        <div style={cardHead}><b style={{ fontSize: 13 }}>{label}</b>{ranking && <span className="chip blue" title="Used in AI applicant ranking">AI</span>}</div>
        <small style={{ color: "var(--muted)" }}>{hint}{hiddenByDefault ? " · personal data, off by default" : ""}</small>
        <div style={{ display: "flex", gap: 16, marginTop: 10, fontSize: 12.5 }}>
          <label style={{ display: "flex", gap: 6, alignItems: "center" }}><input type="checkbox" className="chk" aria-label={`Show ${label}`} disabled={!editable} checked={standard[key].show} onChange={e => setField(key, { show: e.target.checked })} />Show</label>
          <label style={{ display: "flex", gap: 6, alignItems: "center", opacity: standard[key].show ? 1 : .5 }}><input type="checkbox" className="chk" aria-label={`${label} required`} disabled={!editable || !standard[key].show} checked={standard[key].required} onChange={e => setField(key, { required: e.target.checked })} />Required</label>
        </div>
      </div>)}
      {editable && <button data-ui="button" type="button" disabled={questions.length >= 25} onClick={addQuestion}
        style={{ ...fieldCard(true), gridColumn: "1 / -1", border: "1.5px dashed rgba(124,58,237,.45)", color: "var(--violet, #7c3aed)", fontWeight: 600, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 48 }}>+ Add your own field</button>}
    </div>
    <p className="sect" style={{ margin: "0 0 8px" }}>Your own fields for this job</p>
    {!questions.length && <div className="empty"><HvIcon name="help" />No extra fields yet. {editable ? "Use “+ Add your own field”, for example “Are you willing to relocate?” or “Nursing council registration number”." : ""}</div>}
    <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
      {questions.map((q, index) => <li key={q.id} className="qcard">
        <fieldset disabled={!editable} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 10 }}>
            <span className="qn">{index + 1}</span>
            <b style={{ flex: 1, minWidth: 160 }}>{q.label || "New question"}{q.required && <span style={{ color: "var(--red)" }}> *</span>}</b>
            <button data-ui="button" type="button" className="btn sm" disabled={index === 0} onClick={() => move(index, -1)}>↑ Up</button>
            <button data-ui="button" type="button" className="btn sm" disabled={index === questions.length - 1} onClick={() => move(index, 1)}>↓ Down</button>
            <button data-ui="button" type="button" className="btn sm no" onClick={() => change(questions.filter((_, i) => i !== index))}>Remove question</button>
          </div>
          <div className="form three">
            <div className="f"><label htmlFor={`q-${q.id}-label`}>Question <i>*</i></label><input id={`q-${q.id}-label`} data-ui="field" required maxLength={300} value={q.label} onChange={e => update(index, { label: e.target.value })} className="input" placeholder="e.g. What is your notice period?" /></div>
            <div className="f"><label htmlFor={`q-${q.id}-type`}>Answer type</label><select id={`q-${q.id}-type`} data-ui="field" value={q.type} onChange={e => update(index, { type: e.target.value as QuestionType })} className="input">
              {Object.entries(questionTypes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></div>
            <div className="f"><label htmlFor={`q-${q.id}-help`}>Help text (optional)</label><input id={`q-${q.id}-help`} data-ui="field" maxLength={300} value={q.help_text ?? ""} onChange={e => update(index, { help_text: e.target.value })} className="input" placeholder="Shown under the question" /></div>
          </div>
          {choiceTypes.includes(q.type) && <div className="opts"><span style={{ fontSize: 12, fontWeight: 600 }}>Choices</span>
            {(q.options ?? []).map((option, optionIndex) => <div key={optionIndex} className="o">
              <input data-ui="field" aria-label={`Question ${index + 1} choice ${optionIndex + 1}`} maxLength={200} value={option} className="input" placeholder={`Choice ${optionIndex + 1}`} style={{ flex: 1, height: 34 }}
                onChange={e => update(index, { options: (q.options ?? []).map((o, i) => i === optionIndex ? e.target.value : o) })} />
              <button data-ui="button" type="button" className="btn sm" disabled={(q.options ?? []).length <= 2}
                onClick={() => update(index, { options: (q.options ?? []).filter((_, i) => i !== optionIndex) })}>Remove</button>
            </div>)}
            <button data-ui="button" type="button" className="btn sm" style={{ alignSelf: "flex-start" }} disabled={(q.options ?? []).length >= 50} onClick={() => update(index, { options: [...(q.options ?? []), ""] })}>+ Add choice</button>
          </div>}
          <label style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 10, fontSize: 12.5 }}><input data-ui="field" type="checkbox" className="chk" checked={q.required} onChange={e => update(index, { required: e.target.checked })} /> Answer required</label>
        </fieldset>
      </li>)}
    </ol>
    {editable && <div style={{ display: "flex", gap: 8, marginTop: 14, flexWrap: "wrap", alignItems: "center" }}>
      <button data-ui="button" type="button" className="btn sm" disabled={questions.length >= 25}
        onClick={addQuestion}>+ Add your own field</button>
      <button data-ui="button" type="button" className="btn sm" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Preview as candidate"}</button>
      {dirty && <span style={{ fontSize: 11.5, color: "var(--amber)", fontWeight: 600 }}>You have unsaved changes.</span>}
      <span style={{ flex: 1 }} />
      <button data-ui="button" data-variant="primary" type="button" className="btn sm primary" disabled={busy || !dirty} onClick={() => void save()}>{busy ? "Saving…" : "Save"}</button>
    </div>}
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
    {message && <div role="status" className="info green" style={{ marginTop: 12 }}><HvIcon name="check" />{message}</div>}
    {preview && <fieldset disabled className="preview"><legend>What candidates see</legend>
      <div className="form" style={{ marginBottom: questions.length ? 14 : 0 }}>
        {["Full name", "Email address", "Phone number", "Resume"].map(label => <div key={label} className="f"><label>{label} <i>*</i></label><input className="input" /></div>)}
        <StandardFieldInputs settings={standard} />
      </div>
      {!!questions.length && <><p className="sect" style={{ margin: "0 0 8px" }}>A few questions from the hiring team</p>
        <div className="col" style={{ gap: 14 }}>{questions.map(q => <QuestionField key={q.id} question={q} />)}</div></>}
    </fieldset>}
  </section>;
}

/** One question as rendered on the public application form; answers post as q_<id>. */
export function QuestionField({ question: q }: { question: ApplicationQuestion }) {
  const name = `q_${q.id}`;
  const field = "mt-2 block w-full rounded-lg border border-slate-300 bg-white p-3";
  const label = <>{q.label || "Untitled question"}{q.required && <span className="text-red-600"> *</span>}</>;
  const help = q.help_text ? <span className="mt-1 block text-sm text-slate-500">{q.help_text}</span> : null;
  if (q.type === "yes_no" || q.type === "single_choice" || q.type === "multiple_choice") {
    const options = q.type === "yes_no" ? ["Yes", "No"] : q.options ?? [];
    const kind = q.type === "multiple_choice" ? "checkbox" : "radio";
    return <fieldset className="space-y-2"><legend className="font-medium">{label}</legend>{help}
      <div className="flex flex-wrap gap-x-5 gap-y-2">{options.map((option, i) => <label key={i} className="flex items-center gap-2">
        <input data-ui="field" type={kind} name={name} value={option} required={q.required && kind === "radio"} /> {option}</label>)}</div>
    </fieldset>;
  }
  return <label className="block font-medium">{label}{help}
    {q.type === "long_text" ? <textarea data-ui="field" name={name} required={q.required} maxLength={5000} rows={4} className={`${field} font-normal`} />
      : <input data-ui="field" name={name} required={q.required} className={`${field} font-normal`}
        type={q.type === "number" ? "number" : q.type === "date" ? "date" : "text"} step={q.type === "number" ? "any" : undefined}
        maxLength={q.type === "short_text" ? 500 : undefined} />}
  </label>;
}

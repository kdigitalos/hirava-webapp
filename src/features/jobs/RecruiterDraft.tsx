"use client";

import { QuestionHistory } from "./QuestionHistory";
import { useRef, useState } from "react";

import { AssistantProgress } from "../ai/Assistant";
import { HvIcon } from "@/features/hv/HvIcon";
import s from "./draft.module.css";

type Draft = { sections: { title: string; text: string; source_ids: string[] }[];
  repeat_check?: { saved_versions_checked: number; possible_repeats: string[] }; limitations: string[]; sources: Record<string, string> };
const labels = { "job-description": "AI job description draft", questions: "Interview question draft", "feedback-summary": "Interview feedback summary" };
const subtitles = {
  "job-description": "Turn your brief into a clear job description, then review and apply it.",
  questions: "Questions tailored to this job and candidate. Review before the interview.",
  "feedback-summary": "Reviewer feedback from every round, brought together with the original statements.",
};
const ROUNDS = ["Initial", "Technical", "Final"] as const;
type Kind = keyof typeof labels;
type Round = (typeof ROUNDS)[number];

// Minimal layout in the prototype language: settings rail on the left, the draft as a clean numbered list on the right.
export function RecruiterDraft({ kind, candidateId, interviewId, initialRound = "Technical", onUseDraft }: { kind: Kind; candidateId?: number; interviewId?: number; initialRound?: Round; onUseDraft?: (text: string) => void }) {
  const [editingPreview, setEditingPreview] = useState(false);
  const [editedText, setEditedText] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [brief, setBrief] = useState("");
  const [tone, setTone] = useState("Professional");
  const [round, setRound] = useState<Round>(initialRound);
  const [resultRound, setResultRound] = useState<Round>(initialRound);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const [result, setResult] = useState<Draft | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  async function run() {
    if (active.current) return;
    active.current = true; setBusy(true); setError(""); setNotice(""); setEditedText(null); setEditingPreview(false);
    try {
      const path = kind === "job-description" ? kind : `candidates/${candidateId}/${kind}`;
      const response = await fetch(`/api/recruiter-ai/${path}`, { method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, brief, tone, round, interview_id: kind === "questions" ? interviewId : undefined, allow_provider_processing: confirmed }) });
      const data = await response.json();
      if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Unable to generate a draft.");
      setResult(data); setResultRound(round);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to generate a draft."); }
    finally { active.current = false; setBusy(false); }
  }
  const generatedText = result?.sections.map(section => `${section.title}\n${section.text}`).join("\n\n") || "";
  const text = editedText ?? generatedText;
  const status = busy ? <span className="chip amber">Generating…</span> : result ? <span className="chip green">Ready for review</span> : <span className="chip grey">Not generated</span>;
  const noun = kind === "questions" ? "questions" : "draft";
  const disabled = busy || !confirmed || (kind === "job-description" && (!title.trim() || brief.trim().length < 20));

  return <section className="card">
    <div className={s.head}>
      <span className={s.mark} aria-hidden="true"><HvIcon name="spark" /></span>
      <div className={s.headText}><h3>{labels[kind]}</h3><p>{subtitles[kind]}</p></div>
      {status}
    </div>

    <div className={s.layout}>
      <div className={s.rail}>
        <fieldset disabled={busy}>
          {kind === "job-description" ? <>
            <div className="f"><label htmlFor="draft-title">Job title</label><input id="draft-title" data-ui="field" className={`input ${s.field}`} maxLength={200} value={title} onChange={e => setTitle(e.target.value)} /></div>
            <div className="f"><label htmlFor="draft-brief">Role details and confirmed benefits</label><textarea id="draft-brief" data-ui="field" rows={4} maxLength={12000} value={brief} onChange={e => setBrief(e.target.value)} placeholder="Skills, responsibilities, experience, location and benefits you can confirm" /></div>
            <div className="f"><label htmlFor="draft-tone">Tone</label><select id="draft-tone" data-ui="field" className={`input ${s.field}`} value={tone} onChange={e => setTone(e.target.value)}><option>Professional</option><option>Conversational</option></select></div>
          </> : kind === "questions" ? <>
            <div>
              <span className={s.label} id="draft-round">Interview round</span>
              <div className={s.rounds} role="group" aria-labelledby="draft-round">
                {ROUNDS.map(r => <button key={r} type="button" aria-pressed={round === r} onClick={() => setRound(r)}>{r}</button>)}
              </div>
            </div>
            <p className={s.hint}>Uses the job description and the candidate’s saved skills, experience and education. Missing profile details mean less tailored questions.</p>
          </> : <p className={s.hint}>Summarizes saved interview feedback across all rounds for this application. Check the cited statements before deciding.</p>}
          <label className={s.consent}><input data-ui="field" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />I confirm these details may be processed for AI drafting.</label>
        </fieldset>
        <button data-ui="button" type="button" className={`btn primary ${s.go}`} disabled={disabled} onClick={() => void run()}>
          {result ? <HvIcon name="refresh" /> : <HvIcon name="spark" />}{busy ? "Generating…" : result ? "Generate again" : `Generate ${noun}`}
        </button>
        <p className={s.foot}>Each generation uses AI credits. Drafts stay until you leave or reload this page.</p>
      </div>

      <div className={s.preview} aria-live="polite">
        {busy && <AssistantProgress label="Creating your draft…" detail="Waiting for the AI response. It will appear here." />}
        {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
        {notice && <div role="status" className="info green"><HvIcon name="check" />{notice}</div>}
        {!busy && !result && !error && <div className={s.placeholder}><HvIcon name="spark" />{kind === "questions" ? "Pick a round and generate. Questions appear here with their sources." : "Your draft will appear here, with supporting sources."}</div>}
        {result && <>
          <div className={s.bar}>
            <span className={s.count}>{kind === "questions" ? `${result.sections.length} questions · ${resultRound} round` : `${result.sections.length} sections`}</span>
            <button data-ui="button" type="button" disabled={busy} className="btn sm" onClick={() => { if (editedText === null) setEditedText(generatedText); setEditingPreview(value => !value); }}><HvIcon name="edit" />{editingPreview ? "Done" : "Edit"}</button>
            <button data-ui="button" type="button" disabled={busy} className="btn sm" onClick={() => { void navigator.clipboard.writeText(text).then(() => setNotice("Draft copied."), () => setError("Copy failed. Select and copy the draft text manually.")); }}><HvIcon name="copy" />Copy</button>
            {kind === "job-description" && onUseDraft && <button data-ui="button" type="button" disabled={busy || !text.trim()} className="btn sm primary" onClick={() => { onUseDraft(text); setNotice("Draft inserted. Review the job description before saving."); }}>Apply to job description</button>}
            <button data-ui="button" type="button" disabled={busy} className="btn sm" onClick={() => { setResult(null); setEditedText(null); setNotice(""); setEditingPreview(false); }}><HvIcon name="trash" />Discard</button>
          </div>
          {editingPreview
            ? <div className="f"><label htmlFor="draft-text">Draft text</label><textarea id="draft-text" data-ui="field" rows={16} maxLength={20000} value={text} onChange={event => setEditedText(event.target.value)} /></div>
            : editedText !== null
              ? <><div className={s.edited}>{editedText}</div><p className={s.note}>Edited by you. The original draft and its sources are kept below.</p></>
              : null}
          {editedText === null ? <ol className={s.list}>
            {result.sections.map((section, index) => <li key={index} className={s.item}>
              <span className={s.n}>{index + 1}</span>
              <div>
                <h4>{section.title}</h4>
                <p>{section.text}</p>
                {!!section.source_ids.length && <details className={s.src}><summary>Source</summary>{section.source_ids.map(ref => <blockquote key={ref}>{result.sources[ref]}</blockquote>)}</details>}
              </div>
            </li>)}
          </ol> : <details className={s.src}><summary>Original draft and sources</summary><ol className={s.list}>
            {result.sections.map((section, index) => <li key={index} className={s.item}>
              <span className={s.n}>{index + 1}</span>
              <div>
                <h4>{section.title}</h4>
                <p>{section.text}</p>
                {!!section.source_ids.length && <details className={s.src}><summary>Source</summary>{section.source_ids.map(ref => <blockquote key={ref}>{result.sources[ref]}</blockquote>)}</details>}
              </div>
            </li>)}
          </ol></details>}
          {result.repeat_check && <p className={s.note}>Checked against {result.repeat_check.saved_versions_checked} saved versions. {result.repeat_check.possible_repeats.length ? `Possible repeats: ${result.repeat_check.possible_repeats.join(", ")}.` : "No close wording repeats found."} Topics can still overlap, so give it a quick read.</p>}
          {result.limitations.map((item, index) => <p className={s.warn} key={index}>{item}</p>)}
        </>}
      </div>
    </div>
    {kind === "questions" && interviewId && <QuestionHistory interviewId={interviewId} text={result ? text : ""} round={resultRound} busy={busy} />}
  </section>;
}

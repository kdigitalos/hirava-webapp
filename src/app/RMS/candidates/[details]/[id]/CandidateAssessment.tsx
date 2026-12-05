"use client";

import { useEffect, useRef, useState } from "react";

import { AssistantProgress } from "@/features/ai/Assistant";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

type Criterion = { id: string; description: string; jd_quote: string; weight: number };
type Rubric = { rubric_version: string; criteria: Criterion[]; mode?: string; reused?: boolean };
type Finding = { criterion_id: string; status: string; resume_quotes: string[]; explanation: string };
type Assessment = {
  id: string; status: string; stale: boolean; created_at: string; error: string | null;
  provider: string; model: string; rubric: Rubric;
  result: null | {
    jd_evidence_score: number | null; findings: Finding[]; limitations: string[];
    criteria: Criterion[]; created_at: string; workflow_version: string;
    candidate_summary?: { text: string; criterion_ids: string[] }[];
    document_extraction?: { method: string; ocr_pages: number[] };
    employment_history?: {
      as_of: string; notice: string; rejected_count: number; gap_analysis_complete: boolean;
      entries: { employer: string | null; role: string | null; start_date: string | null; end_date: string | null;
        duration_months: number | null; ongoing: boolean; resume_quotes: string[] }[];
      flags: { kind: string; message: string; entry_indices: number[] }[];
    } | null;
    profile_extraction?: {
      fields: { name: string; label: string; value: string; resume_quotes: string[] }[];
      filled_fields: string[]; preserved_fields: string[]; rejected_count: number;
    } | null;
  };
};
type Context = {
  job_description: string; job_title: string; can_run: boolean; unavailable_reason: string | null;
  provider: string; model: string; assessment: Assessment | null;
};
const labels: Record<string, string> = {
  queued: "Waiting to start", processing: "Reading resume and checking evidence…",
  needs_review: "Ready for human review", insufficient_evidence: "Insufficient evidence", failed: "Assessment failed",
  evidenced: "Evidence found", partially_evidenced: "Partial evidence", not_evidenced: "Not evidenced",
};

export default function CandidateAssessment({ candidateId, onProfileUpdated }: { candidateId: number; onProfileUpdated?: () => unknown }) {
  const [context, setContext] = useState<Context | null>(null);
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [rubric, setRubric] = useState<Rubric>({ rubric_version: "reviewed-v1", criteria: [] });
  const endpoint = `/api/candidate/${candidateId}/assessment`;

  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
        const body = await response.json();
        if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Unable to load assessment.");
        setContext(body);
        setError("");
        if (["queued", "processing"].includes(body.assessment?.status)) timer = setTimeout(load, 3000);
      } catch (err) {
        if (!controller.signal.aborted) setError(err instanceof Error ? err.message : "Unable to load assessment.");
      }
    }
    void load();
    return () => { controller.abort(); clearTimeout(timer); };
  }, [endpoint, revision]);

  const assessment = context?.assessment;
  const running = !!assessment && ["queued", "processing"].includes(assessment.status);
  const result = assessment?.result;
  const refreshedProfile = useRef<string | null>(null);
  useEffect(() => {
    if (assessment?.id && result?.profile_extraction?.filled_fields?.length && onProfileUpdated && refreshedProfile.current !== assessment.id) {
      refreshedProfile.current = assessment.id;
      onProfileUpdated();
    }
  }, [assessment?.id, result?.profile_extraction, onProfileUpdated]);

  function openEditor() {
    setRubric(assessment?.rubric.criteria?.length ? { rubric_version: "reviewed-v1", criteria: assessment.rubric.criteria } : { rubric_version: "reviewed-v1", criteria: [newCriterion()] });
    setConfirmed(false);
    setEditing(true);
  }
  function newCriterion(): Criterion {
    return { id: crypto.randomUUID(), description: "", jd_quote: "", weight: 1 };
  }
  function change(index: number, values: Partial<Criterion>) {
    setConfirmed(false);
    setRubric(previous => ({ ...previous, criteria: previous.criteria.map((item, i) => i === index ? { ...item, ...values } : item) }));
  }
  async function run(event?: React.FormEvent) {
    event?.preventDefault();
    if (!confirmed || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(endpoint, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editing ? { rubric_version: rubric.rubric_version, criteria: rubric.criteria, allow_provider_processing: confirmed } : { allow_provider_processing: confirmed }),
      });
      const body = await response.json();
      if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "Check every criterion, its quote and weight before trying again.");
      setEditing(false);
      setContext(previous => previous ? { ...previous, assessment: body } : previous);
      setRevision(value => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to start assessment.");
    } finally { setBusy(false); }
  }

  const statusTone = (status: string) => ({ needs_review: "green", evidenced: "green", insufficient_evidence: "amber", partially_evidenced: "amber", failed: "red", not_evidenced: "red" } as Record<string, string>)[status] ?? "";
  const muted = { fontSize: 11.5, color: "var(--muted)" };

  return <section className="col" aria-label="Candidate assessment">
    <div className="card">
      <div className="ch">
        <span className="sq"><HvIcon name="spark" /></span>
        <div><span className="eyebrow">Hirava AI · Recruiter assistant</span><h3>Candidate assessment</h3></div>
        <div className="r">
          {assessment && <span className={`chip ${statusTone(assessment.status)}`}>{labels[assessment.status] ?? assessment.status}</span>}
          <button data-ui="button" type="button" className="btn sm" onClick={() => setRevision(value => value + 1)}><HvIcon name="refresh" />Refresh results</button>
        </div>
      </div>
      <p style={{ fontSize: 12.5, color: "#475467" }}>AI extracts skills from the job description and checks the resume for evidence. You review the results and make the hiring decision.</p>
      <div className="col" style={{ gap: 12, marginTop: 14 }}>
        {busy && <AssistantProgress label="Submitting assessment" detail="Sending your assessment request. Please wait." />}
        {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
        {!context && !error && <AssistantProgress label="Loading assessment" detail="Retrieving the saved assessment for this application." />}
        {context?.unavailable_reason && <div className="info amber"><HvIcon name="alert" />{context.unavailable_reason}</div>}
        {context && !assessment && <div className="empty"><HvIcon name="spark" />Ready to review this application. Start an assessment to see resume evidence, a summary and profile details.</div>}
        {assessment && <div className="col" style={{ gap: 12 }} aria-live="polite">
          {running && <AssistantProgress key={assessment.id} label={assessment.status === "queued" ? "Assessment queued" : "Assessing resume evidence"} detail="Processing continues if you leave. Results appear when the assessment finishes." />}
          {assessment.stale && <div className="info amber"><HvIcon name="alert" />The candidate or job description has changed. The previous score is hidden; review the criteria and run a new assessment.</div>}
          {assessment.error && <div className="info red"><HvIcon name="alert" />{assessment.error}</div>}
          {result && <>
            <div className="mini">
              <div><b>{result.jd_evidence_score === null ? "—" : <CountUp value={result.jd_evidence_score} suffix="%" />}</b><small>JD evidence coverage</small></div>
              <div><b>{result.findings.filter(item => item.status === "evidenced").length}/{result.findings.length}</b><small>Criteria with evidence</small></div>
              <div><b><CountUp value={result.profile_extraction?.filled_fields.length ?? 0} /></b><small>Profile fields filled</small></div>
            </div>
            <p style={muted}>Evidence coverage is not a hiring suitability score. Missing evidence does not establish a missing skill.</p>
            {result.candidate_summary && <div style={{ border: "1px solid #f0edf7", borderRadius: 12, padding: "12px 14px", background: "#fff" }}>
              <b style={{ fontSize: 12.5 }}>Candidate summary</b>
              <p style={{ ...muted, marginTop: 4 }}>Based on the assessment findings. Review the supporting evidence before making a hiring decision.</p>
              <ol style={{ margin: "10px 0 0", paddingLeft: 18, fontSize: 12.5, color: "#475467", display: "flex", flexDirection: "column", gap: 10 }}>
                {result.candidate_summary.map((line, index) => <li key={index}>
                  <p>{line.text}</p>
                  {line.criterion_ids.length > 0 && <details className="exp" style={{ marginTop: 8 }}>
                    <summary>Review source findings</summary>
                    <div>{line.criterion_ids.map(id => {
                      const finding = result.findings.find(item => item.criterion_id === id);
                      const criterion = result.criteria.find(item => item.id === id);
                      return finding && <div key={id} style={{ marginTop: 6 }}>
                        <b>{criterion?.description ?? id}</b>
                        {finding.resume_quotes.length ? finding.resume_quotes.map((quote, i) => <div key={i} className="quote" style={{ whiteSpace: "pre-wrap" }}>{quote}</div>) : <p>No supporting resume passage was identified.</p>}
                      </div>;
                    })}</div>
                  </details>}
                </li>)}
              </ol>
            </div>}
            {result.employment_history && <details className="exp">
              <summary>Employment history review</summary>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p>{result.employment_history.notice}</p>
                <p style={muted}>Review defaults: gaps of at least 6 complete months; completed tenures under 6 calendar months. Timeline evaluated as of {result.employment_history.as_of}.</p>
                {!result.employment_history.entries.length && <p>No source-backed employment history was identified. This does not establish that the candidate has no experience.</p>}
                {result.employment_history.rejected_count > 0 && <p style={{ color: "var(--amber)" }}>Some employment details could not be verified against the resume and were excluded.</p>}
                {!!result.employment_history.entries.length && !result.employment_history.gap_analysis_complete && <p style={{ color: "var(--amber)" }}>Gap analysis is incomplete because some dates or source details need clarification.</p>}
                {!!result.employment_history.entries.length && !result.employment_history.flags.length && <p>No review flags under these defaults. This is not verification of the full employment history.</p>}
                {result.employment_history.flags.map((flag, index) => <div key={index} className="info amber"><HvIcon name="alert" /><div><p>{flag.message}</p><p style={{ fontSize: 11.5, marginTop: 4 }}>Related entries: {flag.entry_indices.map(i => i + 1).join(", ")}</p></div></div>)}
                {result.employment_history.entries.map((entry, index) => <details key={index} className="exp">
                  <summary>{index + 1}. {entry.employer || "Employer not stated"} — {entry.role || "Role not stated"}</summary>
                  <div>
                    <p>{entry.start_date || "Start date unknown"} to {entry.end_date || "End date unknown"}{entry.duration_months !== null ? ` · ${entry.duration_months} calendar months${entry.ongoing ? " (ongoing)" : ""}` : " · Duration unknown"}</p>
                    {entry.resume_quotes.map((quote, i) => <div key={i} className="quote" style={{ whiteSpace: "pre-wrap" }}>{quote}</div>)}
                  </div>
                </details>)}
              </div>
            </details>}
            {!!result.document_extraction?.ocr_pages.length && <div className="info amber"><HvIcon name="alert" />Local OCR read resume pages {result.document_extraction.ocr_pages.join(", ")}. Check extracted details against the original document, especially names and dates.</div>}
            {result.profile_extraction && <details className="exp">
              <summary>Resume profile details</summary>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <p>Blank fields were filled from the resume. Existing details were preserved. Review these values and use Edit above to correct the profile.</p>
                {!result.profile_extraction.fields.length && <p>No supported profile details were extracted.</p>}
                {!!result.profile_extraction.rejected_count && <p style={{ color: "var(--amber)" }}>Some extracted details could not be verified against the resume and were not saved.</p>}
                {result.profile_extraction.fields.map((field, index) => <details key={`${field.name}-${index}`} className="exp">
                  <summary>{field.label} — {result.profile_extraction?.filled_fields.includes(field.name) ? "Filled from resume · review needed" : "Not applied · existing or conflicting details"}</summary>
                  <div>
                    <p style={{ whiteSpace: "pre-wrap" }}>{field.value}</p>
                    {field.resume_quotes.map((quote, i) => <div key={i} className="quote" style={{ whiteSpace: "pre-wrap" }}>{quote}</div>)}
                  </div>
                </details>)}
              </div>
            </details>}

            {!!result.findings.length && <div>
              {result.findings.map(finding => {
                const criterion = result.criteria.find(item => item.id === finding.criterion_id);
                return <details key={finding.criterion_id} className="crit">
                  <summary><span><b>{criterion?.description ?? finding.criterion_id}</b></span><span className={`chip ${statusTone(finding.status)}`}>{labels[finding.status] ?? finding.status}</span></summary>
                  <div>
                    <p>{finding.explanation}</p>
                    {finding.resume_quotes.map((quote, i) => <div key={i} className="quote">“{quote}”</div>)}
                    <p style={muted}>Job evidence: “{criterion?.jd_quote}” · Weight: {criterion?.weight}</p>
                  </div>
                </details>;
              })}
            </div>}
            <p style={muted}>{assessment.rubric.rubric_version} · {new Date(result.created_at).toLocaleString()}</p>
            <details className="exp"><summary>Assessment limitations</summary><div><ul style={{ margin: 0, paddingLeft: 16 }}>{result.limitations.map(text => <li key={text}>{text}</li>)}</ul></div></details>
          </>}
        </div>}
        {result && assessment?.rubric.mode === "automatic" && <p style={{ fontSize: 12.5, color: "#475467" }}>Criteria were extracted automatically with equal weights{assessment.rubric.reused ? " and reused from this job’s previous assessment" : ""}. Expand the findings to review each requirement and its job-description quote.</p>}
      </div>
    </div>

    {!editing && context?.can_run && !running && <div className="card">
      <p style={{ fontSize: 12.5, color: "#475467" }}>No manual criteria entry is needed. Existing automatic criteria are reused for the same unchanged job.</p>
      <label style={{ display: "flex", gap: 8, fontSize: 12.5, color: "#475467", marginTop: 10 }}><input data-ui="field" type="checkbox" className="chk" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />I confirm this resume and job description may be processed for AI assessment.</label>
      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <button data-ui="button" type="button" disabled={!confirmed || busy} onClick={() => void run()} className="btn primary sm">{busy ? "Starting…" : assessment ? "Assess automatically / retry" : "Assess candidate"}</button>
        <button data-ui="button" type="button" disabled={busy} onClick={openEditor} className="btn sm">Customize criteria (optional)</button>
      </div>
    </div>}
    {editing && context && <form onSubmit={run} className="card">
      <p className="sect" style={{ marginBottom: 10 }}>Review assessment criteria</p>
      <details open className="exp">
        <summary>Job description — {context.job_title}</summary>
        <div><p style={{ maxHeight: 192, overflowY: "auto", whiteSpace: "pre-wrap" }}>{context.job_description}</p></div>
      </details>
      <p style={{ fontSize: 12.5, color: "#475467", marginTop: 12 }}>Add job-related requirements and copy an exact supporting quote from the description. Equal weights are appropriate unless your hiring policy specifies otherwise.</p>
      <div className="f" style={{ marginTop: 12, maxWidth: 260 }}><label htmlFor="rubric-version">Rubric version <i>*</i></label><input data-ui="field" id="rubric-version" className="input" required maxLength={100} value={rubric.rubric_version} onChange={e => { setConfirmed(false); setRubric({ ...rubric, rubric_version: e.target.value }); }} /></div>
      <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: "12px 0 0", display: "flex", flexDirection: "column", gap: 10 }}>
        {rubric.criteria.map((criterion, index) => <div key={criterion.id} className="form" style={{ border: "1px solid #f0edf7", borderRadius: 12, padding: 14, background: "#fff" }}>
          <div className="f full"><label htmlFor={`req-${criterion.id}`}>Requirement {index + 1}</label><textarea id={`req-${criterion.id}`} data-ui="field" required minLength={5} maxLength={1000} rows={2} value={criterion.description} onChange={e => change(index, { description: e.target.value })} style={{ minHeight: 60 }} /></div>
          <div className="f full"><label htmlFor={`quote-${criterion.id}`}>Exact quote from job description</label><textarea id={`quote-${criterion.id}`} data-ui="field" required minLength={5} maxLength={2000} rows={2} value={criterion.jd_quote} onChange={e => change(index, { jd_quote: e.target.value })} style={{ minHeight: 60 }} /></div>
          <div className="f"><label htmlFor={`weight-${criterion.id}`}>Weight</label><input id={`weight-${criterion.id}`} data-ui="field" className="input" type="number" required min={1} max={100} step={1} value={criterion.weight} onChange={e => change(index, { weight: Number(e.target.value) })} style={{ width: "100%" }} /></div>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "flex-end" }}><button data-ui="button" type="button" className="btn sm no" disabled={rubric.criteria.length === 1} onClick={() => { setConfirmed(false); setRubric({ ...rubric, criteria: rubric.criteria.filter((_, i) => i !== index) }); }}>Remove</button></div>
        </div>)}
        <button data-ui="button" type="button" className="btn sm" style={{ alignSelf: "flex-start" }} disabled={rubric.criteria.length >= 20} onClick={() => { setConfirmed(false); setRubric({ ...rubric, criteria: [...rubric.criteria, newCriterion()] }); }}>+ Add criterion</button>
      </fieldset>
      <label style={{ display: "flex", gap: 8, fontSize: 12.5, color: "#475467", marginTop: 12 }}><input data-ui="field" type="checkbox" className="chk" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} required />I have reviewed these criteria and confirm this resume and job description may be processed for AI assessment.</label>
      <div style={{ display: "flex", gap: 8, marginTop: 12, justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button data-ui="button" type="button" className="btn sm" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
        <button data-ui="button" type="submit" disabled={!confirmed || busy || !rubric.criteria.length} className="btn sm primary">{busy ? "Starting…" : "Run AI assessment"}</button>
      </div>
    </form>}
  </section>;
}

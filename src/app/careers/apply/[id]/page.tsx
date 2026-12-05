"use client";

import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { QuestionField, type ApplicationQuestion } from "@/features/jobs/ApplicationQuestions";
import { StandardFieldInputs, standardSettings } from "@/features/jobs/StandardFields";
import { HvIcon } from "@/features/hv/HvIcon";
import { CareersTop } from "../../CareersTop";

type Job = {
  id: string; title: string; description: string; company: string; location: string;
  ai_screening?: { provider: string; consent_token: string } | null;
  questions?: ApplicationQuestion[];
  standard_fields?: { key: string; show: boolean; required: boolean }[];
};


function ApplicationForm({ job, alias }: { job: Job; alias: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [statusLink, setStatusLink] = useState("");
  const [resumeName, setResumeName] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const data = new FormData(event.currentTarget);
    // The single application agreement includes the displayed AI processing notice.
    if (data.get("consent") === "on" && job.ai_screening) {
      data.set("ai_consent", job.ai_screening.consent_token);
    }
    try {
      // Browsers cannot require "at least one" ticked box, so required multiple-choice questions are checked here.
      const unanswered = (job.questions ?? []).find(q => q.required && q.type === "multiple_choice" && !data.getAll(`q_${q.id}`).length);
      if (unanswered) throw new Error(`Choose at least one option for “${unanswered.label}”.`);
      const resume = data.get("resume");
      if (!(resume instanceof File) || resume.size > 5 * 1024 * 1024) throw new Error("Choose a PDF, PNG or JPEG resume no larger than 5 MB.");
      const result = await fetch(`/api/v1/careers/jobs/${encodeURIComponent(alias)}/apply`, { method: "POST", body: data });
      const response = await result.json().catch(() => ({}));
      if (!result.ok) throw new Error(typeof response.detail === "string" ? response.detail : "We couldn't submit your application. Check your details and try again.");
      if (typeof response.status_path === "string") setStatusLink(`${window.location.origin}${response.status_path}`);
      setSubmitted(true);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }
  if (submitted) return <section className="card" role="status">
    <div className="info green"><HvIcon name="check" /><div>
      <p>Your application for {job.title} has been received.</p>
      {statusLink && <p style={{ marginTop: 6 }}>Save this private link to check your application status at any time: <a style={{ fontWeight: 600, textDecoration: "underline", wordBreak: "break-all" }} href={statusLink}>{statusLink}</a></p>}
    </div></div>
  </section>;
  return <form onSubmit={submit} className="col">
    <section className="card">
      <div className="ch"><h3>Apply for this job</h3><p>Share your details below. No account or sign-in is needed.</p></div>
      {error && <div role="alert" className="info red" style={{ marginBottom: 14 }}><HvIcon name="alert" />{error}</div>}
      <div className="form">
        <div className="f"><label htmlFor="apply-name">Full name <i>*</i></label><input data-ui="field" id="apply-name" className="input" name="name" required maxLength={200} minLength={2} /></div>
        <div className="f"><label htmlFor="apply-email">Email address <i>*</i></label><input data-ui="field" id="apply-email" className="input" name="email" type="email" required maxLength={320} autoComplete="email" /></div>
        <div className="f"><label htmlFor="apply-phone">Phone number <i>*</i></label><input data-ui="field" id="apply-phone" className="input" name="phone" type="tel" required maxLength={30} autoComplete="tel" placeholder="+91 98765 43210" /></div>
        <div className="f"><label htmlFor="apply-resume">Resume <i>*</i></label>
          <label className="file" style={{ padding: "6px 10px", position: "relative" }}>
            <span className="fi" style={{ width: 28, height: 28 }}><HvIcon name="upload" /></span>
            <div style={{ minWidth: 0 }}><b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{resumeName || "Choose file"}</b><small>PDF, PNG or JPEG</small></div>
            <input data-ui="field" id="apply-resume" name="resume" type="file" accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg" required aria-describedby="resume-help"
              onChange={e => setResumeName(e.currentTarget.files?.[0]?.name ?? "")} style={{ position: "absolute", inset: 0, opacity: 0, cursor: "pointer", width: "100%" }} />
          </label></div>
        <span id="resume-help" className="full" style={{ fontSize: 11.5, color: "var(--muted)", marginTop: -6 }}>PDF, PNG or JPEG, up to 5 MB. Photos are saved as a PDF. Use a clear, upright scan; avoid handwriting.</span>
        <StandardFieldInputs settings={standardSettings(job.standard_fields)} />
      </div>
    </section>
    {!!job.questions?.length && <section className="card">
      <div className="ch"><h3>A few questions from the hiring team</h3></div>
      <div className="col" style={{ gap: 14 }}>{job.questions.map(question => <QuestionField key={question.id} question={question} />)}</div>
    </section>}
    <section className="card">
      <label style={{ display: "flex", gap: 8, fontSize: 12.5, color: "#475467" }}><input data-ui="field" type="checkbox" className="chk" name="consent" required style={{ flex: "none", marginTop: 2 }} /><span>I agree to share my candidate profile with the hiring team for this application.{job.ai_screening && <> I also agree to my resume and this job description being processed for automatic AI screening. The hiring team reviews the results and makes the hiring decision.</>}</span></label>
      <button data-ui="button" data-variant="primary" disabled={busy} className="btn primary" style={{ marginTop: 14 }}>{busy ? "Submitting..." : "Submit application"}</button>
    </section>
  </form>;
}

function JobApplication({ id }: { id: string }) {
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch(`/api/v1/careers/jobs/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (!response.ok) throw new Error(response.status === 404 ? "This job is not available for applications. It may have closed or the link may be incorrect." : "We couldn't load this job. Please try again.");
        const details = await response.json();
        if (active) setJob(details);
      } catch (e) { if (active) setError((e as Error).message); }
      finally { if (active) setLoading(false); }
    })();
    return () => { active = false; };
  }, [id, retry]);
  // Markup and classes follow the approved prototype (new screens/apply.html).
  return <div className="hv" data-page="apply"><main>
    <CareersTop />
    {loading ? <div role="status" className="empty"><HvIcon name="clock" />Loading job details...</div> : error ? <div role="alert" className="info red" style={{ alignItems: "center", flexWrap: "wrap" }}><HvIcon name="alert" /><span style={{ flex: 1 }}>{error}</span><button data-ui="button" data-variant="primary" type="button" className="btn primary sm" onClick={() => { setLoading(true); setError(""); setJob(null); setRetry(value => value + 1); }}>Try again</button></div> : job && <>
      <section className="card"><span className="eyebrow">Job opportunity</span><h1 data-ui="title" style={{ fontSize: 26, letterSpacing: "-.6px", marginTop: 4 }}>{job.title}</h1>
        <p style={{ fontSize: 12.5, color: "var(--muted)", marginTop: 6 }}>{[job.company, job.location].filter(Boolean).join(" | ")}</p>
        <p className="sect" style={{ margin: "16px 0 8px" }}>About the role</p>
        <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, whiteSpace: "pre-wrap" }}>{job.description}</p></section>
      <ApplicationForm key={id} job={job} alias={id} />
    </>}
  </main></div>;
}

export default function CandidateApplication() {
  const { id } = useParams<{ id: string }>();
  return <JobApplication key={id} id={id} />;
}

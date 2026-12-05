"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

type Matches = {
  method: string; required_skills: string[]; notice: string; generated_at: string;
  scanned_profiles: number; profiles_without_skills: number; pool_truncated: boolean; matching_candidates: number;
  candidates: { candidate_id: number; source_job_id: number; name: string; matched_skills: string[];
    missing_skills: string[]; skill_evidence: string; updated_at: string | null; source_status: string }[];
};

export function CandidateRecommendations({ jobId, published }: { jobId: string; published: boolean }) {
  const [requested, setRequested] = useState(published);
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Matches | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(published);
  useEffect(() => {
    if (!requested) return;
    const controller = new AbortController();
    void (async () => {
      try {
        const response = await fetch(`/api/v1/rms/requisitions/${encodeURIComponent(jobId)}/recommendations`, { cache: "no-store", signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Unable to load matching candidates.");
        setResult(data);
      } catch (e) {
        if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Unable to load matching candidates.");
      } finally {
        if (!controller.signal.aborted) setBusy(false);
      }
    })();
    return () => controller.abort();
  }, [jobId, requested, revision]);
  function refresh() { setError(""); setResult(null); setBusy(true); setRequested(true); setRevision(value => value + 1); }
  // Prototype job-detail.html, "Candidate matches" tab: eyebrow, .mini metrics, one .match card per person.
  return <section className="card" aria-label="Matching existing candidates">
    <span className="eyebrow" style={{ color: "var(--purple)" }}>Hirava · Talent discovery</span>
    <div className="ch" style={{ marginTop: 4 }}><h3>Skill matching</h3>
      <p>Discover relevant people already in your talent pool. Matches use saved skills, without an AI model call.</p>
      <div className="r"><button data-ui="button" type="button" disabled={busy} onClick={refresh} className="btn sm primary">{busy ? "Checking profiles…" : requested ? "Refresh matches" : "Find matching candidates"}</button></div></div>
    <p style={{ fontSize: 12.5, color: "#475467", marginBottom: 12 }}>Find people from previous applications using saved skills. Publishing runs matching automatically. No one is contacted or added to this job.</p>
    {busy && <div className="info" role="status" style={{ marginBottom: 12 }}><HvIcon name="clock" /><span><b>Checking saved profiles</b> · Comparing job skills with existing candidate records.</span></div>}
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {result && <div className="col" style={{ gap: 10 }}>
      <div className="mini">
        <div><b>{result.matching_candidates}</b><small>Matching profiles</small></div>
        <div><b>{result.scanned_profiles}</b><small>Profiles checked</small></div>
        <div><b>{result.required_skills.length}</b><small>Job skills compared</small></div>
      </div>
      <p style={{ fontSize: 12.5, color: "#475467" }}>{result.notice}</p>
      {result.method === "description_skill_mentions" && <div className="info amber"><HvIcon name="alert" />Using recognized skill mentions in the job description. Add Required skills for more precise matching; unrecognized requirements are not evaluated.</div>}
      {!!result.required_skills.length && <p style={{ fontSize: 12.5 }}><b>Skills checked:</b> {result.required_skills.join(", ")}</p>}
      <p style={{ fontSize: 11.5, color: "var(--muted)" }}>Checked {result.scanned_profiles} previous application profiles; {result.profiles_without_skills} have no saved skills. Showing {result.candidates.length} of {result.matching_candidates} matches. Updated {new Date(result.generated_at).toLocaleString()}.</p>
      {result.pool_truncated && <div className="info amber"><HvIcon name="alert" />Only the 5,000 most recently updated profiles were checked.</div>}
      {!result.candidates.length && <div className="empty"><HvIcon name="users" />No matching saved profiles found. Unassessed resumes may need skill extraction first.</div>}
      <div>{result.candidates.map(candidate => {
        const found = candidate.matched_skills.length;
        const total = result.required_skills.length;
        return <article key={candidate.candidate_id} className="match">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><Link className="more" style={{ fontSize: 13.5 }} href={`/RMS/candidates/${candidate.source_job_id}/${candidate.candidate_id}`}>{candidate.name}</Link><span className={`chip ${total && found >= total ? "green" : "amber"}`}>{found}/{total} skills found</span></div>
          <p style={{ fontSize: 12, marginTop: 6 }}><b>Matched:</b> {candidate.matched_skills.join(", ")}</p>
          <p style={{ fontSize: 12, marginTop: 4 }}><b>Not found in saved skills:</b> {candidate.missing_skills.join(", ") || "None"}. Missing evidence does not mean a missing skill.</p>
          <details className="exp" style={{ marginTop: 8 }}><summary>Saved skill evidence</summary><div style={{ whiteSpace: "pre-wrap" }}>{candidate.skill_evidence}</div></details>
          <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>Previous job {candidate.source_job_id} · {candidate.source_status} · Profile updated {candidate.updated_at ? new Date(candidate.updated_at).toLocaleDateString() : "unknown"}</p>
        </article>;
      })}</div>
    </div>}
  </section>;
}

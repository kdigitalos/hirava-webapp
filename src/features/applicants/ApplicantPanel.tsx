"use client";

// Applicant match slide-over. Markup and classes follow the approved prototype (new screens/applicants.html, #match);
// the data, stage moves, tabs and links are unchanged.
import Link from "next/link";
import { useEffect, useState } from "react";
import ResumePreview from "@/features/documents/ResumePreview";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar, Ring, useGrow } from "@/features/hv/primitives";
import { initialsOf } from "@/lib/initials";

export type Chip = { skill: string; status: "matched" | "partial" | "missing" };
type Part = { key: string; label: string; score: number | null };
type Entry = { employer?: string; role?: string; start_date?: string; end_date?: string; ongoing?: boolean; duration_months?: number };
type Answer = { id: string; question: string; answer: string | string[] };
type Detail = {
  id: number; name: string; title: string; email: string; stage: string; score: number | null; label: string;
  breakdown: Part[]; skills: Chip[]; highlights: string[]; gaps: string[]; not_scored: string[]; ai_assessed: boolean;
  recommendation: { label: string; text: string; notice: string };
  facts: { phone: string; company: string; experience_years: number | null; experience_source: string | null; location: string;
    notice_days: number | null; current_ctc: number | null; expected_ctc: number | null; resume: string | null; education: unknown; work_experience: unknown };
  skills_text: string; answers: Answer[]; employment_history: { entries?: Entry[] } | null; ai_summary: { text: string }[];
};

export const WORKFLOW = ["Offered", "Hired"];
export function band(score: number | null) { return score == null ? "none" : score >= 80 ? "high" : score >= 60 ? "mid" : "low"; }
export function initials(name: string) { return initialsOf(name); }
export function lpa(value: number | null) { return value == null ? "" : value >= 100000 ? `₹${(value / 100000).toFixed(1).replace(/\.0$/, "")} LPA` : `₹${value.toLocaleString("en-IN")}`; }
/** Chip colour for a match band (prototype: green / amber / red). */
export const bandChip: Record<string, string> = { high: "green", mid: "amber", low: "red", none: "grey" };
/** Chip colour for a pipeline stage (prototype stc map). */
export const stageChip = (stage: string) => ({ Shortlisted: "green", Interviewed: "blue", Unassessed: "grey", "On hold": "amber", Rejected: "red", Selected: "teal", Offered: "", Hired: "green", Withdrawn: "grey" } as Record<string, string>)[stage] ?? "grey";
const text = (value: unknown) => typeof value === "string" ? value : Array.isArray(value) ? value.map(String).join("\n") : "";
const TAB_ON = { background: "#fff", boxShadow: "0 2px 6px #33265b14" };

export async function setStage(id: number, status: string) {
  const response = await fetch(`/api/candidate?id=${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "We couldn't update the stage. Please try again.");
}

/** Prototype progress track (.track > i) that grows to its width after mount. */
export function Track({ percent, className = "" }: { percent: number; className?: string }) {
  const width = useGrow(Math.max(0, Math.min(100, percent)));
  return <span className={`track ${className}`.trim()}><i style={{ width: `${width}%` }} /></span>;
}

export function ApplicantPanel({ alias, id, jobTitle, onClose, onChanged }: { alias: string; id: number; jobTitle: string; onClose: () => void; onChanged: () => void }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState("match");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const response = await fetch(`/api/v1/rms/jobs/${alias}/applicants/${id}`, { cache: "no-store" });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(typeof body.detail === "string" ? body.detail : "We couldn't load this applicant.");
        if (active) { setData(body); setError(""); }
      } catch (e) { if (active) setError((e as Error).message); }
    })();
    return () => { active = false; };
  }, [alias, id, reload]);

  async function move(status: string) {
    if (!data) return;
    setBusy(true); setMessage("");
    try {
      await setStage(id, status);
      setMessage(`Moved to ${status}.`); setReload(value => value + 1); onChanged();
    } catch (e) { setMessage((e as Error).message); }
    finally { setBusy(false); }
  }

  const close = <button data-ui="button" type="button" className="ibtn x" onClick={onClose} aria-label="Close applicant" title="Close applicant"><HvIcon name="x" /></button>;
  if (error) return <><div className="dh"><span className="sq"><HvIcon name="users" /></span><div><h3>Applicant details</h3></div>{close}</div>
    <div className="db"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div></>;
  if (!data) return <><div className="dh"><span className="sq"><HvIcon name="users" /></span><div><h3>Applicant details</h3></div>{close}</div>
    <div className="db"><div role="status" className="empty"><HvIcon name="clock" />Loading applicant…</div></div></>;
  const f = data.facts;
  const locked = WORKFLOW.includes(data.stage);
  const entries = data.employment_history?.entries ?? [];
  const profileHref = `/RMS/candidates/${alias}/${id}?jobTitle=${encodeURIComponent(jobTitle)}`;
  const facts = [
    f.experience_years != null && `${f.experience_years} yrs${f.experience_source === "resume" ? " (from resume)" : ""}`,
    f.location, f.current_ctc != null && `${lpa(f.current_ctc)} current`, f.expected_ctc != null && `${lpa(f.expected_ctc)} expected`,
    f.notice_days != null && `${f.notice_days} days notice`,
  ].filter(Boolean) as string[];
  return <>
    <div className="dh">
      <Avatar name={data.name} initials={initials(data.name)} size="lg" />
      <div style={{ minWidth: 0 }}><h3>{data.name}</h3><p>{[data.title, f.company].filter(Boolean).join(" · ") || data.email}</p></div>
      <div style={{ marginLeft: "auto", textAlign: "right" }}>
        <span className={`chip ${bandChip[band(data.score)]}`}>{data.score == null ? "Not scored" : `${data.score}% match`}</span>
        <small style={{ display: "block", fontSize: 11, color: "var(--muted)", fontWeight: 600, marginTop: 4 }}>{data.label}</small>
      </div>
      {close}
    </div>
    <div className="db" style={{ display: "grid", gridAutoRows: "max-content", gap: 14, alignContent: "start" }}>
      <div className="facts">{facts.map(fact => <span key={fact} className="tag">{fact}</span>)}<span className={`chip ${stageChip(data.stage)}`}>{data.stage}</span></div>
      {locked && <div className="info amber"><HvIcon name="lock" />This applicant has an offer in progress; use the offer workflow on the full profile to change the stage.</div>}
      {message && <div role="status" className="info">{message}</div>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-ui="button" type="button" className="btn sm" disabled={busy || locked} aria-pressed={data.stage === "Shortlisted"} onClick={() => void move("Shortlisted")}>★ Shortlist</button>
        <button data-ui="button" type="button" className="btn sm" disabled={busy || locked} aria-pressed={data.stage === "On hold"} onClick={() => void move("On hold")}>⏸ Hold</button>
        <button data-ui="button" type="button" className="btn sm no" disabled={busy || locked} aria-pressed={data.stage === "Rejected"} onClick={() => void move("Rejected")}>✕ Reject</button>
        {f.resume ? <ResumePreview url={f.resume} label="View resume" className="btn sm" /> : <button data-ui="button" type="button" className="btn sm" disabled><HvIcon name="file" />No resume</button>}
      </div>

      <div className="tabs" role="tablist" aria-label="Applicant sections">
        {[["match", "AI match"], ["resume", "Resume"], ["experience", "Experience"], ["education", "Education"], ["more", "More details"]].map(([key, label]) =>
          <button data-ui="button" type="button" key={key} role="tab" aria-selected={tab === key} className={tab === key ? "on" : ""} style={tab === key ? TAB_ON : undefined} onClick={() => setTab(key!)}>{label}</button>)}
      </div>

      {tab === "match" && <div className="ptab on">
        <div style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ textAlign: "center" }}>
            <Ring size={110} stroke={12} segments={data.score == null ? [] : [[data.score, "var(--ac,#7c3aed)"]]}><b>{data.score == null ? "–" : `${data.score}%`}</b><small>Match score</small></Ring>
          </div>
          <div style={{ flex: 1, minWidth: 220 }}>
            <p className="sect" style={{ margin: "0 0 10px" }}>Match breakdown</p>
            {data.breakdown.map(part => <div key={part.key} className="bd"><span>{part.label}</span><Track percent={part.score ?? 0} /><b style={part.score == null ? { color: "var(--muted-2)", fontWeight: 500 } : undefined}>{part.score == null ? "n/a" : `${part.score}%`}</b></div>)}
            {!!data.not_scored.length && <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 8 }}>n/a = not enough data ({data.not_scored.join(", ").toLowerCase()}); left out of the overall score.</p>}
          </div>
        </div>
        {!data.ai_assessed && <p style={{ fontSize: 11, color: "var(--muted)" }}>Job requirements are scored after an AI assessment. <Link className="more" href={profileHref}>Open the full profile</Link> to run one.</p>}
        <div><p className="sect" style={{ marginBottom: 8 }}>Skills match</p>
          {data.skills.length ? <div className="sk">{data.skills.map(chip => <span key={chip.skill} className={`chip ${chip.status === "matched" ? "m" : chip.status === "partial" ? "p" : "x"}`}>{chip.status === "matched" ? "✓" : chip.status === "partial" ? "!" : "✕"} {chip.skill}</span>)}</div>
            : <p style={{ fontSize: 12, color: "var(--muted)" }}>Add Required skills to the job to compare skills.</p>}
          <p style={{ fontSize: 11, color: "var(--muted)", marginTop: 6 }}>Matched · Partial · Missing</p></div>
        <div className="info green"><HvIcon name="check" /><div><b>Key highlights</b>{data.highlights.length ? <ul style={{ margin: "4px 0 0", paddingLeft: 16 }}>{data.highlights.map(h => <li key={h}>{h}</li>)}</ul> : <><br />None found yet.</>}</div></div>
        <div className="info amber"><HvIcon name="alert" /><div><b>Key gaps / risks</b>{data.gaps.length ? <ul style={{ margin: "4px 0 0", paddingLeft: 16 }}>{data.gaps.map(g => <li key={g}>{g}</li>)}</ul> : <><br />No gaps found.</>}</div></div>
        <div className="info"><HvIcon name="spark" /><div><b>✦ AI recommendation · {data.recommendation.label}</b><br />{data.recommendation.text}<small style={{ display: "block", marginTop: 6, opacity: .8 }}>{data.recommendation.notice}</small></div></div>
      </div>}

      {tab === "resume" && <div className="ptab on">
        <p className="sect">Resume</p>
        {f.resume ? <ResumePreview url={f.resume} label="Open resume" className="btn sm" /> : <div className="empty"><HvIcon name="file" />No resume on file.</div>}
        {data.skills_text && <><p className="sect">Skills listed</p><p style={{ whiteSpace: "pre-wrap", fontSize: 12.5, color: "#475467" }}>{data.skills_text}</p></>}
        {!!data.ai_summary.length && <><p className="sect">AI evidence summary</p><ul style={{ margin: 0, paddingLeft: 16, fontSize: 12.5, color: "#475467" }}>{data.ai_summary.map(s => <li key={s.text}>{s.text}</li>)}</ul></>}
      </div>}

      {tab === "experience" && <div className="ptab on">
        <p className="sect">Experience</p>
        {entries.length ? <div className="list">{entries.map((e, i) => <div key={i} className="li"><span className="sq"><HvIcon name="brief" /></span><div className="t"><b>{e.role || "Role not stated"}{e.employer ? ` · ${e.employer}` : ""}</b><small>{e.start_date || "?"} – {e.ongoing ? "Present" : e.end_date || "?"}</small></div></div>)}</div>
          : text(f.work_experience) ? <p style={{ whiteSpace: "pre-wrap", fontSize: 12.5, color: "#475467" }}>{text(f.work_experience)}</p> : <div className="empty"><HvIcon name="brief" />No work history yet. Run an AI assessment to read it from the resume.</div>}
      </div>}

      {tab === "education" && <div className="ptab on">
        <p className="sect">Education</p>
        {text(f.education) ? <div className="li"><span className="sq"><HvIcon name="star" /></span><div className="t" style={{ whiteSpace: "pre-wrap", fontSize: 12.5 }}>{text(f.education)}</div></div> : <div className="empty"><HvIcon name="star" />No education details yet.</div>}
      </div>}

      {tab === "more" && <div className="ptab on">
        <p className="sect">Contact and application</p>
        <div className="kv2" style={{ gridTemplateColumns: "1fr 1fr" }}><div><small>Email</small><b>{data.email || "Not provided"}</b></div><div><small>Phone</small><b>{f.phone || "Not provided"}</b></div>
          <div><small>Current CTC</small><b>{lpa(f.current_ctc) || "Not provided"}</b></div><div><small>Expected CTC</small><b>{lpa(f.expected_ctc) || "Not provided"}</b></div></div>
        {!!data.answers.length && <><p className="sect">Application answers</p><div className="kv2" style={{ gridTemplateColumns: "1fr" }}>{data.answers.map(a => <div key={a.id}><small>{a.question}</small><b>{Array.isArray(a.answer) ? a.answer.join(", ") || "Not answered" : a.answer || "Not answered"}</b></div>)}</div></>}
        <Link className="more" href={profileHref}>Open full profile <HvIcon name="chev" /></Link>
      </div>}
    </div>
  </>;
}

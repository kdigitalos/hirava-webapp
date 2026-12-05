"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { ScoreBadge } from "@/features/probation/ScoreRating";

type Recommendation = "CONFIRM" | "EXTEND" | "TERMINATE";
type Review = {
  id: string; title: string; date: string; reviewedBy: string | null;
  percent: number | null; performanceRating: number | null; ratingScale: number; attendanceRating: string | null;
  managerComments: string | null; hrComments: string | null; recommendation: Recommendation | null; recommendationReason: string | null;
};
type MyProbation = {
  name: string; role: string; reportingManager: string; probationStart: string; probationEnd: string;
  daysRemaining: number | "completed"; extended: boolean; overallPercent: number | null; guide: Recommendation | null;
  timeline: { id: string; label: string; date: string; state: "completed" | "current" | "upcoming" }[];
  reviews: Review[]; hrNotes: { date: string; note: string }[];
};

const RECOMMENDATION: Record<Recommendation, { label: string; style: string }> = {
  CONFIRM: { label: "Confirm", style: "chip green" },
  EXTEND: { label: "Extend probation", style: "chip amber" },
  TERMINATE: { label: "Terminate", style: "chip red" },
};
const GUIDE = [
  { range: "80% or above", outcome: "Confirmation", style: "info green" },
  { range: "65% – 79%", outcome: "Probation extension", style: "info amber" },
  { range: "Below 65%", outcome: "Termination", style: "info red" },
];

const MINI_ITEM = { display: "flex", flexDirection: "column-reverse" } as const;

function Comment({ text }: { text: string | null }) {
  return text ? <p style={{ whiteSpace: "pre-wrap", fontSize: 12.5, color: "#475467", minWidth: 200 }}>{text}</p> : <span style={{ color: "var(--muted-2)" }}>—</span>;
}

// Employee view of their own probation. Markup follows the approved prototype (new screens/probation.html).
export default function MyProbationPage() {
  const [data, setData] = useState<MyProbation | null | undefined>(undefined);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/probation-records/mine", { cache: "no-store" })
      .then(async response => {
        if (!response.ok) throw new Error("Your probation details could not be loaded.");
        return response.json() as Promise<MyProbation | null>;
      })
      .then(value => { if (active) setData(value); })
      .catch(e => { if (active) { setError((e as Error).message); setData(null); } });
    return () => { active = false; };
  }, []);

  if (data === undefined) return <div className="hv" data-page="probation"><p className="empty" role="status"><HvIcon name="clock" />Loading your probation…</p></div>;
  if (!data) return <div className="hv" data-page="probation">
    {error ? <p role="alert" className="info red"><HvIcon name="alert" />{error}</p>
      : <p className="empty"><HvIcon name="check" />You are not on probation. <Link href="/HRMS/Employee/my-profile" className="more">Back to my profile</Link></p>}
  </div>;

  const days = typeof data.daysRemaining === "number" ? data.daysRemaining : null;
  return <div className="hv" data-page="probation">
    <section className="card">
      <div className="detail-h">
        <Avatar name={data.name} size="lg" />
        <div style={{ minWidth: 0, flex: 1 }}>
          <small style={{ fontSize: 11, fontWeight: 700, letterSpacing: 1, textTransform: "uppercase", color: "#7b8295" }}>My probation</small>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-.4px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {data.name}
            <span className="chip amber dot">You are under {data.extended ? "an extended " : ""}probation</span>
          </h1>
        </div>
      </div>
      <dl className="mini" style={{ marginTop: 16 }}>
        <div style={MINI_ITEM}><dt><small>Role</small></dt><dd style={{ margin: 0 }}><b>{data.role}</b></dd></div>
        <div style={MINI_ITEM}><dt><small>Reporting manager</small></dt><dd style={{ margin: 0 }}><b>{data.reportingManager || "—"}</b></dd></div>
        <div style={MINI_ITEM}><dt><small>Probation period</small></dt><dd style={{ margin: 0 }}><b>{data.probationStart} – {data.probationEnd}</b></dd></div>
        <div style={MINI_ITEM}><dt><small>Time left</small></dt><dd style={{ margin: 0 }}><b>{days === null ? "—" : days < 0 ? "Ended — decision pending" : days === 0 ? "Ends today" : `${days} day${days === 1 ? "" : "s"}`}</b></dd></div>
      </dl>
      <div style={{ overflowX: "auto", marginTop: 18 }}>
        <ol className="tl" aria-label="Probation milestones" style={{ listStyle: "none", padding: 0, minWidth: 480 }}>
          {data.timeline.map(step => <li key={step.id} className={`stp${step.state === "completed" ? " done" : step.state === "current" ? " now" : ""}`} aria-current={step.state === "current" ? "step" : undefined}>
            <div className="dot">{step.state === "completed" ? <HvIcon name="check" /> : null}</div>
            <b>{step.label}</b>{step.date}
          </li>)}
        </ol>
      </div>
    </section>

    <section className="card flush">
      <div className="ch">
        <h3>Reviews during probation</h3>
        {data.overallPercent !== null && <div className="r" style={{ fontSize: 12.5, color: "var(--ink-2)" }}>Overall rating <b style={{ color: "var(--ink)" }}>{data.overallPercent}%</b>
          {data.guide && <span className={RECOMMENDATION[data.guide].style}>Guide: {RECOMMENDATION[data.guide].label}</span>}</div>}
      </div>
      {data.reviews.length === 0 ? <div style={{ padding: "0 20px 20px" }}><p className="empty"><HvIcon name="star" />No reviews yet. Your manager writes a mid review and a final review during your probation.</p></div> :
        <div className="tw" style={{ marginTop: 4 }}>
          <table>
            <thead><tr>
              <th>Performance rating</th>
              <th>Manager comments</th>
              <th>HR comments</th>
              <th>Recommendation</th>
            </tr></thead>
            <tbody>
              {data.reviews.map(review => <tr key={review.id} style={{ verticalAlign: "top" }}>
                <td style={{ verticalAlign: "top" }}>
                  <b style={{ display: "block", fontWeight: 600 }}>{review.title}</b>
                  <small style={{ color: "var(--muted)", fontSize: 11.5 }}>{review.date}{review.reviewedBy ? ` · ${review.reviewedBy}` : ""}</small>
                  {review.performanceRating ? <div style={{ marginTop: 8 }}><ScoreBadge rating={review.performanceRating} scale={review.ratingScale} /></div> : null}
                  {review.attendanceRating && <small style={{ display: "block", marginTop: 4, color: "var(--muted)", fontSize: 11.5 }}>Attendance: {review.attendanceRating}</small>}
                </td>
                <td style={{ verticalAlign: "top", whiteSpace: "normal" }}><Comment text={review.managerComments} /></td>
                <td style={{ verticalAlign: "top", whiteSpace: "normal" }}><Comment text={review.hrComments} /></td>
                <td style={{ verticalAlign: "top", whiteSpace: "normal" }}>{review.recommendation ? <span className={RECOMMENDATION[review.recommendation].style}>{RECOMMENDATION[review.recommendation].label}</span> : <span style={{ color: "var(--muted-2)" }}>—</span>}
                  {review.recommendationReason && <p style={{ marginTop: 8, fontSize: 12, color: "#475467", minWidth: 180 }}><b>Reason:</b> {review.recommendationReason}</p>}</td>
              </tr>)}
            </tbody>
          </table>
        </div>}
      {data.hrNotes.length > 0 && <div style={{ borderTop: "1px solid #f0eef6", padding: "14px 20px" }}>
        <h3 style={{ fontSize: 13, fontWeight: 700 }}>Notes from HR</h3>
        <div className="list" style={{ marginTop: 6 }}>{data.hrNotes.map((note, index) => <div key={index} className="li"><span className="sq" style={{ width: 30, height: 30 }}><HvIcon name="msg" /></span><div className="t"><b style={{ whiteSpace: "normal" }}>{note.note}</b><small>{note.date}</small></div></div>)}</div>
      </div>}
    </section>

    <section className="card">
      <div className="ch"><h3>How the outcome is decided</h3><p>Your reviews are averaged into an overall rating. HR makes the final decision using this guide and your manager&apos;s recommendation.</p></div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 10 }}>
        {GUIDE.map(item => <div key={item.range} className={item.style} style={{ flexDirection: "column", gap: 2 }}>
          <b style={{ fontSize: 17, letterSpacing: "-.03em" }}>{item.range}</b><span style={{ fontWeight: 600 }}>{item.outcome}</span>
        </div>)}
      </div>
    </section>
  </div>;
}

"use client";

import { useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { CareersTop } from "../careers/CareersTop";

type Status = { job_title: string; applied_on: string; candidate_name: string; status: string };
const steps = ["Under review", "Interviewing", "Final decision in progress", "Offer sent", "Hired"];

/** Public application tracker. The private token travels in the URL fragment, never in server logs. */
export default function ApplicationStatusPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const token = window.location.hash.slice(1);
    let active = true;
    if (!token) { queueMicrotask(() => { if (active) setError("Open the full status link you received after applying."); }); return () => { active = false; }; }
    fetch(`/api/v1/careers/offer-links/status/${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(response => { if (!response.ok) throw new Error("This status link is not valid. Please check the link you saved after applying."); return response.json(); })
      .then(value => { if (active) setStatus(value); })
      .catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const position = status ? steps.indexOf(status.status) : -1;
  // Markup and classes follow the approved public candidate pages (new screens/apply.html).
  return <div className="hv" data-page="apply"><main>
    <CareersTop />
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {!status && !error && <div role="status" className="empty"><HvIcon name="clock" />Loading your application…</div>}
    {status && <section className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div><span className="eyebrow">Application status</span><h1 style={{ fontSize: 26, letterSpacing: "-.6px", marginTop: 4 }}>{status.job_title}</h1>
        <p style={{ fontSize: 13, color: "#475467", marginTop: 6 }}>Hi {status.candidate_name}, you applied on {new Date(status.applied_on).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}.</p></div>
      <div className="info" role="status" style={{ fontSize: 15, fontWeight: 700, alignItems: "center" }}><HvIcon name="target" />{status.status}</div>
      {position >= 0 && <ol aria-label="Hiring steps" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(120px,1fr))", gap: 8 }}>{steps.map((step, index) =>
        <li key={step} style={{ display: "flex", flexDirection: "column", gap: 8, padding: "10px 12px", borderRadius: 12, border: `1px solid ${index <= position ? "var(--purple-line)" : "#f0edf7"}`, background: index <= position ? "var(--purple-soft)" : "#fff", fontSize: 12, fontWeight: 600, color: index <= position ? "var(--purple)" : "var(--muted)" }}>
          <span style={{ height: 6, borderRadius: 4, background: index <= position ? "var(--purple)" : "#ece8f6" }} />{step}</li>)}</ol>}
      {status.status === "Offer sent" && <p style={{ fontSize: 13, color: "#475467" }}>Check the offer link the hiring team shared with you to accept or decline.</p>}
      {status.status === "Not progressing" && <p style={{ fontSize: 13, color: "#475467" }}>Thank you for your interest. The team has decided not to move forward with this application. You are welcome to apply for other open positions.</p>}
    </section>}
  </main></div>;
}

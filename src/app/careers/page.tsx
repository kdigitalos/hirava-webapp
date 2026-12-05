"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { CareersTop } from "./CareersTop";

type Job = {
  id: string; alias: number | null; title: string; description: string; company_name?: string | null; location?: string | null;
  department?: string | null; work_mode?: string | null; job_type?: string | null; experience_years?: number | null;
};


function excerpt(text: string) {
  const plain = text.replace(/\s+/g, " ").trim();
  return plain.length > 220 ? `${plain.slice(0, 217)}…` : plain;
}

/** Public list of every published job, with search and filters, linking to each application form. */
export default function CareersPage() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [query, setQuery] = useState(""), [location, setLocation] = useState(""), [mode, setMode] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/v1/careers/jobs?limit=100", { cache: "no-store" })
      .then(response => { if (!response.ok) throw new Error("We couldn't load open positions. Please try again."); return response.json(); })
      .then((rows: Job[]) => { if (active) setJobs(rows.filter(job => job.alias !== null)); })
      .catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, [retry]);
  const options = (key: "location" | "work_mode") => [...new Set((jobs ?? []).map(job => job[key]).filter((value): value is string => !!value))].sort();
  const visible = useMemo(() => (jobs ?? []).filter(job => {
    const text = `${job.title} ${job.description} ${job.department ?? ""} ${job.company_name ?? ""}`.toLowerCase();
    return (!query.trim() || text.includes(query.trim().toLowerCase())) && (!location || job.location === location) && (!mode || job.work_mode === mode);
  }), [jobs, query, location, mode]);

  // Markup and classes follow the approved public candidate pages (new screens/apply.html).
  return <div className="hv" data-page="apply"><main>
    <CareersTop link={false} />
    <section className="card">
      <span className="eyebrow">Careers</span>
      <h1 data-ui="title" style={{ fontSize: 26, letterSpacing: "-.6px", marginTop: 4 }}>Open positions</h1>
      <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, marginTop: 8 }}>Find a role that fits you and apply in a few minutes. No account is needed.</p>
      <div className="form three" style={{ marginTop: 16, gridTemplateColumns: "minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)" }}>
        <div className="f"><label htmlFor="careers-search">Search</label><div className="in-ico"><HvIcon name="search" /><input id="careers-search" className="input" style={{ width: "100%" }} value={query} onChange={e => setQuery(e.target.value)} placeholder="Role, skill or team" /></div></div>
        <div className="f"><label htmlFor="careers-location">Location</label><select id="careers-location" className="input" value={location} onChange={e => setLocation(e.target.value)}><option value="">All locations</option>{options("location").map(value => <option key={value}>{value}</option>)}</select></div>
        <div className="f"><label htmlFor="careers-mode">Work mode</label><select id="careers-mode" className="input" value={mode} onChange={e => setMode(e.target.value)}><option value="">Any</option>{options("work_mode").map(value => <option key={value}>{value}</option>)}</select></div>
      </div>
    </section>
    {error ? <div role="alert" className="info red" style={{ alignItems: "center", flexWrap: "wrap" }}><HvIcon name="alert" /><span style={{ flex: 1 }}>{error}</span><button data-ui="button" data-variant="primary" type="button" className="btn primary sm" onClick={() => { setError(""); setJobs(null); setRetry(value => value + 1); }}>Try again</button></div>
      : jobs === null ? <div role="status" className="empty"><HvIcon name="clock" />Loading open positions…</div>
      : <>
        <p style={{ fontSize: 12, color: "var(--muted)", fontWeight: 600 }} aria-live="polite">{visible.length} open position{visible.length === 1 ? "" : "s"}</p>
        {!visible.length ? <div className="empty"><HvIcon name="brief" />{jobs.length ? "No positions match your search. Try different filters." : "There are no open positions right now. Please check back later."}</div>
          : <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 14 }}>{visible.map(job => <li key={job.id}>
            <article className="card lift">
              <span className="eyebrow">{[job.company_name, job.department, job.location].filter(Boolean).join(" · ")}</span>
              <h2 style={{ fontSize: 18, fontWeight: 700, letterSpacing: "-.3px", marginTop: 4 }}><Link href={`/careers/apply/${job.alias}`}>{job.title}</Link></h2>
              <div className="skills" style={{ marginTop: 10 }}>{[job.work_mode, job.job_type, job.experience_years != null ? `${job.experience_years}+ years` : null].filter(Boolean).map(tag =>
                <span key={String(tag)} className="chip">{tag}</span>)}</div>
              <p style={{ fontSize: 13, color: "#475467", lineHeight: 1.7, marginTop: 10 }}>{excerpt(job.description)}</p>
              <Link href={`/careers/apply/${job.alias}`} className="btn primary sm" style={{ marginTop: 14 }}>View and apply <HvIcon name="chev" /></Link>
            </article>
          </li>)}</ul>}
      </>}
  </main></div>;
}

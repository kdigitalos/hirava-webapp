"use client";

import React, { useEffect, useMemo, useState } from "react";
import PeriodSelect from "../rms-hv/PeriodSelect";
import { Bar } from "@/features/hv/primitives";
import { getDateRangeForPeriod } from "@/lib/date-utils";

type Job = { id: string; legacy_id?: number | null; created_at?: string; job_details?: { recruiter_id?: string | null } | null };
type Offer = { job_alias: number; status: string; hired_at?: string | null };
type Recruiter = { id: string; name: string };
type Row = { name: string; posted: number; hires: number };

const dateRangeOptions = [
  { label: "Today", value: "today" },
  { label: "Yesterday", value: "yesterday" },
  { label: "Weekly", value: "weekly" },
  { label: "Monthly", value: "monthly" },
  { label: "Yearly", value: "yearly" },
];

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
}

/** Every job the recruiter can see (the list API pages at 100). */
async function allJobs(): Promise<Job[]> {
  const jobs: Job[] = [];
  for (let offset = 0; offset < 1000; offset += 100) {
    const page = await getJson<Job[]>(`/api/v1/rms/requisitions?limit=100&offset=${offset}`);
    jobs.push(...page);
    if (page.length < 100) break;
  }
  return jobs;
}

/** Jobs posted and hires per recruiter, from real jobs and hired offers (an offer counts for the recruiter of its job). */
export default function RecruiterLeaderboardChart() {
  const [selectedPeriod, setSelectedPeriod] = useState<string>("today");
  const [data, setData] = useState<{ jobs: Job[]; offers: Offer[]; recruiters: Recruiter[] } | null>(null);
  const [error, setError] = useState("");
  const [hidden, setHidden] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([allJobs(), getJson<Offer[]>("/api/v1/rms/candidate-offers?status=hired"), getJson<Recruiter[]>("/api/v1/rms/recruiters")])
      .then(([jobs, offers, recruiters]) => { if (active) setData({ jobs, offers, recruiters }); })
      .catch((e) => { if (active) setError(e instanceof Error ? e.message : "Could not load recruiter figures."); });
    return () => { active = false; };
  }, []);

  const rows = useMemo<Row[]>(() => {
    if (!data) return [];
    const { startDate, endDate } = getDateRangeForPeriod(selectedPeriod);
    const inRange = (iso?: string | null) => {
      if (!iso) return false;
      const day = iso.slice(0, 10);
      return (startDate === "all" || day >= startDate) && day <= endDate;
    };
    const names = new Map(data.recruiters.map((r) => [r.id, r.name]));
    const recruiterOf = (job?: Job) => {
      const id = job?.job_details?.recruiter_id;
      return id ? names.get(id) ?? "Former recruiter" : "Unassigned";
    };
    const byAlias = new Map(data.jobs.filter((j) => j.legacy_id != null).map((j) => [j.legacy_id as number, j]));
    const totals = new Map<string, Row>();
    const bump = (name: string, key: "posted" | "hires") => {
      const row = totals.get(name) ?? { name, posted: 0, hires: 0 };
      row[key] += 1;
      totals.set(name, row);
    };
    data.jobs.filter((j) => inRange(j.created_at)).forEach((j) => bump(recruiterOf(j), "posted"));
    data.offers.filter((o) => o.status === "hired" && inRange(o.hired_at)).forEach((o) => bump(recruiterOf(byAlias.get(o.job_alias)), "hires"));
    return [...totals.values()].sort((a, b) => b.hires - a.hires || b.posted - a.posted).slice(0, 5);
  }, [data, selectedPeriod]);

  const max = Math.max(1, ...rows.flatMap((r) => [r.posted, r.hires]));
  const toggle = (name: string) => setHidden((cur) => (cur.includes(name) ? cur.filter((n) => n !== name) : [...cur, name]));

  return (
    <section className="card s6">
      <div className="ch">
        <h3>Recruited Leader Board</h3>
        <div className="r">
          <div className="ser-legend">
            {[["Jobs Posted", "var(--ac,#7c3aed)"], ["Successful Hires", "#a5b4fc"]].map(([name, colour]) => (
              <button key={name} type="button" aria-pressed={!hidden.includes(name!)} style={hidden.includes(name!) ? { opacity: 0.4 } : undefined} onClick={() => toggle(name!)}><i style={{ background: colour }} />{name}</button>
            ))}
          </div>
          <PeriodSelect label="Time Period" options={dateRangeOptions} value={selectedPeriod} onChange={setSelectedPeriod} />
        </div>
      </div>
      {error ? <div className="empty">{error}</div>
        : !data ? <div className="empty">Loading recruiter figures…</div>
        : !rows.length ? <div className="empty">No jobs posted or hires in this period.</div>
        : <div className="bars">
          {rows.map((r) => (
            <div key={r.name} className="bc">
              <div style={{ display: "flex", gap: 4, alignItems: "flex-end", height: "100%", width: "100%", justifyContent: "center" }}>
                {!hidden.includes("Jobs Posted") && <Bar style={{ maxWidth: 28 }} percent={(r.posted / max) * 85} title={`${r.name}: ${r.posted} jobs posted`} />}
                {!hidden.includes("Successful Hires") && <Bar className="bv b2" style={{ maxWidth: 28 }} percent={(r.hires / max) * 85} title={`${r.name}: ${r.hires} hires`} />}
              </div>
              <small>{r.name}</small>
            </div>
          ))}
        </div>}
    </section>
  );
}

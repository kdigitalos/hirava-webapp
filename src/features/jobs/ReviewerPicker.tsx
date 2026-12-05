"use client";
import { useEffect, useState } from "react";
import { panelRequest } from "./PanelFeedback";
import { initialsOf } from "@/lib/initials";
type Person = { id: string; name: string; email: string };
export function ReviewerPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const [people, setPeople] = useState<Person[]>([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    panelRequest("reviewers").then(result => { if (!cancelled) setPeople(result.data); })
      .catch(() => { if (!cancelled) setError("Unable to load interviewers. Refresh and try again."); });
    return () => { cancelled = true; };
  }, []);
  // Prototype style: a label like the other fields and selectable person tiles (theme accent when picked).
  return <fieldset className="m-0 min-w-0 border-0 p-0">
    <legend className="mb-2 p-0 text-[12px] font-semibold text-[#344054]">Interviewers{value.length ? <span className="ml-1.5 font-medium text-[var(--ac,#7c3aed)]">· {value.length} selected</span> : null}</legend>
    <div className="grid max-h-56 grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-2 overflow-auto">{people.map(person => {
      const on = value.includes(person.id);
      return <label key={person.id} className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 transition ${on ? "border-[var(--ac-line,#ddd6fe)] bg-[var(--ac-soft,#f5f3ff)]" : "border-[#ece9f4] bg-white hover:border-[#dcd8e8]"}`}>
        <input data-ui="field" type="checkbox" className="h-4 w-4 shrink-0 accent-[var(--ac,#7c3aed)]" checked={on} onChange={e => onChange(e.target.checked ? [...value, person.id] : value.filter(id => id !== person.id))} />
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,var(--ac-end,#5164f3),var(--ac,#7c3aed))] text-[11px] font-bold text-white" aria-hidden>{initialsOf(person.name)}</span>
        <span className="min-w-0"><span className="block truncate text-[13px] font-semibold text-[#172033]">{person.name}</span><span className="block truncate text-[11.5px] text-[#788195]">{person.email}</span></span>
      </label>;
    })}</div>
    {!people.length && !error && <p className="text-[12px] text-[#788195]">Loading interviewers…</p>}
    {error && <p role="alert" className="mt-2 text-[12px] text-[#b91c1c]">{error}</p>}
    <p className="mt-2 text-[11.5px] text-[#788195]">Selected interviewers receive a feedback task for this round.</p>
  </fieldset>;
}
export function feedbackDeadline(date: unknown, time: unknown) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return undefined;
  const scheduled = new Date(date);
  if (time instanceof Date && !Number.isNaN(time.getTime())) scheduled.setHours(time.getHours(), time.getMinutes(), 0, 0);
  const due = Math.max(scheduled.getTime(), Date.now()) + 24 * 60 * 60 * 1000;
  return new Date(due).toISOString();
}

export function interviewStart(date: unknown, time: unknown) {
  const day = date instanceof Date ? new Date(date) : typeof date === "string" ? new Date(date) : null;
  const clock = time instanceof Date ? time : typeof time === "string" ? new Date(time) : null;
  if (!day || Number.isNaN(day.getTime()) || !clock || Number.isNaN(clock.getTime())) return undefined;
  day.setHours(clock.getHours(), clock.getMinutes(), 0, 0);
  return day.toISOString();
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { CareersTop } from "../careers/CareersTop";

type Booking = { job_title: string | null; candidate_name: string; duration_minutes: number; meeting_platform: string; interview_type: string;
  note: string | null; status: string; available_slots: string[]; booked_start: string | null; expires_at: string };

const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

/** Public interview booking page. The private token travels in the URL fragment, so it never reaches server logs. */
export default function BookInterviewPage() {
  const [token, setToken] = useState<string | null>(null), [booking, setBooking] = useState<Booking | null>(null);
  const [chosen, setChosen] = useState(""), [error, setError] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => {
    const value = window.location.hash.slice(1);
    let active = true;
    queueMicrotask(() => { if (active) setToken(value); });
    if (!value) return () => { active = false; };
    fetch(`/api/v1/careers/interview-booking/${encodeURIComponent(value)}`, { cache: "no-store" })
      .then(async response => { if (!response.ok) throw new Error("This booking link is not valid. Please check the link you received."); return response.json(); })
      .then(data => { if (active) setBooking(data); }).catch(e => { if (active) setError((e as Error).message); });
    return () => { active = false; };
  }, []);
  const days = useMemo(() => {
    const groups = new Map<string, string[]>();
    for (const slot of booking?.available_slots ?? []) groups.set(dayLabel(slot), [...(groups.get(dayLabel(slot)) ?? []), slot]);
    return [...groups.entries()];
  }, [booking]);
  async function book() {
    if (!token || !chosen) return;
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/v1/careers/interview-booking/${encodeURIComponent(token)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ starts_at: chosen }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(typeof value.detail === "string" ? value.detail : "The interview could not be booked. Please try another time.");
      setBooking(b => b && { ...b, status: "booked", booked_start: value.booked_start });
    } catch (e) {
      setError((e as Error).message);
      const refreshed = await fetch(`/api/v1/careers/interview-booking/${encodeURIComponent(token)}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).catch(() => null);
      if (refreshed) { setBooking(refreshed); setChosen(""); }
    } finally { setBusy(false); }
  }
  // Markup and classes follow the approved public candidate pages (new screens/apply.html).
  return <div className="hv" data-page="apply"><main>
    <CareersTop link={false} />
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {token === "" && <div role="alert" className="info red"><HvIcon name="alert" />Open the full booking link you received.</div>}
    {!booking && !error && token !== "" && <div role="status" className="empty"><HvIcon name="clock" />Loading available times…</div>}
    {booking && <section className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div><span className="eyebrow">Interview{booking.job_title ? ` for ${booking.job_title}` : ""}</span>
        <h1 style={{ fontSize: 26, letterSpacing: "-.6px", marginTop: 4 }}>{booking.status === "booked" ? "You're booked" : "Choose your interview time"}</h1>
        <p style={{ fontSize: 13, color: "#475467", marginTop: 6 }}>Hi {booking.candidate_name || "there"}, {booking.status === "booked" ? "thank you. The hiring team has been told." : "pick a time that suits you. All times are India time (IST)."}</p></div>
      <div className="skills"><span className="tag" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><HvIcon name="clock" size={13} />{booking.duration_minutes} minutes</span>
        <span className="tag" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><HvIcon name="video" size={13} />{booking.interview_type} · {booking.meeting_platform}</span></div>
      {booking.note && <div className="info"><HvIcon name="msg" />{booking.note}</div>}
      {booking.status === "booked" && booking.booked_start ? <div className="info green" style={{ alignItems: "center" }}><HvIcon name="cal" size={26} /><div><p style={{ fontSize: 16, fontWeight: 700 }}>{dayLabel(booking.booked_start)}</p><p>{timeLabel(booking.booked_start)} IST</p>
        <p style={{ fontSize: 12, marginTop: 4 }}>The recruiter will send you the meeting details.</p></div></div>
        : booking.status !== "open" ? <div role="status" className="info amber"><HvIcon name="alert" />This booking link is no longer open. Please contact the recruiter for a new one.</div>
        : !days.length ? <div role="status" className="info amber"><HvIcon name="alert" />All offered times have been taken. Please contact the recruiter for new times.</div>
        : <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>{days.map(([label, slots]) => <div key={label}><p className="sect" style={{ marginBottom: 8 }}>{label}</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>{slots.map(slot => <button key={slot} type="button" aria-pressed={chosen === slot} onClick={() => setChosen(slot)}
            className={`btn sm ${chosen === slot ? "primary" : ""}`}>{timeLabel(slot)}</button>)}</div></div>)}
          <button type="button" disabled={!chosen || busy} onClick={() => void book()} className="btn primary" style={{ alignSelf: "flex-start" }}><HvIcon name="check" />{busy ? "Booking…" : chosen ? `Book ${timeLabel(chosen)}` : "Choose a time"}</button></div>}
    </section>}
  </main></div>;
}

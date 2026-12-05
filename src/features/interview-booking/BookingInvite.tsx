"use client";

import { useCallback, useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import { ReviewerPicker } from "@/features/jobs/ReviewerPicker";

type Invite = { id: string; status: string; slots: string[]; duration_minutes: number; booked_start: string | null; expires_at: string; booking_path?: string; round?: number };

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "2-digit", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });
const STATUS: Record<string, string> = { open: "blue", booked: "green", cancelled: "grey", expired: "amber" };

async function api<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/v1/rms/interview-invites${path}`, { method, cache: "no-store", headers: body ? { "Content-Type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
  const value = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => (d.msg ?? "").replace(/^Value error, /, "")).join("; ") : value.detail;
    throw new Error(typeof detail === "string" && detail ? detail : "The booking link could not be created.");
  }
  return value as T;
}

/** Candidate page: offer interview times through a private link the candidate books from. */
export function BookingInvite({ candidateId, stage, onBooked }: { candidateId: number; stage: string; onBooked?: () => void }) {
  const [invites, setInvites] = useState<Invite[] | null>(null), [creating, setCreating] = useState(false), [link, setLink] = useState("");
  const [reviewers, setReviewers] = useState<string[]>([]), [slots, setSlots] = useState<string[]>([""]), [duration, setDuration] = useState(45);
  const [platform, setPlatform] = useState("Google Meet"), [type, setType] = useState("Video"), [note, setNote] = useState("");
  const [error, setError] = useState(""), [busy, setBusy] = useState(false);
  const load = useCallback(() => api<Invite[]>(`?candidate_id=${candidateId}`), [candidateId]);
  useEffect(() => { let active = true; load().then(v => { if (active) setInvites(v); }).catch(() => { if (active) setInvites([]); }); return () => { active = false; }; }, [load]);
  const closed = ["Rejected", "Withdrawn", "Hired", "Offered"].includes(stage);
  async function create() {
    setBusy(true); setError("");
    try {
      const created = await api<Invite>("", "POST", { candidate_id: candidateId, interviewer_ids: reviewers, duration_minutes: duration, meeting_platform: platform,
        interview_type: type, note, slots: slots.filter(Boolean).map(local => new Date(`${local}:00+05:30`).toISOString()) });
      setLink(`${window.location.origin}${created.booking_path}`); setCreating(false); setInvites(await load()); onBooked?.();
    } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function cancel(id: string) {
    setBusy(true); setError("");
    try { await api(`/${id}/cancel`, "POST"); setLink(""); setInvites(await load()); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  const open = invites?.find(i => i.status === "open");
  return <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
    {link && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div className="info green"><HvIcon name="check" />Booking link ready. Send it to the candidate.</div>
      <div className="linkbox"><input readOnly value={link} aria-label="Booking link" className="input" onFocus={e => e.currentTarget.select()} />
        <button type="button" onClick={() => void navigator.clipboard?.writeText(link)} className="btn sm"><HvIcon name="copy" />Copy link</button></div>
      <small style={{ color: "var(--muted)", fontSize: 11 }}>The link is shown only once. It expires in 5 days.</small></div>}
    {!!invites?.length && <div>{invites.filter(i => i.status !== "open" || !link).slice(0, 3).map(i => <div key={i.id} className="inv">
      <span className={`chip ${STATUS[i.status] ?? STATUS.cancelled}`}>{i.status}</span>
      <span style={{ flex: 1 }}>{i.status === "booked" && i.booked_start ? `Booked for ${when(i.booked_start)}` : `${i.slots.length} time${i.slots.length === 1 ? "" : "s"} offered`}</span>
      {i.status === "open" && <button type="button" disabled={busy} onClick={() => void cancel(i.id)} className="btn sm no">Cancel</button>}</div>)}</div>}
    {!creating && !open && !closed && <button type="button" onClick={() => { setCreating(true); setLink(""); }} className="more" style={{ alignSelf: "flex-start" }}><HvIcon name="cal" />Let candidate pick a time <HvIcon name="chev" /></button>}
    {closed && !invites?.length && <div className="empty"><HvIcon name="lock" />Not available at the {stage} stage.</div>}
    {creating && <div className="form three" style={{ marginTop: 4 }}>
      <div className="f full"><ReviewerPicker value={reviewers} onChange={setReviewers} /></div>
      <div className="f full"><label>Times to offer (IST)</label>
        <div className="times">{slots.map((value, index) => <div key={index} className="row"><input type="datetime-local" aria-label={`Time ${index + 1}`} className="input" style={{ flex: 1 }} value={value} onChange={e => setSlots(s => s.map((v, i) => i === index ? e.target.value : v))} />
          {slots.length > 1 && <button type="button" aria-label="Remove time" onClick={() => setSlots(s => s.filter((_, i) => i !== index))} className="ibtn"><HvIcon name="x" /></button>}</div>)}</div>
        {slots.length < 12 && <button type="button" onClick={() => setSlots(s => [...s, ""])} className="btn sm" style={{ alignSelf: "flex-start", marginTop: 6 }}><HvIcon name="plus" />Add another time</button>}</div>
      <div className="f"><label htmlFor={`booking-minutes-${candidateId}`}>Minutes</label><input id={`booking-minutes-${candidateId}`} type="number" min={15} max={240} className="input" value={duration} onChange={e => setDuration(Number(e.target.value))} /></div>
      <div className="f"><label htmlFor={`booking-mode-${candidateId}`}>Mode</label><select id={`booking-mode-${candidateId}`} className="input" value={type} onChange={e => setType(e.target.value)}><option>Video</option><option>Phone</option><option>In person</option></select></div>
      <div className="f"><label htmlFor={`booking-platform-${candidateId}`}>Platform</label><input id={`booking-platform-${candidateId}`} className="input" maxLength={100} value={platform} onChange={e => setPlatform(e.target.value)} /></div>
      <div className="f full"><label htmlFor={`booking-note-${candidateId}`}>Message to the candidate (optional)</label><input id={`booking-note-${candidateId}`} className="input" maxLength={1000} value={note} onChange={e => setNote(e.target.value)} placeholder="For example, who they will meet" /></div>
      <div className="full" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button type="button" disabled={busy || !reviewers.length || !slots.some(Boolean) || duration < 15} onClick={() => void create()} className="btn sm primary">{busy ? "Creating…" : "Create booking link"}</button>
        <button type="button" onClick={() => setCreating(false)} className="btn sm">Cancel</button></div>
      <p className="full" style={{ fontSize: 11.5, color: "var(--muted)" }}>Only times when every interviewer is free are shown to the candidate. Emails are not sent yet, so copy the link to the candidate yourself.</p>
    </div>}
  </div>;
}

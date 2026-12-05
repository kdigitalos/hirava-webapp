"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { HvIcon } from "@/features/hv/HvIcon";

const formatTime = (value: string | null) => value ? new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", hour12: true,
}).format(new Date(value)) + " IST" : null;

/** Device location for geo-fenced attendance; null when unavailable or refused (the server decides if it is required). */
function currentLocation(): Promise<{ latitude: number; longitude: number; accuracy: number } | null> {
  if (typeof navigator === "undefined" || !navigator.geolocation) return Promise.resolve(null);
  // The geolocation timeout only starts once permission is answered; an unanswered prompt would
  // otherwise leave the button on "Saving…" forever, so attendance goes ahead without a location.
  return new Promise(resolve => {
    const fallback = setTimeout(() => resolve(null), 12000);
    navigator.geolocation.getCurrentPosition(
      position => { clearTimeout(fallback); resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: Math.round(position.coords.accuracy) }); },
      () => { clearTimeout(fallback); resolve(null); }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
  });
}

export function CheckInButton({ initialTime, initialCheckOutTime = null, disabled = false }: {
  initialTime: string | null; initialCheckOutTime?: string | null; disabled?: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [checkIn, setCheckIn] = useState(initialTime);
  const [checkOut, setCheckOut] = useState(initialCheckOutTime);
  const [error, setError] = useState("");
  async function punch() {
    if (disabled || loading || checkOut) return;
    setLoading(true); setError("");
    try {
      const current = await fetch("/api/attendance-today", { cache: "no-store" });
      const today = await current.json();
      if (!current.ok) throw new Error(typeof today.detail === "string" ? today.detail : "Couldn’t load today’s attendance.");
      // Another tab or a new calendar day may have changed the action.
      if (!!today.checkInTime !== !!checkIn || today.checkOutTime) {
        setCheckIn(today.checkInTime); setCheckOut(today.checkOutTime); router.refresh();
        return;
      }
      const location = await currentLocation();
      const response = await fetch("/api/attendance-records", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workDate: today.workDate, [checkIn ? "checkOut" : "checkIn"]: "now", ...(location ? { location } : {}) }),
      });
      const record = await response.json();
      if (!response.ok) throw new Error(typeof record.detail === "string" ? record.detail : "Couldn’t save attendance. Please try again.");
      setCheckIn(formatTime(record.checkIn)); setCheckOut(formatTime(record.checkOut));
      router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Couldn’t save attendance. Please try again."); }
    finally { setLoading(false); }
  }
  // Prototype classes (btn primary / info red); rendered inside the dashboard's `.hv` root.
  return <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
    <button className="btn primary" type="button" onClick={() => void punch()}
      disabled={loading || !!checkOut || disabled}
      style={{ width: "100%", justifyContent: "center", padding: "12px 16px" }}>
      <HvIcon name={checkOut ? "check" : "clock"} />
      {loading ? "Saving…" : checkOut ? "Completed for today" : checkIn ? "Check Out" : "Check In"}
    </button>
    <div aria-live="polite" style={{ textAlign: "center", fontSize: 11.5, color: "var(--muted)" }}>
      {disabled ? <p>Link your employee record to record attendance.</p> : <>
        <p>{checkIn ? `Checked in at ${checkIn}` : "Not checked in today · IST"}</p>
        {checkOut && <p>Checked out at {checkOut}</p>}
      </>}
    </div>
    {error && <div role="alert" className="info red"><HvIcon name="alert" />{error}</div>}
  </div>;
}

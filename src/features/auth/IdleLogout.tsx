"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SESSION_IDLE_SECONDS, SESSION_IDLE_WARNING_SECONDS } from "@/lib/session-timeout";

const ACTIVITY_KEY = "hirava:last-activity";
const SIGNED_OUT_KEY = "hirava:idle-signed-out";
const SIGNED_IN_AREA = /^\/(HRMS|RMS|platform|systems|interview-feedback|dashboard)(\/|$)/i;
const ACTIVITY_EVENTS = ["mousedown", "mousemove", "keydown", "wheel", "scroll", "touchstart"] as const;

// Storage can be unavailable (private mode, blocked site data); idle sign-out must still work.
function readNumber(key: string) {
  try { return Number(localStorage.getItem(key)) || 0; } catch { return 0; }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value); } catch { /* per-tab timer still applies */ }
}

/**
 * Signs the user out after 15 minutes without mouse, keyboard, scroll or touch activity in any
 * Hirava tab, with a two-minute warning. Background polling never counts as activity.
 */
export function IdleLogout() {
  const pathname = usePathname();
  const active = SIGNED_IN_AREA.test(pathname);
  const lastActivity = useRef(0);
  const signingOut = useRef(false);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [signedOutNotice, setSignedOutNotice] = useState(false);

  const markActive = useCallback(() => {
    const now = Date.now();
    // Throttle shared writes; mousemove fires constantly.
    if (now - lastActivity.current < 5_000) return;
    lastActivity.current = now;
    write(ACTIVITY_KEY, String(now));
    setSecondsLeft(null);
  }, []);

  const signOut = useCallback(() => {
    if (signingOut.current) return;
    signingOut.current = true;
    write(SIGNED_OUT_KEY, String(Date.now()));
    window.location.assign("/auth/logout");
  }, []);

  useEffect(() => {
    if (active) return;
    // Public pages (login, landing) explain why the user was signed out, once. Read after
    // hydration because the server cannot see browser storage.
    const timer = window.setTimeout(() => {
      if (readNumber(SIGNED_OUT_KEY) > Date.now() - 10 * 60_000) setSignedOutNotice(true);
      try { localStorage.removeItem(SIGNED_OUT_KEY); } catch { /* ignore */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [active]);

  useEffect(() => {
    if (!active) return;
    signingOut.current = false;
    lastActivity.current = 0;
    markActive();
    const onActivity = () => { if (!signingOut.current) markActive(); };
    ACTIVITY_EVENTS.forEach(name => window.addEventListener(name, onActivity, { passive: true, capture: true }));
    // Wall-clock checks survive sleep and background-tab timer throttling.
    const tick = () => {
      const last = Math.max(lastActivity.current, readNumber(ACTIVITY_KEY));
      const remaining = Math.ceil((last + SESSION_IDLE_SECONDS * 1000 - Date.now()) / 1000);
      if (remaining <= 0) { signOut(); return; }
      setSecondsLeft(remaining <= SESSION_IDLE_WARNING_SECONDS ? remaining : null);
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === SIGNED_OUT_KEY && event.newValue) signOut();
      if (event.key === ACTIVITY_KEY) tick();
    };
    window.addEventListener("storage", onStorage);
    document.addEventListener("visibilitychange", tick);
    const interval = window.setInterval(tick, 1_000);
    return () => {
      ACTIVITY_EVENTS.forEach(name => window.removeEventListener(name, onActivity, { capture: true }));
      window.removeEventListener("storage", onStorage);
      document.removeEventListener("visibilitychange", tick);
      window.clearInterval(interval);
    };
  }, [active, markActive, signOut]);

  if (!active) {
    if (!signedOutNotice) return null;
    return <div role="status" className="fixed inset-x-4 top-4 z-[1000] mx-auto max-w-md rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-lg">
      <div className="flex items-start justify-between gap-3">
        <p>You were signed out after {SESSION_IDLE_SECONDS / 60} minutes without activity. Sign in again to continue.</p>
        <button type="button" className="font-semibold underline" onClick={() => setSignedOutNotice(false)}>Dismiss</button>
      </div>
    </div>;
  }
  if (secondsLeft === null) return null;
  const minutes = Math.floor(secondsLeft / 60);
  const seconds = String(secondsLeft % 60).padStart(2, "0");
  return <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/40 px-4">
    <div role="alertdialog" aria-modal="true" aria-labelledby="idle-title" aria-describedby="idle-body" className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
      <h2 id="idle-title" className="text-lg font-semibold text-slate-900">Are you still there?</h2>
      <p id="idle-body" className="mt-2 text-sm text-slate-600">
        For your security, you will be signed out in <strong aria-live="polite">{minutes}:{seconds}</strong> because there has been no activity.
      </p>
      <div className="mt-5 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={signOut} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700">Sign out now</button>
        <button type="button" autoFocus onClick={() => { lastActivity.current = 0; markActive(); }} className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white">Stay signed in</button>
      </div>
    </div>
  </div>;
}

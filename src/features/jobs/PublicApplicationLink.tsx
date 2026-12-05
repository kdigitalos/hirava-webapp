"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

const subscribe = () => () => {};
const browserOrigin = () => window.location.origin;
const serverOrigin = () => "";

export function PublicApplicationLink({ jobId }: { jobId: number }) {
  const origin = useSyncExternalStore(subscribe, browserOrigin, serverOrigin);
  const url = `${origin}/careers/apply/${jobId}`;
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const local = origin && ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Application link copied.");
    } catch {
      input.current?.focus();
      input.current?.select();
      setMessage("Automatic copy is unavailable. The link is selected; press Ctrl+C or Command+C to copy it.");
    }
  }

  // Rendered as a segment of the job record's action strip (prototype job-detail.html: .strip > .seg, .linkbox).
  return <div className="seg">
    <h4><label htmlFor={`public-link-${jobId}`}>Public application link</label></h4>
    <div className="linkbox">
      <input id={`public-link-${jobId}`} data-ui="field" ref={input} readOnly value={url} onFocus={event => event.currentTarget.select()} className="input" />
      <button data-ui="button" data-variant="primary" type="button" className="btn sm" disabled={!origin} onClick={() => void copyLink()}><HvIcon name="copy" />Copy link</button>
      <a href={`/careers/apply/${jobId}`} target="_blank" rel="noopener noreferrer" className="btn sm">Open application page</a>
    </div>
    <p style={{ fontSize: 11.5, color: "var(--muted)", marginTop: 8 }}>Applicants can apply without signing in.{local ? " This localhost link works only on this computer." : ""}</p>
    {message && <p role="status" style={{ fontSize: 11.5, color: "var(--purple)", marginTop: 4, fontWeight: 600 }}>{message}</p>}
  </div>;
}

"use client";

import { useRef, useState } from "react";
import styles from "./ResumePreview.module.css";

export default function ResumePreview({ url, label = "Resume", className }: { url: string; label?: string; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const supported = /^\/api\/v1\/careers\/resumes\/[a-f0-9]{32}$/.test(url);
  if (!supported) return <a href={url} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>;
  const preview = `${url}?preview=true`;
  return <>
    <button data-ui="button" type="button" className={className || styles.trigger} onClick={() => { setOpen(true); dialog.current?.showModal(); }}>{label}</button>
    <dialog ref={dialog} className={styles.dialog} aria-label="Resume preview" onClose={() => setOpen(false)} onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      <header className={styles.header}><div><h2 data-ui="section-title">Resume preview</h2><p>Review the original uploaded PDF.</p></div><div className={styles.actions}><a href={url} className={styles.download}>Download</a><button data-ui="button" type="button" autoFocus onClick={() => dialog.current?.close()}>Close</button></div></header>
      {open && <iframe src={preview} title="Candidate resume PDF" className={styles.viewer} />}
      <footer className={styles.footer}>If the preview does not load, <a href={preview} target="_blank" rel="noopener noreferrer">open it in a new tab</a> or use Download.</footer>
    </dialog>
  </>;
}

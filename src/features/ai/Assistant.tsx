"use client";
import { type ReactNode } from "react";
import styles from "./Assistant.module.css";
export { styles as aiStyles };

export function AssistantIcon({ matching = false }: { matching?: boolean }) {
  return <span className={styles.icon} aria-hidden="true"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    {matching ? <><circle cx="9" cy="9" r="5" /><path d="m13 13 7 7M7 9h4M9 7v4" /></> : <><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" /><path d="M20 2v4M18 4h4" /></>}
  </svg></span>;
}
export function AssistantHeader({ title, action, matching = false }: { title: string; action?: ReactNode; matching?: boolean }) {
  return <div className={styles.header}><div className={styles.identity}><AssistantIcon matching={matching} /><div><div className={styles.eyebrow}>{matching ? "Hirava · Talent discovery" : "Hirava AI · Recruiter assistant"}</div><h3 className={styles.title}>{title}</h3></div></div>{action}</div>;
}
export function AssistantProgress({ label, detail }: { label: string; detail: string }) {
  return <div className={styles.progress} role="status">
    <div className={styles.activity} aria-hidden="true"><span /><span /><span /><span /></div>
    <div className={styles.progressCopy}><strong>{label}</strong><p>{detail}</p></div>
    <div className={styles.activityTrack} aria-hidden="true" />
  </div>;
}

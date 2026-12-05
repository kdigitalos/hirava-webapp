"use client";

import type { ReactNode } from "react";
import { useId, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import "./records.css";

export type RecordSection = { id: string; label: string; content: ReactNode };

export function RecordWorkspace({ title, subtitle, initials, backHref, backLabel, badges, actions, summary, aside, sections, initialSection }: {
  title: string; subtitle: string; initials: string; backHref: string; backLabel: string;
  badges?: ReactNode; actions?: ReactNode; summary?: ReactNode; aside?: ReactNode; sections: RecordSection[]; initialSection?: string;
}) {
  const [active, setActive] = useState(sections.some(section => section.id === initialSection) ? initialSection : sections[0]?.id);
  const uid = useId();
  return <div className="record-workspace">
    <Link className="record-back" href={backHref}><ArrowLeft size={14}/>{backLabel}</Link>
    <header className="record-hero">
      <div className="record-avatar" aria-hidden="true">{initials}</div>
      <div className="record-identity"><p className="record-eyebrow">{subtitle}</p><h1>{title}</h1><div className="record-badges">{badges}</div></div>
      <div className="record-actions">{actions}</div>
    </header>
    {summary && <div className="record-summary">{summary}</div>}
    {/* Side cards sit in a full-width strip above the tabs so no column is left half empty. */}
    {aside && <aside className="record-aside">{aside}</aside>}
    <div className="record-columns">
      <div className="record-main">
        <div className="record-tabs" role="tablist" aria-label="Record sections">
          {sections.map((section,index)=><button key={section.id} type="button" role="tab" id={`${uid}-tab-${section.id}`} aria-controls={`${uid}-panel-${section.id}`} aria-selected={active===section.id} tabIndex={active===section.id?0:-1} onClick={()=>setActive(section.id)} onKeyDown={event=>{
            let next=index;
            if(event.key==='ArrowRight') next=(index+1)%sections.length;
            else if(event.key==='ArrowLeft') next=(index+sections.length-1)%sections.length;
            else if(event.key==='Home') next=0;
            else if(event.key==='End') next=sections.length-1;
            else return;
            event.preventDefault();setActive(sections[next].id);document.getElementById(`${uid}-tab-${sections[next].id}`)?.focus();
          }}>{section.label}</button>)}
        </div>
        {sections.map(section=><section key={section.id} id={`${uid}-panel-${section.id}`} role="tabpanel" aria-labelledby={`${uid}-tab-${section.id}`} hidden={active!==section.id} tabIndex={0} className="record-panel">{section.content}</section>)}
      </div>
    </div>
  </div>;
}

export function RecordMetric({ label, children }: { label: string; children: ReactNode }) {
  return <div className="record-metric"><span>{label}</span><strong>{children}</strong></div>;
}

export function RecordCard({ title, caption, children }: { title: string; caption?: string; children: ReactNode }) {
  return <section className="record-card"><header><h2>{title}</h2>{caption && <p>{caption}</p>}</header>{children}</section>;
}

export function RecordLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link className="record-link" href={href}>{children}<ArrowUpRight size={15}/></Link>;
}

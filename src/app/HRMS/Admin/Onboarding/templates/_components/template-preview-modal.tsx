"use client";

import { useEffect } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";

export type TemplatePreviewStage = {
  /** e.g. "1 Pre boarding" → rendered as "Stage : 1 Pre boarding" */
  title: string;
  tasks: string[];
};

export type TemplatePreviewData = {
  id: string;
  title: string;
  /** Body copy under the title */
  description: string;
  duration: string;
  /** Shown as "Structure: **N**" */
  structureCount: number;
  /** Shown as "Tasks: **N**" */
  taskCount: number;
  complexityLabel: string;
  complexityClassName: string;
  /** "HR: …" line */
  hrLine: string;
  stages: TemplatePreviewStage[];
  /** Tag chips at bottom */
  tags: string[];
};

type Props = {
  open: boolean;
  data: TemplatePreviewData | null;
  onClose: () => void;
  onUseTemplate?: () => void;
  onCloneCustomize?: () => void;
};

export function TemplatePreviewModal({
  open,
  data,
  onClose,
  onUseTemplate,
  onCloneCustomize,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || !data) return null;

  return (
    <>
      <div className="scrim open" onClick={onClose} aria-hidden />
      <div
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby="template-preview-title"
        style={{ width: "min(768px, calc(100vw - 24px))" }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="dh">
          <span className="sq" aria-hidden><HvIcon name="settings2" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id="template-preview-title">{data.title}</h3>
            <p>{data.hrLine}</p>
          </div>
          <button type="button" className="ibtn" aria-label="More actions">
            <HvIcon name="more" />
          </button>
          <button type="button" className="ibtn" aria-label="Close preview" onClick={onClose}>
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db">
          <p style={{ fontSize: 13, lineHeight: 1.6, color: "var(--ink-2)", marginBottom: 14 }}>{data.description}</p>

          <div className="mini">
            <div><small>DURATION</small><b>{data.duration}</b></div>
            <div><small>COMPLEXITY</small><span className={data.complexityClassName} style={{ marginTop: 3 }}>{data.complexityLabel}</span></div>
            <div><small>STRUCTURE</small><b>{data.structureCount}</b></div>
            <div><small>TASKS</small><b>{data.taskCount}</b></div>
          </div>

          <div className={css.stages}>
            {data.stages.map((stage, si) => (
              <div key={si}>
                <b style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 600 }}>
                  <span className={css.stNo}>{si + 1}</span>
                  Stage : {stage.title}
                </b>
                <p className="eyebrow" style={{ marginTop: 8 }}>Tasks :</p>
                <ol>
                  {stage.tasks.map((t, ti) => (
                    <li key={ti}>{t}</li>
                  ))}
                </ol>
              </div>
            ))}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 16 }}>
            {data.tags.map((tag) => (
              <span key={tag} className="tag">{tag}</span>
            ))}
          </div>
        </div>

        <div className="df">
          <button
            type="button"
            className="btn"
            onClick={() => {
              onCloneCustomize?.();
              onClose();
            }}
          >
            <HvIcon name="copy" />
            Clone &amp; Customize
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              onUseTemplate?.();
              onClose();
            }}
          >
            Use Template
          </button>
        </div>
      </div>
    </>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";

import type { TemplatePreviewData } from "./template-preview-modal";

export type Complexity = "beginner" | "intermediate" | "advanced";

export type TemplateItem = {
  id: string;
  category: string;
  title: string;
  description: string;
  duration: string;
  complexity: Complexity;
  structure: string;
  creator: string;
  creatorDept: string;
  tags: readonly string[];
  previewDescription?: string;
  hrDisplay?: string;
  structureCount?: number;
  taskCount?: number;
  stagesPreview: { title: string; tasks: string[] }[];
  modalTags?: string[];
};

const complexityPreviewClass: Record<
  Complexity,
  { label: string; className: string }
> = {
  beginner: { label: "Beginner", className: "chip green" },
  intermediate: { label: "Intermediate", className: "chip amber" },
  advanced: { label: "Advanced", className: "chip red" },
};

export function parseStructureCounts(structure: string): {
  stages: number;
  tasks: number;
} {
  const m = structure.match(/(\d+)\s*stages?.*?(\d+)\s*tasks?/i);
  if (m) return { stages: Number(m[1]), tasks: Number(m[2]) };
  return { stages: 0, tasks: 0 };
}

export function templateToPreviewData(item: TemplateItem): TemplatePreviewData {
  const parsed = parseStructureCounts(item.structure);
  const stages = item.structureCount ?? parsed.stages;
  const tasks = item.taskCount ?? parsed.tasks;
  const cx = complexityPreviewClass[item.complexity];
  return {
    id: item.id,
    title: item.title,
    description: item.previewDescription ?? item.description,
    duration: item.duration,
    structureCount: stages,
    taskCount: tasks,
    complexityLabel: cx.label,
    complexityClassName: cx.className,
    hrLine: item.hrDisplay ?? `HR: ${item.creator}`,
    stages: item.stagesPreview.map((s) => ({ title: s.title, tasks: s.tasks })),
    tags: item.modalTags ?? item.tags.map((t) => t.toLowerCase()),
  };
}

function ComplexityBadge({ level }: { level: Complexity }) {
  const { label, className } = complexityPreviewClass[level];
  return <span className={className}>{label}</span>;
}

export function TemplateCard({
  item,
  onPreview,
  onUseTemplate,
  isFavorite = false,
  onToggleFavorite,
}: {
  item: TemplateItem;
  onPreview: (item: TemplateItem) => void;
  onUseTemplate?: (item: TemplateItem) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (item: TemplateItem) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    function onDocMouseDown(e: MouseEvent) {
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocMouseDown);
    return () => document.removeEventListener("mousedown", onDocMouseDown);
  }, [menuOpen]);

  return (
    <article className={`card lift ${css.tpl}`}>
      <div className={css.tplTop}>
        <span className="chip" style={{ textTransform: "capitalize", minWidth: 0 }}>
          <HvIcon name="settings2" />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{item.category}</span>
        </span>
        <div ref={menuWrapRef} style={{ position: "relative", flex: "none" }}>
          <button
            type="button"
            className="ibtn"
            style={onToggleFavorite ? undefined : { opacity: 0.4, cursor: "default" }}
            aria-expanded={menuOpen}
            aria-haspopup={onToggleFavorite ? "menu" : undefined}
            aria-label={`More options for ${item.title}`}
            disabled={!onToggleFavorite}
            onClick={() => {
              if (!onToggleFavorite) return;
              setMenuOpen((o) => !o);
            }}
          >
            <HvIcon name="more" />
          </button>
          {menuOpen && onToggleFavorite ? (
            <div role="menu" className={css.menu}>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onToggleFavorite(item);
                  setMenuOpen(false);
                }}
              >
                <span style={{ color: "#f59e0b" }}><HvIcon name="star" /></span>
                {isFavorite ? "Remove from favorites" : "Add to favorites"}
              </button>
            </div>
          ) : null}
        </div>
      </div>

      <h3 className={css.tplTitle}>{item.title}</h3>
      <p className={css.tplDesc}>{item.description}</p>

      <dl className="mini" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div style={{ minWidth: 0 }}>
          <dt><small>Duration</small></dt>
          <dd><b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.duration}</b></dd>
        </div>
        <div style={{ minWidth: 0 }}>
          <dt><small>Complexity</small></dt>
          <dd style={{ marginTop: 2 }}><ComplexityBadge level={item.complexity} /></dd>
        </div>
        <div style={{ minWidth: 0 }}>
          <dt><small>Structure</small></dt>
          <dd><b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={item.structure}>{item.structure}</b></dd>
        </div>
      </dl>

      <p className={css.tplBy}>
        <b>{item.creator}</b> · {item.creatorDept}
      </p>

      <div className={css.tags}>
        {item.tags.map((tag) => (
          <span key={tag} className="tag">{tag}</span>
        ))}
      </div>

      <div className={css.tplFt}>
        <button
          type="button"
          className="btn primary"
          style={{ flex: 2, justifyContent: "center" }}
          disabled={!onUseTemplate}
          onClick={() => onUseTemplate?.(item)}
        >
          Use Template
        </button>
        <button type="button" className="btn" style={{ flex: 1, justifyContent: "center" }} onClick={() => onPreview(item)}>
          <HvIcon name="eye" />
          Preview
        </button>
      </div>
    </article>
  );
}

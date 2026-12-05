"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import x from "../_components/exit.module.css";
import { PreviewTemplateModal } from "./_components/preview-template-modal";
import { UseTemplateModal } from "./_components/use-template-modal";

type Complexity = "Basic" | "Intermediate" | "Advanced";

interface Template {
  id: string;
  title: string;
  description: string;
  duration: string;
  complexity: Complexity;
  stages: number;
  tasks: number;
  author: string;
  department: string;
  tags: string[];
}

const COMPLEXITY_STYLES: Record<Complexity, string> = {
  Basic: "chip green",
  Intermediate: "chip amber",
  Advanced: "chip",
};

function TemplateCard({
  template,
  onUse,
  onPreview,
}: {
  template: Template;
  onUse: (t: Template) => void;
  onPreview: (t: Template) => void;
}) {
  return (
    <div className="card lift" style={{ display: "flex", flexDirection: "column", gap: 12, height: "100%" }}>
      <div className="ch" style={{ marginBottom: 0, flexWrap: "nowrap", alignItems: "flex-start" }}>
        <span className="sq"><HvIcon name="door" /></span>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h3>{template.title}</h3>
          <p style={{ marginTop: 4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{template.description}</p>
        </div>
        <button type="button" className="ibtn" aria-label="More options">
          <HvIcon name="more" />
        </button>
      </div>

      <div className="mini" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <div style={{ minWidth: 0 }}>
          <small>Duration</small>
          <b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{template.duration}</b>
        </div>
        <div style={{ minWidth: 0 }}>
          <small style={{ display: "block", marginBottom: 2 }}>Complexity</small>
          <span className={COMPLEXITY_STYLES[template.complexity]}>{template.complexity}</span>
        </div>
        <div style={{ minWidth: 0 }}>
          <small>Structure</small>
          <b style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            {template.stages} stages, {template.tasks} tasks
          </b>
        </div>
      </div>

      <div>
        <p style={{ fontSize: 12, color: "var(--muted)" }}>
          {template.author} · {template.department}
        </p>
        <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", gap: 6 }}>
          {template.tags.map((tag, i) => (
            <span key={`${template.id}-tag-${i}-${tag}`} className="tag">
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div style={{ marginTop: "auto", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, borderTop: "1px solid #f0edf7", paddingTop: 14 }}>
        <button type="button" className="btn primary" style={{ justifyContent: "center" }} onClick={() => onUse(template)}>
          Use Template
        </button>
        <button type="button" className="btn" style={{ justifyContent: "center" }} onClick={() => onPreview(template)}>
          <HvIcon name="eye" />
          Preview
        </button>
      </div>
    </div>
  );
}

export default function ExitManagementTemplatesPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Complexity | "All">("All");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [useTemplate, setUseTemplate] = useState<Template | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<Template | null>(null);

  const loadTemplates = useCallback(async () => {
    setLoadError(null);
    try {
      const res = await fetch("/api/exit-offboarding-templates", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Failed to load (${res.status})`);
      }
      const j = (await res.json()) as { templates: Template[] };
      setTemplates(Array.isArray(j.templates) ? j.templates : []);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load templates");
      setTemplates([]);
    }
  }, []);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const filtered = useMemo(() => {
    return templates.filter((t) => {
      const matchesSearch =
        t.title.toLowerCase().includes(search.toLowerCase()) ||
        t.description.toLowerCase().includes(search.toLowerCase()) ||
        t.tags.some((tag) => tag.toLowerCase().includes(search.toLowerCase()));
      const matchesFilter = filter === "All" || t.complexity === filter;
      return matchesSearch && matchesFilter;
    });
  }, [templates, search, filter]);

  const hasAnyTemplates = templates.length > 0;
  const emptyBecauseFilter = hasAnyTemplates && filtered.length === 0;

  return (
    <div className="hv" data-page="exit">
      <div className="ph">
        <div>
          <h1>Templates</h1>
          <p>Create and customize offboarding templates</p>
        </div>
        <div className="actions">
          <Link className="btn primary" href="/Admin/ExitManagement/templates/create">
            <HvIcon name="plus" />
            Create Template
          </Link>
        </div>
      </div>

      {loadError ? <div className="info amber"><HvIcon name="alert" />{loadError}</div> : null}

      <section className="card flush">
        <div className="toolbar">
          <div style={{ marginRight: 8 }}>
            <b style={{ display: "block", fontSize: 15 }}>Offboarding templates</b>
            <small style={{ color: "var(--muted)", fontSize: 12 }}>{filtered.length} of {templates.length}</small>
          </div>
          <div className="in-ico" style={{ flex: 1, maxWidth: 380 }}>
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              placeholder="Search templates..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: "100%" }}
            />
          </div>
          <div role="group" aria-label="Complexity" className={`tabs ${x.tabs}`} style={{ marginLeft: "auto" }}>
            {(["All", "Basic", "Intermediate", "Advanced"] as const).map((c) => (
              <button key={c} type="button" aria-pressed={filter === c} className={filter === c ? "on" : ""} onClick={() => setFilter(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      {!hasAnyTemplates && !loadError ? (
        <div className="empty" style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
          <span style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <HvIcon name="file" />
            <span>
              <b style={{ display: "block", color: "var(--ink)" }}>No templates yet</b>
              Create your first exit offboarding template. It will appear here for your team to use.
            </span>
          </span>
          <Link className="btn primary sm" href="/Admin/ExitManagement/templates/create">
            Create Template
          </Link>
        </div>
      ) : emptyBecauseFilter ? (
        <div className="empty"><HvIcon name="search" />No templates match your search or filters.</div>
      ) : (
        <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))" }}>
          {filtered.map((t) => (
            <TemplateCard
              key={t.id}
              template={t}
              onUse={setUseTemplate}
              onPreview={setPreviewTemplate}
            />
          ))}
        </div>
      )}

      <UseTemplateModal
        open={useTemplate != null}
        template={useTemplate}
        onClose={() => setUseTemplate(null)}
      />

      <PreviewTemplateModal
        open={previewTemplate != null}
        templateId={previewTemplate?.id ?? null}
        onClose={() => setPreviewTemplate(null)}
      />
    </div>
  );
}
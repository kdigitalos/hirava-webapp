"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";

import x from "../../_components/exit.module.css";

export type PreviewTemplateModalProps = {
  open: boolean;
  templateId: string | null;
  onClose: () => void;
};

type TaskOwner = "HR" | "IT" | "Manager" | "Finance";

type ApiTask = {
  id: string;
  title: string;
  owner: TaskOwner;
  dueLabel: string;
};

type ApiStage = {
  id: string;
  title: string;
  days: number;
  stageDescription: string;
  isDefault?: boolean;
  taskItems: ApiTask[];
};

type ApiTemplate = {
  id: string;
  name: string;
  description: string;
  roleLabel: string;
  departmentLabel: string;
  locationLabel: string;
  stageCount: number;
  taskCount: number;
  totalDays: number;
  stages: ApiStage[];
};

const OWNER_STYLES: Record<TaskOwner, string> = {
  HR: "chip",
  IT: "chip blue",
  Manager: "chip amber",
  Finance: "chip green",
};

export function PreviewTemplateModal({
  open,
  templateId,
  onClose,
}: PreviewTemplateModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tpl, setTpl] = useState<ApiTemplate | null>(null);

  useEffect(() => setMounted(true), []);

  const loadTemplate = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    setTpl(null);
    try {
      const res = await fetch(`/api/exit-offboarding-templates/${id}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(j?.error ?? `Could not load template (${res.status})`);
      }
      const j = (await res.json()) as ApiTemplate;
      setTpl(j);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load template");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !templateId) return;
    void loadTemplate(templateId);
  }, [open, templateId, loadTemplate]);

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
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!mounted || !open || !templateId) return null;

  const tags = tpl
    ? [tpl.roleLabel, tpl.locationLabel].filter((s) => s.trim().length > 0)
    : [];

  const modal = (
    <div className="hv" data-page="exit">
      <div className="scrim open" role="presentation" aria-label="Close preview" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="modal open"
        style={{ width: "min(900px, calc(100vw - 24px))", maxHeight: "min(90dvh, 760px)" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="eye" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>{tpl?.name ?? "Template preview"}</h3>
            <p>
              {loading
                ? "Loading…"
                : tpl
                  ? `${tpl.stageCount} stages · ${tpl.taskCount} tasks · ${Math.max(1, tpl.totalDays)} days`
                  : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="ibtn x" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db">
          {error ? (
            <div className="info red" role="alert" style={{ marginBottom: 14 }}>
              <HvIcon name="alert" />{error}
            </div>
          ) : null}

          {loading ? (
            <div className="empty"><HvIcon name="clock" />Loading template…</div>
          ) : !tpl ? null : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {tpl.description ? (
                <p style={{ fontSize: 13, color: "var(--ink-2)" }}>{tpl.description}</p>
              ) : null}

              {(tpl.departmentLabel || tags.length > 0) && (
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                  {tpl.departmentLabel ? <span className="chip">{tpl.departmentLabel}</span> : null}
                  {tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
              )}

              {tpl.stages.length === 0 ? (
                <div className="empty"><HvIcon name="layers" />This template has no stages yet.</div>
              ) : (
                <ol className={x.pairGrid} style={{ listStyle: "none" }}>
                  {tpl.stages.map((stage, idx) => (
                    <li key={stage.id} className="clr" style={{ padding: 0, marginTop: 0 }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, padding: "12px 14px", borderBottom: "1px solid #f0edf7" }}>
                        <div style={{ minWidth: 0 }}>
                          <p className="sect" style={{ marginTop: 0, color: "var(--purple)" }}>Stage {idx + 1}</p>
                          <b style={{ display: "block", fontSize: 13.5, marginTop: 2 }}>{stage.title}</b>
                          {stage.stageDescription ? (
                            <p style={{ marginTop: 4, fontSize: 12, color: "var(--muted)" }}>{stage.stageDescription}</p>
                          ) : null}
                        </div>
                        <span className="chip grey">
                          {stage.days} {stage.days === 1 ? "day" : "days"}
                        </span>
                      </div>
                      {stage.taskItems.length === 0 ? (
                        <p style={{ padding: "12px 14px", fontSize: 12, color: "var(--muted-2)" }}>No tasks in this stage.</p>
                      ) : (
                        <div className="list" style={{ padding: "4px 8px" }}>
                          {stage.taskItems.map((task) => (
                            <div key={task.id} className="li">
                              <div className="t">
                                <b style={{ fontWeight: 500, whiteSpace: "normal" }}>{task.title}</b>
                                {task.dueLabel ? <small>Due: {task.dueLabel}</small> : null}
                              </div>
                              <span className={OWNER_STYLES[task.owner]}>{task.owner}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";

import { inputClass } from "@/app/Admin/Onboarding/_components/fields";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";

import { parseStoredTemplate } from "../_lib/onboarding-template-from-api";

const STORAGE_KEY_PARSE = ["hirava", "import-template-json"].join(":");

export type ImportOnboardingTemplateModalProps = {
  open: boolean;
  onClose: () => void;
  onImported: () => void | Promise<void>;
};

export function ImportOnboardingTemplateModal({
  open,
  onClose,
  onImported,
}: ImportOnboardingTemplateModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [templateName, setTemplateName] = useState("");
  const [jsonText, setJsonText] = useState("");

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(false);
    setTemplateName("");
    try {
      const cached = sessionStorage.getItem(STORAGE_KEY_PARSE);
      setJsonText(typeof cached === "string" ? cached : "");
    } catch {
      setJsonText("");
    }
  }, [open]);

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

  async function onPickFile(file: File) {
    const text = await file.text().catch(() => "");
    setJsonText(text);
    try {
      sessionStorage.setItem(STORAGE_KEY_PARSE, text);
    } catch {
      /* ignore */
    }
    try {
      const parsed = JSON.parse(text) as { name?: string };
      if (typeof parsed.name === "string" && parsed.name.trim()) {
        setTemplateName(parsed.name.trim());
      }
    } catch {
      /* user may fix JSON */
    }
  }

  async function submit() {
    setError(null);
    const name = templateName.trim();
    if (!name) {
      setError("Enter a template name.");
      return;
    }
    let obj: unknown;
    try {
      obj = JSON.parse(jsonText.trim());
    } catch {
      setError("Invalid JSON. Paste a valid export or use the same shape as Create Template saves.");
      return;
    }
    if (!obj || typeof obj !== "object") {
      setError("JSON must be an object.");
      return;
    }
    const rec = obj as Record<string, unknown>;
    const stagesJson = rec.stagesJson ?? rec;
    if (!parseStoredTemplate(stagesJson)) {
      setError(
        "Missing or invalid template body. Expected `stagesJson` with `v`: 1, `stages` array, and metadata fields.",
      );
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/onboarding-templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          stagesJson,
        }),
      });
      let bodyJson: { error?: string } = {};
      try {
        bodyJson = (await res.json()) as { error?: string };
      } catch {
        /* non-JSON */
      }
      if (!res.ok) {
        throw new Error(
          typeof bodyJson.error === "string" && bodyJson.error.length > 0
            ? bodyJson.error
            : `Import failed (${res.status})`,
        );
      }
      await Promise.resolve(onImported());
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  if (!mounted || !open) return null;

  const modal = (
    <div className="hv" data-page="onboarding">
      <div className="scrim open" onClick={onClose} aria-hidden />
      <div
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ width: "min(672px, calc(100vw - 24px))" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="upload" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id={titleId}>Import template</h3>
            <p>
              JSON with <code className="tag">stagesJson</code> (same{" "}
              <code className="tag">v: 1</code> shape as saved templates).
            </p>
          </div>
          <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db">
          {error ? (
            <div className="info red" role="alert" style={{ marginBottom: 14 }}><HvIcon name="alert" />{error}</div>
          ) : null}

          <div className="form">
            <label className="f">
              <span className={css.fl}>Template name</span>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className={inputClass}
                placeholder="e.g. Software Engineer Onboarding"
              />
            </label>

            <div className="f" style={{ justifyContent: "flex-end" }}>
              <label className="file" style={{ padding: "8px 12px" }}>
                <span className="fi" style={{ width: 28, height: 28 }}><HvIcon name="file" /></span>
                <b>Choose JSON file</b>
                <input
                  type="file"
                  accept=".json,application/json"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    if (f) void onPickFile(f);
                  }}
                />
              </label>
            </div>

            <label className="f full">
              <span className={css.fl}>JSON</span>
              <textarea
                value={jsonText}
                onChange={(e) => setJsonText(e.target.value)}
                rows={12}
                spellCheck={false}
                style={{ minHeight: "12rem", fontFamily: "ui-monospace, monospace", fontSize: 12 }}
                placeholder='{ "stagesJson": { "v": 1, "description": "...", "stages": [...] } }'
              />
            </label>
          </div>
        </div>

        <div className="df">
          <button type="button" onClick={onClose} disabled={busy} className="btn">
            Cancel
          </button>
          <button type="button" disabled={busy} onClick={() => void submit()} className="btn primary">
            {busy ? "Importing…" : "Import"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

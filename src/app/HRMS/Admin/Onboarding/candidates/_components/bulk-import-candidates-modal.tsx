"use client";

import type { ChangeEvent } from "react";
import { useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";
import {
  parseCandidateRowsFromCsv,
  type ParsedImportRow,
} from "@/app/Admin/Onboarding/groups/create/_components/parse-candidates-csv";

export type BulkImportCandidatesModalProps = {
  open: boolean;
  onClose: () => void;
  /** Called after a successful bulk import (`created.length` rows). */
  onImported: (createdCount: number) => void | Promise<void>;
};

function summarizeRows(parsed: ParsedImportRow[]) {
  const valid = parsed.filter((r) => r.name.trim() !== "" && r.email.trim() !== "");
  const invalid = parsed.filter((r) => r.name.trim() === "" || r.email.trim() === "");
  const invalidEmail = valid.filter((r) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r.email.trim()));
  return { valid, invalid, suspiciousEmail: invalidEmail };
}

export function BulkImportCandidatesModal({
  open,
  onClose,
  onImported,
}: BulkImportCandidatesModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rawText, setRawText] = useState("");
  const [pasteMode, setPasteMode] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setBusy(false);
    setRawText("");
    setPasteMode(false);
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

  const parsed = useMemo(
    () => (rawText.trim() ? parseCandidateRowsFromCsv(rawText) : []),
    [rawText],
  );
  const summary = useMemo(() => summarizeRows(parsed), [parsed]);

  async function submitImport(rows: ParsedImportRow[]) {
    setBusy(true);
    setError(null);
    try {
      const candidates = rows.map((r) => ({
        name: r.name.trim(),
        email: r.email.trim(),
        roleLabel: r.role.trim() || null,
      }));
      const res = await fetch("/api/onboarding-candidates/bulk", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ candidates }),
      });
      let bodyJson: { error?: string; created?: unknown[] } = {};
      try {
        bodyJson = (await res.json()) as { error?: string; created?: unknown[] };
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
      const created = Array.isArray(bodyJson.created) ? bodyJson.created.length : 0;
      await Promise.resolve(onImported(created));
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed");
    } finally {
      setBusy(false);
    }
  }

  async function onPickFile(ev: ChangeEvent<HTMLInputElement>) {
    const file = ev.target.files?.[0];
    ev.target.value = "";
    if (!file) return;
    const text = await file.text().catch(() => "");
    setRawText(text);
    setPasteMode(false);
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
            <h3 id={titleId}>Bulk import candidates</h3>
            <p>Upload or paste a CSV of new hires</p>
          </div>
          <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {error ? (
            <div className="info red" role="alert"><HvIcon name="alert" />{error}</div>
          ) : null}

          <div className="file" style={{ cursor: "default", flexWrap: "wrap" }}>
            <span className="fi"><HvIcon name="upload" /></span>
            <small style={{ flex: "1 1 260px", lineHeight: 1.6 }}>
              Upload a CSV file (or paste below). Headers are recommended:{" "}
              <b style={{ display: "inline", color: "var(--ink)" }}>Name</b>,{" "}
              <b style={{ display: "inline", color: "var(--ink)" }}>Email</b>; optional{" "}
              <b style={{ display: "inline", color: "var(--ink)" }}>Role</b>. Rows without both name and
              email are skipped; duplicate emails already in this cohort are skipped.
            </small>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <label className="btn primary sm" style={{ cursor: "pointer" }}>
                <span>Choose CSV file</span>
                <input
                  type="file"
                  accept=".csv,text/csv,text/plain,text/tab-separated-values"
                  className="sr-only"
                  onChange={(e) => void onPickFile(e)}
                />
              </label>
              <button type="button" className="btn sm" onClick={() => setPasteMode((v) => !v)}>
                {pasteMode ? "Hide paste" : "Paste CSV"}
              </button>
            </div>
          </div>

          {pasteMode ? (
            <label className="f">
              <span className={css.fl}>Paste CSV</span>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={6}
                style={{ minHeight: "8rem", fontFamily: "ui-monospace, monospace", fontSize: 12 }}
                placeholder={"Name,Email,Role\nJane Doe,jane@example.com,Engineer"}
                spellCheck={false}
              />
            </label>
          ) : null}

          {!pasteMode && rawText.trim().length === 0 ? (
            <div className="empty"><HvIcon name="file" />Pick a CSV file or use “Paste CSV”.</div>
          ) : null}

          {rawText.trim().length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div className="info">
                <HvIcon name="list" />
                <span>
                  Parsed <b>{parsed.length}</b> row
                  {parsed.length === 1 ? "" : "s"} · ready to create{" "}
                  <b>{summary.valid.length}</b>
                </span>
              </div>
              {summary.invalid.length > 0 ? (
                <div className="info amber">
                  <HvIcon name="alert" />
                  {summary.invalid.length} row{summary.invalid.length === 1 ? "" : "s"} missing name
                  or email (will not be imported).
                </div>
              ) : null}
              {summary.suspiciousEmail.length > 0 ? (
                <div className="info amber">
                  <HvIcon name="alert" />
                  Several rows don’t look like valid email addresses; you can still import.
                </div>
              ) : null}
              {parsed.length > 0 ? (
                <div className="card flush" style={{ boxShadow: "none" }}>
                  <div className="tw" style={{ maxHeight: 192 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                        </tr>
                      </thead>
                      <tbody>
                        {parsed.slice(0, 25).map((r, idx) => (
                          <tr key={`${idx}-${r.email}-${r.name}`}>
                            <td className={css.trunc} style={{ maxWidth: "8rem" }}>{r.name || "—"}</td>
                            <td className={css.trunc} style={{ maxWidth: "10rem" }}>{r.email || "—"}</td>
                            <td className={css.trunc} style={{ maxWidth: "8rem" }}>{r.role || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {parsed.length > 25 ? (
                    <div className="pager">…and {parsed.length - 25} more</div>
                  ) : null}
                </div>
              ) : (
                <div className="empty"><HvIcon name="file" />No data rows detected.</div>
              )}
            </div>
          ) : null}
        </div>

        <div className="df">
          <button type="button" onClick={onClose} disabled={busy} className="btn">
            Cancel
          </button>
          <button
            type="button"
            disabled={busy || summary.valid.length === 0}
            onClick={() => void submitImport(summary.valid)}
            className="btn primary"
          >
            {busy ? "Importing…" : `Import ${summary.valid.length}`}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}

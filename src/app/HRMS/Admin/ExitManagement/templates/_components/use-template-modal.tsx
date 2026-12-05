"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

export type UseTemplateModalProps = {
  open: boolean;
  template: { id: string; title: string } | null;
  onClose: () => void;
  onApplied?: () => void | Promise<void>;
};

type ActiveExitOption = {
  id: string;
  label: string;
};

type ApiExitRow = {
  id: string;
  status: string;
  isDraft?: boolean;
  lastWorkingDate: string | null;
  employee: {
    firstName: string;
    lastName: string;
    employeeCode: string;
    department: { name: string } | null;
  };
};

function fmtLwd(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "2-digit",
  });
}

export function UseTemplateModal({
  open,
  template,
  onClose,
  onApplied,
}: UseTemplateModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [options, setOptions] = useState<ActiveExitOption[]>([]);
  const [selected, setSelected] = useState("");

  useEffect(() => setMounted(true), []);

  const loadActiveExits = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/exit-requests", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load exit cases (${res.status})`);
      }
      const rows = (await res.json()) as ApiExitRow[];
      const active = rows
        .filter(
          (r) =>
            !r.isDraft &&
            r.status !== "REJECTED" &&
            r.status !== "COMPLETED",
        )
        .map<ActiveExitOption>((r) => {
          const name =
            `${r.employee.firstName} ${r.employee.lastName}`.trim() || "Employee";
          const code = r.employee.employeeCode;
          const dept = r.employee.department?.name?.trim() ?? "—";
          const lwd = fmtLwd(r.lastWorkingDate);
          return {
            id: r.id,
            label: `${name} (${code}) — ${dept} · LWD ${lwd}`,
          };
        });
      setOptions(active);
      setSelected(active[0]?.id ?? "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load exit cases");
      setOptions([]);
      setSelected("");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open || !template) return;
    void loadActiveExits();
  }, [open, template, loadActiveExits]);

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

  async function handleApply() {
    if (!template || !selected) return;
    setApplying(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/exit-offboarding-templates/${template.id}/apply`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ exitRequestId: selected }),
        },
      );
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Apply failed (${res.status})`);
      }
      toast.success(`Applied "${template.title}" to the selected exit case`);
      await Promise.resolve(onApplied?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Apply failed");
    } finally {
      setApplying(false);
    }
  }

  if (!mounted || !open || !template) return null;

  const modal = (
    <div className="hv" data-page="exit">
      <div className="scrim open" role="presentation" aria-label="Close dialog" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="modal open"
        style={{ width: "min(520px, calc(100vw - 24px))", maxHeight: "min(85dvh, 560px)" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="file" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>Use template</h3>
            <p>
              Apply <b style={{ color: "var(--ink-2)" }}>{template.title}</b> to an active exit case.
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
            <div className="empty"><HvIcon name="clock" />Loading exit cases…</div>
          ) : options.length === 0 ? (
            <div className="empty">
              <HvIcon name="door" />
              <span>
                No active exit cases to apply this template to.
                <br />
                <small style={{ color: "var(--muted-2)" }}>(Cases that are drafts, rejected, or completed are excluded.)</small>
              </span>
            </div>
          ) : (
            <div className="f">
              <label>Exit case</label>
              <select className="input" value={selected} onChange={(e) => setSelected(e.target.value)}>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
              <div className="info" style={{ fontSize: 12, marginTop: 6 }}>
                <HvIcon name="layers" />
                A snapshot of the template&apos;s stages and tasks will be attached to this exit case. Future edits to the template won&apos;t change the applied snapshot.
              </div>
            </div>
          )}
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose} disabled={applying}>
            Cancel
          </button>
          <button type="button" className="btn primary" onClick={() => void handleApply()} disabled={applying || loading || !selected}>
            {applying ? "Applying…" : "Apply template"}
          </button>
        </div>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}
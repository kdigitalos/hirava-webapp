"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import drawerStyles from "./drawer.module.css";
import x from "./exit.module.css";

import type {
  ClearanceDepartment,
  ClearanceState,
  ClearanceStatus,
} from "@/contracts/api/exit-requests/[id]/clearance";
import { initialsOf } from "@/lib/initials";

export type ClearanceWorkflowModalProps = {
  open: boolean;
  exitRequestId: string | null;
  onClose: () => void;
  onSaved?: () => void | Promise<void>;
};

type SummaryRow = {
  id: string;
  status: string;
  lastWorkingDate: string | null;
  employee: {
    firstName: string;
    lastName: string;
    employeeCode: string;
    department: { name: string } | null;
  };
};

function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
}

function initialsFor(first: string, last: string): string {
  return initialsOf(first, last);
}

function StatusBadge({ status }: { status: ClearanceStatus }) {
  if (status === "Approved") {
    return <span className="chip green"><HvIcon name="check" />Approved</span>;
  }
  if (status === "Rejected") {
    return <span className="chip red"><HvIcon name="x" />Rejected</span>;
  }
  return <span className="chip amber">Pending</span>;
}

function ItemCheck({
  item,
  disabled,
  onToggle,
}: {
  item: ClearanceDepartment["items"][number];
  disabled: boolean;
  onToggle: (done: boolean) => void;
}) {
  const isDone = item.done;
  return (
    <label style={{ cursor: disabled ? "default" : "pointer" }}>
      <input
        type="checkbox"
        className="chk"
        checked={isDone}
        disabled={disabled}
        onChange={(e) => onToggle(e.target.checked)}
      />
      <span style={isDone ? { color: "var(--muted)", textDecoration: "line-through" } : undefined}>
        {item.label}
      </span>
    </label>
  );
}

function DepartmentCard({
  dept,
  locked,
  onBehalf,
  onChange,
  onApprove,
  onReject,
}: {
  dept: ClearanceDepartment;
  locked: boolean;
  onBehalf: boolean;
  onChange: (next: ClearanceDepartment) => void;
  onApprove: () => void;
  onReject: () => void;
}) {
  const decided = dept.status !== "Pending" || locked;
  const allDone = dept.items.every((i) => i.done);

  return (
    <section className="clr" style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 0 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <b style={{ fontSize: 13.5 }}>{dept.label}</b>
        <StatusBadge status={dept.status} />
      </div>

      <ul style={{ listStyle: "none", display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", columnGap: 16 }}>
        {dept.items.map((item) => (
          <li key={item.id}>
            <ItemCheck
              item={item}
              disabled={decided}
              onToggle={(done) =>
                onChange({
                  ...dept,
                  items: dept.items.map((x) => (x.id === item.id ? { ...x, done } : x)),
                })
              }
            />
          </li>
        ))}
      </ul>

      <div className="f" style={{ marginTop: "auto" }}>
        <label style={{ display: "flex", alignItems: "center", gap: 6, padding: 0 }}>
          <HvIcon name="msg" size={13} />
          Comments
        </label>
        <textarea
          value={dept.comments}
          onChange={(e) => onChange({ ...dept, comments: e.target.value })}
          placeholder="Add comments or notes..."
          rows={2}
          disabled={decided}
          style={{ minHeight: 60 }}
        />
      </div>

      {locked && dept.status === "Pending" ? (
        <p style={{ fontSize: 11.5, color: "var(--amber)" }}>Waiting for the {dept.key} clearance owner to sign off.</p>
      ) : decided ? (
        <p style={{ fontSize: 11.5, color: "var(--muted)" }}>
          {dept.status === "Approved" ? "Approved" : "Rejected"}
          {dept.decidedBy ? ` by ${dept.decidedBy}` : ""}
          {dept.decidedAt
            ? ` on ${new Date(dept.decidedAt).toLocaleString("en-US", {
                year: "numeric",
                month: "2-digit",
                day: "2-digit",
                hour: "2-digit",
                minute: "2-digit",
              })}`
            : ""}
        </p>
      ) : (
        <>{onBehalf && <p style={{ fontSize: 11.5, color: "var(--amber)" }}>No {dept.key} owner is named, so you sign on their behalf. This is recorded.</p>}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <button type="button" className="btn sm ok" style={{ justifyContent: "center" }} onClick={onApprove} disabled={!allDone}>
            <HvIcon name="check" />
            Approve
          </button>
          <button type="button" className="btn sm no" style={{ justifyContent: "center" }} onClick={onReject}>
            <HvIcon name="x" />
            Reject
          </button>
        </div></>
      )}
    </section>
  );
}

export function ClearanceWorkflowModal({
  open,
  exitRequestId,
  onClose,
  onSaved,
}: ClearanceWorkflowModalProps) {
  const titleId = useId();
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<ClearanceState | null>(null);
  const [summary, setSummary] = useState<SummaryRow | null>(null);

  useEffect(() => setMounted(true), []);

  const loadAll = useCallback(async () => {
    if (!exitRequestId) return;
    setLoading(true);
    setError(null);
    try {
      const [stateRes, rowRes] = await Promise.all([
        fetch(`/api/exit-requests/${exitRequestId}/clearance`, {
          cache: "no-store",
          credentials: "include",
        }),
        fetch(`/api/exit-requests/${exitRequestId}`, {
          cache: "no-store",
          credentials: "include",
        }),
      ]);
      if (!stateRes.ok) {
        const j = (await stateRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load clearance (${stateRes.status})`);
      }
      if (!rowRes.ok) {
        const j = (await rowRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(j?.error ?? `Could not load exit case (${rowRes.status})`);
      }
      setState((await stateRes.json()) as ClearanceState);
      setSummary((await rowRes.json()) as SummaryRow);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load clearance");
    } finally {
      setLoading(false);
    }
  }, [exitRequestId]);

  useEffect(() => {
    if (!open || !exitRequestId) return;
    void loadAll();
  }, [open, exitRequestId, loadAll]);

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

  const progress = useMemo(() => {
    if (!state) return { approved: 0, total: 0, pct: 0 };
    const total = state.departments.length;
    const approved = state.departments.filter((d) => d.status === "Approved").length;
    const pct = total === 0 ? 0 : Math.round((approved / total) * 100);
    return { approved, total, pct };
  }, [state]);

  const allApproved = state ? state.departments.every((d) => d.status === "Approved") : false;

  function updateDept(next: ClearanceDepartment) {
    setState((prev) =>
      // Keep signable / onBehalf / canComplete: dropping them locked every card after the first tick.
      prev
        ? {
            ...prev,
            departments: prev.departments.map((d) => (d.key === next.key ? next : d)),
          }
        : prev,
    );
  }

  function decideDept(key: string, status: ClearanceStatus) {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        departments: prev.departments.map((d) =>
          d.key === key
            ? {
                ...d,
                status,
                decidedAt: new Date().toISOString(),
              }
            : d,
        ),
      };
    });
  }

  async function persist(complete: boolean) {
    if (!exitRequestId || !state) return;
    setError(null);
    setSaving(true);
    try {
      const res = await fetch(`/api/exit-requests/${exitRequestId}/clearance`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ departments: state.departments, complete }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string; detail?: unknown } | null;
        throw new Error(j?.error ?? (typeof j?.detail === "string" ? j.detail : `Save failed (${res.status})`));
      }
      await Promise.resolve(onSaved?.());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || !open || !exitRequestId) return null;

  const emp = summary?.employee;
  const name = emp ? `${emp.firstName} ${emp.lastName}`.trim() || "Employee" : "—";
  const code = emp?.employeeCode ?? "—";
  const department = emp?.department?.name?.trim() ?? "—";
  const initials = emp ? initialsFor(emp.firstName, emp.lastName) : "—";
  const lwd = fmtShortDate(summary?.lastWorkingDate ?? null);

  const modal = (
    <div className="hv" data-page="exit">
      <div className={`scrim open ${drawerStyles.backdrop}`} role="presentation" aria-label="Close dialog" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`drawer open ${drawerStyles.panel}`}
        style={{ width: "min(940px, calc(100vw - 24px))" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="check" /></span>
          <div style={{ minWidth: 0 }}>
            <h3 id={titleId}>Clearance Workflow</h3>
            <p>
              {name} - {code}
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

          {loading || !state ? (
            <div className="empty"><HvIcon name="clock" />Loading…</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
                {/* Progress card */}
                <section className="clr" style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}>
                  <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                    <div>
                      <p className="sect" style={{ marginTop: 0 }}>Clearance Progress</p>
                      <b style={{ display: "block", fontSize: 15, marginTop: 4 }}>
                        {progress.approved} of {progress.total} Departments
                      </b>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <b style={{ display: "block", fontSize: 22, lineHeight: 1, color: "var(--purple)" }}>{progress.pct}%</b>
                      <small style={{ fontSize: 11, color: "var(--muted)" }}>Complete</small>
                    </div>
                  </div>
                  <div className="track" style={{ marginTop: 12, height: 8 }}>
                    <i style={{ width: `${progress.pct}%` }} />
                  </div>
                </section>

                {/* Employee summary */}
                <section className="clr" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 0 }}>
                  <div className="who" style={{ minWidth: 0 }}>
                    <Avatar name={name} initials={initials} size="" />
                    <div style={{ minWidth: 0 }}>
                      <b>{name}</b>
                      <small>
                        {department} • {code}
                      </small>
                    </div>
                  </div>
                  <div className="mini" style={{ flex: "none" }}>
                    <div style={{ textAlign: "right" }}>
                      <small>Last Working Day</small>
                      <b style={{ fontSize: 13 }}>{lwd}</b>
                    </div>
                  </div>
                </section>
              </div>

              {/* Department cards */}
              <div className={x.pairGrid}>
                {state.departments.map((dept) => (
                  <DepartmentCard
                    key={dept.key}
                    dept={dept}
                    locked={!(state.signable ?? []).includes(dept.key)}
                    onBehalf={(state.onBehalf ?? []).includes(dept.key)}
                    onChange={updateDept}
                    onApprove={() => decideDept(dept.key, "Approved")}
                    onReject={() => decideDept(dept.key, "Rejected")}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={() => void persist(false)} disabled={saving || loading}>
            Save &amp; Close
          </button>
          <button
            type="button"
            className="btn primary"
            onClick={() => void persist(true)}
            disabled={!allApproved || saving || loading || state?.canComplete === false}
          >
            {saving ? "Saving…" : "Complete Clearance"}
          </button>
        </div>
      </aside>
    </div>
  );

  return createPortal(modal, document.body);
}
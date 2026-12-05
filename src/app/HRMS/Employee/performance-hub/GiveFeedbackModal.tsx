"use client";

import { useEffect, useRef, useState } from "react";

import { HvDialog, HvTabs } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "./performance.module.css";

const SENTIMENTS = [
  ["Positive", "Positive"],
  ["Negative", "Negative"],
  ["", "Unspecified"],
] as const;

export type CreatedFeedback = {
  id: string;
  reviewer: string;
  counterpartInitials: string;
  rating: number;
  comment: string;
  date: string;
  direction: "Received" | "Given";
  sentiment?: "Positive" | "Negative";
};

type EmployeeOption = {
  id: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  jobTitle?: { name: string | null } | string | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (item: CreatedFeedback) => void;
};

export function GiveFeedbackModal({ open, onClose, onCreated }: Props) {
  const firstSelectRef = useRef<HTMLSelectElement>(null);

  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [employeesError, setEmployeesError] = useState<string | null>(null);

  const [toEmployeeId, setToEmployeeId] = useState("");
  const [rating, setRating] = useState(5);
  const [sentiment, setSentiment] = useState<"" | "Positive" | "Negative">("Positive");
  const [comment, setComment] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setToEmployeeId("");
    setRating(5);
    setSentiment("Positive");
    setComment("");
    setError(null);
    setSubmitting(false);
    setTimeout(() => firstSelectRef.current?.focus(), 50);

    let cancelled = false;
    setLoadingEmployees(true);
    setEmployeesError(null);
    void fetch("/api/employees/peers", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: unknown = await res.json();
        const rows: EmployeeOption[] = Array.isArray(data)
          ? (data as EmployeeOption[])
          : (data as { items?: EmployeeOption[] })?.items ?? [];
        if (!cancelled) setEmployees(rows);
      })
      .catch((e) => {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : "Could not load colleagues";
          setEmployeesError(msg);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingEmployees(false);
      });

    return () => {
      cancelled = true;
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

  if (!open) return null;

  async function handleSubmit() {
    if (!toEmployeeId) {
      setError("Please choose a colleague to send feedback to.");
      return;
    }
    if (!comment.trim()) {
      setError("Please write a comment.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/performance-feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toEmployeeId,
          rating,
          comment: comment.trim(),
          sentiment: sentiment || null,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | (CreatedFeedback & { error?: string; detail?: string })
        | { error?: string; detail?: string }
        | null;
      if (!res.ok) {
        const head = data?.error ?? `Failed (HTTP ${res.status}).`;
        const tail = data?.detail ? ` — ${data.detail}` : "";
        setError(`${head}${tail}`);
        return;
      }
      onCreated(data as CreatedFeedback);
      onClose();
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : "Network error";
      setError(`Could not reach the server: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <HvDialog
      page="self-service"
      icon="msg"
      title="Give Feedback"
      titleId="give-feedback-title"
      sub="Share constructive feedback with a colleague."
      onClose={onClose}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Submitting…" : "Submit Feedback"}
        </button>
      </>}
    >
      <div className="form">
        <div className="f full">
          <label htmlFor="feedback-colleague">Colleague</label>
          <select id="feedback-colleague" className="input"
            ref={firstSelectRef}
            value={toEmployeeId}
            onChange={(e) => setToEmployeeId(e.target.value)}
            disabled={loadingEmployees}
          >
            <option value="">{loadingEmployees ? "Loading colleagues…" : "Select a colleague"}</option>
            {employees.map((emp) => {
              const name = `${emp.firstName ?? ""} ${emp.lastName ?? ""}`.trim() || emp.email || emp.id;
              return (
                <option key={emp.id} value={emp.id}>
                  {name}
                </option>
              );
            })}
          </select>
          {employeesError && (
            <span className={`hint ${css.hintRed}`}>Couldn&apos;t load colleagues: {employeesError}</span>
          )}
        </div>

        <div className="f">
          <label>Rating</label>
          <StarRating value={rating} onChange={setRating} />
        </div>

        <div className="f">
          <label>Sentiment</label>
          <HvTabs items={SENTIMENTS} value={sentiment} onChange={setSentiment} label="Sentiment" />
        </div>

        <div className="f full">
          <label htmlFor="feedback-comment">Comment</label>
          <textarea id="feedback-comment"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={5}
            placeholder="What went well? What could be improved?"
          />
        </div>
        {error && <div className="f full"><div role="alert" className="info red"><HvIcon name="alert" />{error}</div></div>}
      </div>
    </HvDialog>
  );
}

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className={css.stars}>
      {[1, 2, 3, 4, 5].map((n) => {
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`${n} star${n === 1 ? "" : "s"}`}
            className={active ? css.on : undefined}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
              <path d="M12 17.25l-5.92 3.11 1.13-6.59L2.5 9.24l6.62-.96L12 2.25l2.88 6.03 6.62.96-4.71 4.53 1.13 6.59z" />
            </svg>
          </button>
        );
      })}
      <span className={css.starVal}>{value} / 5</span>
    </div>
  );
}

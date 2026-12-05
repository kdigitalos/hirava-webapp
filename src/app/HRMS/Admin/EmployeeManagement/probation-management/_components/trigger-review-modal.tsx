"use client";

import type { FormEvent } from "react";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { ScoreRating } from "@/features/probation/ScoreRating";

import type {
  ProbationDetailResponse,
  ReviewRecommendation,
} from "../_lib/probation-detail-types";

export type TriggerReviewModalProps = {
  open: boolean;
  record: ProbationDetailResponse;
  onClose: () => void;
  onAdded?: (next: ProbationDetailResponse) => void;
};

const ATTENDANCE_OPTIONS = [
  "Excellent",
  "Good",
  "Satisfactory",
  "Needs Improvement",
  "Poor",
] as const;

const SKILL_OPTIONS = [
  "Communication",
  "Technical",
  "Teamwork",
  "Initiative",
  "Problem Solving",
  "Time Management",
] as const;

const RECOMMENDATIONS: {
  key: ReviewRecommendation;
  title: string;
  description: string;
}[] = [
  {
    key: "CONFIRM",
    title: "Confirm Employee",
    description: "Employee has successfully completed probation",
  },
  {
    key: "EXTEND",
    title: "Extend Probation",
    description: "Employee needs more time to meet expectations",
  },
  {
    key: "TERMINATE",
    title: "Terminate Employment",
    description: "Employee has not met required standards",
  },
];

const MAX_COMMENTS = 500;
const MAX_HR_COMMENTS = 2000;
const MAX_REASON = 1000;

const REASON_HINTS: Record<ReviewRecommendation, string> = {
  CONFIRM: "Why is the employee ready to be confirmed? e.g. goals met, quality of work, feedback from the team",
  EXTEND: "What still needs to improve, and what should be achieved during the extension?",
  TERMINATE: "Which standards were not met, and what support or warnings were given before this?",
};

function EmployeeAvatar({ d }: { d: ProbationDetailResponse }) {
  const [failed, setFailed] = useState(false);
  if (d.avatarPhoto && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={d.avatarPhoto}
        alt=""
        className="avatar"
        style={{ objectFit: "cover" }}
        onError={() => setFailed(true)}
      />
    );
  }
  return <Avatar name={d.name} initials={d.initials} size="" />;
}

export function TriggerReviewModal({
  open,
  record,
  onClose,
  onAdded,
}: TriggerReviewModalProps) {
  const titleId = useId();
  const attendanceId = useId();
  const commentsId = useId();
  const hrCommentsId = useId();
  const reasonId = useId();
  const [mounted, setMounted] = useState(false);
  const [rating, setRating] = useState(0);
  const [attendance, setAttendance] = useState("");
  const [skills, setSkills] = useState<string[]>([]);
  const [comments, setComments] = useState("");
  const [hrComments, setHrComments] = useState("");
  const [reason, setReason] = useState("");
  const [recommendation, setRecommendation] = useState<ReviewRecommendation | "">("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!open) return;
    setRating(0);
    setAttendance("");
    setSkills([]);
    setComments("");
    setHrComments("");
    setReason("");
    setRecommendation("");
    setError(null);
  }, [open]);

  const departmentLine = useMemo(() => {
    const parts = [record.role, record.department].filter((v) => v && v !== "—");
    return parts.join(" • ");
  }, [record.role, record.department]);

  const toggleSkill = (skill: string) => {
    setSkills((current) =>
      current.includes(skill) ? current.filter((s) => s !== skill) : [...current, skill],
    );
  };

  const handleSubmit = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      if (rating < 1) {
        setError("Rate overall performance out of 10.");
        return;
      }
      if (!attendance) {
        setError("Select an attendance rating.");
        return;
      }
      if (skills.length === 0) {
        setError("Select at least one skill.");
        return;
      }
      const trimmed = comments.trim();
      if (!trimmed) {
        setError("Manager comments are required.");
        return;
      }
      if (trimmed.length > MAX_COMMENTS) {
        setError(`Comments cannot exceed ${MAX_COMMENTS} characters.`);
        return;
      }
      if (!recommendation) {
        setError("Pick a recommendation.");
        return;
      }
      if (reason.trim().length < 3) {
        setError("Give the reason for the recommendation.");
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const res = await fetch(`/api/probation-records/${encodeURIComponent(record.id)}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            action: "add-review",
            title: "Manager Review",
            status: "Completed",
            reviewedBy: record.reportingManager,
            description: trimmed,
            performanceRating: rating,
            attendanceRating: attendance,
            skills,
            recommendation,
            recommendationReason: reason.trim(),
            hrComments: hrComments.trim() || null,
          }),
        });
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || `Request failed (${res.status})`);
        }
        const next = (await res.json()) as ProbationDetailResponse;
        toast.success("Review recorded. Final confirmation is a separate action.");
        onAdded?.(next);
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not submit review");
      } finally {
        setSubmitting(false);
      }
    },
    [
      attendance,
      comments,
      hrComments,
      reason,
      onAdded,
      onClose,
      rating,
      recommendation,
      record.id,
      record.reportingManager,
      skills,
    ],
  );

  if (!mounted || !open) return null;

  return createPortal(
    <div className="hv" data-page="probation">
      <div className="scrim open" role="presentation" onClick={() => (submitting ? null : onClose())} />
      <form
        role="dialog"
        aria-modal
        aria-labelledby={titleId}
        className="drawer open"
        style={{ width: "min(680px, calc(100vw - 24px))" }}
        onSubmit={handleSubmit}
      >
        <div className="dh">
          <span className="sq" aria-hidden>
            <HvIcon name="star" />
          </span>
          <div>
            <h3 id={titleId}>Manager Review Form</h3>
            <p>Complete the probation review for the employee</p>
          </div>
          <button
            type="button"
            onClick={() => (submitting ? null : onClose())}
            className="ibtn x"
            aria-label="Close"
          >
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db">
          <div className="form">
            <div className="info f full" style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <EmployeeAvatar d={record} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <b style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{record.name}</b>
                {departmentLine ? (
                  <small style={{ display: "block", opacity: 0.8, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{departmentLine}</small>
                ) : null}
              </div>
              <div style={{ flex: "none", textAlign: "right" }}>
                <small style={{ display: "block", opacity: 0.8 }}>Probation Period</small>
                <b>
                  {record.probationStart} – {record.probationEnd}
                </b>
              </div>
            </div>

            {error && (
              <div className="info red f full" style={{ flexDirection: "row" }} role="alert">
                <HvIcon name="alert" />
                {error}
              </div>
            )}

            <p className="sect">Performance Evaluation</p>

            <div className="f full">
              <label>
                Performance Rating (out of 10) <i>*</i>
              </label>
              <ScoreRating value={rating} onChange={setRating} disabled={submitting} />
              <span className="hint">Rate overall performance during probation period</span>
            </div>

            <div className="f full">
              <label htmlFor={attendanceId}>
                Attendance &amp; Discipline <i>*</i>
              </label>
              <select
                id={attendanceId}
                value={attendance}
                onChange={(e) => setAttendance(e.target.value)}
                disabled={submitting}
                className="input"
              >
                <option value="">Select rating</option>
                {ATTENDANCE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="f full">
              <label>
                Skills Evaluation <i>*</i>
              </label>
              <div className="chips">
                {SKILL_OPTIONS.map((skill) => {
                  const active = skills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      disabled={submitting}
                      onClick={() => toggleSkill(skill)}
                      aria-pressed={active}
                      className={active ? "on" : undefined}
                      style={submitting ? { cursor: "not-allowed", opacity: 0.6 } : undefined}
                    >
                      {skill}
                    </button>
                  );
                })}
              </div>
              <span className="hint">Select all applicable skills demonstrated</span>
            </div>

            <div className="f full">
              <label htmlFor={commentsId}>
                Manager Comments <i>*</i>
              </label>
              <textarea
                id={commentsId}
                rows={4}
                maxLength={MAX_COMMENTS}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder="Provide detailed feedback on employee performance, strengths, and areas for improvement..."
                disabled={submitting}
              />
              <span className="hint">
                {comments.length}/{MAX_COMMENTS} characters
              </span>
            </div>

            <div className="f full">
              <label htmlFor={hrCommentsId}>HR Comments</label>
              <textarea
                id={hrCommentsId}
                rows={4}
                maxLength={MAX_HR_COMMENTS}
                value={hrComments}
                onChange={(e) => setHrComments(e.target.value)}
                placeholder="Optional: HR's own observations, e.g. attendance, conduct, policy compliance, conversations held with the employee..."
                disabled={submitting}
              />
              <span className="hint">The employee sees these comments on their probation page.</span>
            </div>

            <div className="f full">
              <label>
                Recommendation <i>*</i>
              </label>
              <div className="rc" role="radiogroup">
                {RECOMMENDATIONS.map((opt) => {
                  const id = `${titleId}-rec-${opt.key}`;
                  return (
                    <div key={opt.key} style={{ display: "contents" }}>
                      <input
                        id={id}
                        type="radio"
                        name="recommendation"
                        value={opt.key}
                        checked={recommendation === opt.key}
                        onChange={() => setRecommendation(opt.key)}
                        disabled={submitting}
                        style={{ display: "block", position: "absolute", opacity: 0, width: 1, height: 1, pointerEvents: "none" }}
                      />
                      <label htmlFor={id} style={submitting ? { cursor: "not-allowed", opacity: 0.6 } : undefined}>
                        <b>{opt.title}</b>
                        <small>{opt.description}</small>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="f full">
              <label htmlFor={reasonId}>
                Reason for recommendation <i>*</i>
              </label>
              <textarea
                id={reasonId}
                rows={3}
                maxLength={MAX_REASON}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={recommendation ? REASON_HINTS[recommendation] : "Pick a recommendation above, then explain why."}
                disabled={submitting}
              />
            </div>
          </div>
        </div>

        <div className="df">
          <button className="btn" type="button" onClick={() => onClose()} disabled={submitting}>
            Cancel
          </button>
          <button className="btn primary" type="submit" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit Review"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

import css from "./performance.module.css";

type GoalDetail = {
  id: string;
  title: string;
  description: string;
  target: string | null;
  progress: number;
  rating: number;
  ratingLabel: string;
  comment: string;
};

type Reflection = {
  keyAchievements: string;
  challengesOvercome: string;
  areasForGrowth: string;
  supportNeed: string;
};

type Detail = {
  cycleLabel: string;
  periodLabel: string | null;
  status: string;
  managerReviewStatus: string;
  underManagerReview: boolean;
  goals: GoalDetail[];
  reflection: Reflection;
  completion: { completed: number; total: number; goalsDone: boolean; reflectionDone: boolean };
};

const REFLECTION_FIELDS: { key: keyof Reflection; label: string; placeholder: string }[] = [
  { key: "keyAchievements", label: "Key Achievements", placeholder: "Describe your key accomplishments this period" },
  { key: "challengesOvercome", label: "Challenges Overcome", placeholder: "What challenges did you face and how did you overcome them?" },
  { key: "areasForGrowth", label: "Areas for Growth", placeholder: "What areas would you like to develop further?" },
  { key: "supportNeed", label: "Support Needed", placeholder: "What support or resources would help you succeed?" },
];

function StarRatingInput({ value, onRate }: { value: number; onRate: (n: number) => void }) {
  return (
    <div className={css.stars}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" onClick={() => onRate(n)} aria-label={`Rate ${n}`} className={n <= value ? css.on : undefined}>
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden>
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function AppraisalTab() {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [comments, setComments] = useState<Record<string, string>>({});
  const [reflection, setReflection] = useState<Reflection>({
    keyAchievements: "",
    challengesOvercome: "",
    areasForGrowth: "",
    supportNeed: "",
  });
  const [savingField, setSavingField] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/performance-hub/appraisal", { cache: "no-store", credentials: "include" });
      const json = (await res.json().catch(() => null)) as { appraisal?: Detail | null; error?: string } | null;
      if (!res.ok) throw new Error(json?.error || `Failed (${res.status})`);
      const d = json?.appraisal ?? null;
      setDetail(d);
      if (d) {
        setComments(Object.fromEntries(d.goals.map((g) => [g.id, g.comment])));
        setReflection(d.reflection);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load appraisal");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function patch(body: Record<string, unknown>, fieldKey: string, reloadAfter: boolean) {
    setSavingField(fieldKey);
    try {
      const res = await fetch("/api/performance-hub/appraisal", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const j = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(j.error || `Failed (${res.status})`);
      toast.success("Saved");
      if (reloadAfter) await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSavingField(null);
    }
  }

  if (loading) {
    return <div className="empty"><HvIcon name="clock" />Loading appraisal…</div>;
  }
  if (!detail) {
    return <div className="empty"><HvIcon name="board" />No appraisal cycle is open for you yet.</div>;
  }

  const pct = detail.completion.total > 0 ? Math.round((detail.completion.completed / detail.completion.total) * 100) : 0;

  return (
    <>
      {detail.underManagerReview ? (
        <div className="info"><HvIcon name="help" /><span><b>Under manager review</b> · Your manager is currently reviewing your appraisal.</span></div>
      ) : null}

      {/* Header + completion progress */}
      <section className="card">
        <div className="ch">
          <span className="sq"><HvIcon name="board" /></span>
          <h3>Appraisal</h3>
          <div className="r"><span className="chip grey">{detail.completion.completed}/{detail.completion.total} sections</span></div>
          <p>
            {detail.cycleLabel}
            {detail.periodLabel ? ` · ${detail.periodLabel}` : ""}
          </p>
        </div>
        <div className={css.progRow}>
          <b>Completion progress</b>
          <span className="track"><i style={{ width: `${pct}%` }} /></span>
          <span className={css.pct}>{pct}%</span>
        </div>
      </section>

      {/* Goal Performance */}
      <section className="card">
        <div className="ch">
          <span className="sq"><HvIcon name="target" /></span>
          <h3>Goal Performance</h3>
          <p>Rate your performance on each goal and provide supporting comments</p>
        </div>

        {detail.goals.length === 0 ? (
          <div className="empty"><HvIcon name="target" />No active goals to rate. Add goals in the Goals tab.</div>
        ) : (
          <div className={css.goalGrid}>
            {detail.goals.map((g) => (
              <div key={g.id} className={css.box}>
                <b className={css.boxTitle}>{g.title}</b>
                {g.description ? <p className={css.boxText}>{g.description}</p> : null}

                <div className="kv2">
                  <div><small>Target</small><b>{g.target ?? "—"}</b></div>
                  <div>
                    <small>Progress</small>
                    <div className={css.progRow}>
                      <span className="track"><i style={{ width: `${g.progress}%` }} /></span>
                      <span className={css.pct}>{g.progress}%</span>
                    </div>
                  </div>
                </div>

                <div className="f">
                  <span className={css.lbl}>Your Rating</span>
                  <div className={css.rateRow}>
                    <StarRatingInput
                      value={g.rating}
                      onRate={(n) => void patch({ goalRating: { goalId: g.id, rating: n } }, `rating-${g.id}`, true)}
                    />
                    <b>{g.rating > 0 ? g.rating.toFixed(1) : ""}</b>
                    {g.ratingLabel ? <span className="chip grey">{g.ratingLabel}</span> : null}
                  </div>
                </div>

                <div className="f">
                  <label htmlFor={`goal-comment-${g.id}`}>Supporting comments (optional)</label>
                  <textarea id={`goal-comment-${g.id}`}
                    value={comments[g.id] ?? ""}
                    onChange={(e) => setComments((p) => ({ ...p, [g.id]: e.target.value }))}
                    onBlur={() => {
                      if ((comments[g.id] ?? "") !== g.comment) {
                        void patch({ goalRating: { goalId: g.id, comment: comments[g.id] ?? "" } }, `comment-${g.id}`, false);
                      }
                    }}
                    rows={2}
                    placeholder="Add a supporting comment…"
                    className={css.shortArea}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Self Reflection */}
      <section className="card">
        <div className="ch">
          <span className="sq"><HvIcon name="edit" /></span>
          <h3>Self Reflection</h3>
          <p>Provide detailed responses to the following questions</p>
        </div>

        <div className="form">
          {REFLECTION_FIELDS.map((f) => (
            <div key={f.key} className="f">
              <label htmlFor={`reflection-${f.key}`}>
                {f.label} <i>* required</i>
              </label>
              <textarea id={`reflection-${f.key}`}
                value={reflection[f.key]}
                onChange={(e) => setReflection((p) => ({ ...p, [f.key]: e.target.value }))}
                rows={2}
                placeholder={f.placeholder}
                className={css.shortArea}
              />
              <div>
                <button
                  type="button"
                  className="btn sm primary"
                  disabled={savingField === f.key}
                  onClick={() => void patch({ [f.key]: reflection[f.key] }, f.key, true)}
                >
                  {savingField === f.key ? "Saving…" : "Submit"}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

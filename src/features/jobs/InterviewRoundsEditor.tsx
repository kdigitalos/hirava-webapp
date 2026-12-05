"use client";

// Interview rounds, styled after the approved prototype (new screens/job-new.html and job-detail.html):
// round chips in the shared `.rflow` strip, one `.rrow`-style row per round, a −/+ stepper.
import { useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";
import styles from "./InterviewRounds.module.css";
import { classicRounds, defaultRounds, cleanRounds, isAiRound, MAX_ROUNDS, ROUND_NAME_MAX, ROUND_TYPES, roundLabels, savedRounds,
  type InterviewRound, type RoundType } from "./rounds";

const roundIcons: Record<RoundType, string> = {
  ai_video: "video", ai_audio: "spark", face_to_face: "users", tr1: "target", tr2: "target",
  video: "video", voice: "phone", whatsapp: "msg", telephonic: "phone",
};
const editableStatuses = ["draft", "submitted", "approved", "published"];

export function RoundIcon({ type, size = 14 }: { type: RoundType; size?: number }) {
  return <HvIcon name={roundIcons[type]} size={size} />;
}

/** Chips "L1 AI screening → L2 Technical round → …". */
export function RoundFlow({ rounds, label = "Interview flow" }: { rounds: InterviewRound[]; label?: string }) {
  return <ol className={`rflow ${styles.flow}`} aria-label={label}>
    {rounds.map((round, index) => <li key={index} className="contents">
      {index > 0 && <span className="ar" aria-hidden="true">→</span>}
      <span className="rc" style={{ animationDelay: `${index * 40}ms` }}>
        <i>L{index + 1}</i><RoundIcon type={round.type} />
        {round.name.trim() ? <>{round.name.trim()} <span className={`rtype ${isAiRound(round.type) ? "ai" : ""}`}>{roundLabels[round.type]}</span></>
          : roundLabels[round.type]}
      </span>
    </li>)}
  </ol>;
}

/** "Rounds [−] 3 [+] of 4 max". */
function RoundStepper({ rounds, onChange, idPrefix }: { rounds: InterviewRound[]; onChange: (rounds: InterviewRound[]) => void; idPrefix: string }) {
  return <div className={styles.count}>
    <span id={`${idPrefix}-count-label`}>Rounds</span>
    <div className={styles.stepper} role="group" aria-labelledby={`${idPrefix}-count-label`}>
      <button type="button" aria-label="Fewer rounds" disabled={rounds.length <= 1} onClick={() => onChange(rounds.slice(0, -1))}>−</button>
      <output aria-live="polite">{rounds.length}</output>
      <button type="button" aria-label="More rounds" disabled={rounds.length >= MAX_ROUNDS} onClick={() => onChange([...rounds, { type: "video", name: "" }])}>+</button>
    </div>
    <small>of {MAX_ROUNDS} max</small>
  </div>;
}

/** Controlled editor: number of rounds (1–4), type and optional name per round, reorder and remove. */
export function InterviewRoundsEditor({ rounds, onChange, idPrefix = "round", showStepper = true }: {
  rounds: InterviewRound[]; onChange: (rounds: InterviewRound[]) => void; idPrefix?: string; showStepper?: boolean;
}) {
  function update(index: number, patch: Partial<InterviewRound>) {
    onChange(rounds.map((round, i) => {
      if (i !== index) return round;
      // Changing the type drops a name that is still a built-in default ("AI screening" on a TR1 round was misleading).
      const defaultName = [...defaultRounds(), ...classicRounds()].some(d => d.name === round.name.trim());
      return { ...round, ...patch, ...(patch.type && patch.type !== round.type && defaultName && patch.name === undefined ? { name: "" } : {}) };
    }));
  }
  function move(index: number, step: number) {
    const next = [...rounds];
    [next[index], next[index + step]] = [next[index + step], next[index]];
    onChange(next);
  }
  return <>
    {showStepper && <div style={{ marginBottom: 12 }}><RoundStepper rounds={rounds} onChange={onChange} idPrefix={idPrefix} /></div>}
    <RoundFlow rounds={rounds} label="Preview of the interview flow" />
    <ol className={styles.rows}>
      {rounds.map((round, index) => <li key={index} className={styles.row}>
        <span className={`${styles.level} ${isAiRound(round.type) ? styles.ai : ""}`} aria-label={`Level ${index + 1}`}>L{index + 1}</span>
        <div className="f"><label htmlFor={`${idPrefix}-${index}-type`}>Interview type</label>
          <select id={`${idPrefix}-${index}-type`} data-ui="field" value={round.type} className="input"
            onChange={event => update(index, { type: event.target.value as RoundType })}>
            {ROUND_TYPES.map(type => <option key={type} value={type}>{roundLabels[type]}</option>)}
          </select></div>
        <div className="f"><label htmlFor={`${idPrefix}-${index}-name`}>Round name (optional)</label>
          <input id={`${idPrefix}-${index}-name`} data-ui="field" value={round.name} maxLength={ROUND_NAME_MAX} className="input"
            placeholder={`e.g. ${roundLabels[round.type]}`} onChange={event => update(index, { name: event.target.value })} /></div>
        <div className={styles.controls}>
          <button type="button" className="ibtn" title="Move up" aria-label={`Move L${index + 1} up`} disabled={index === 0} onClick={() => move(index, -1)}><HvIcon name="down" className={styles.flip} /></button>
          <button type="button" className="ibtn" title="Move down" aria-label={`Move L${index + 1} down`} disabled={index === rounds.length - 1} onClick={() => move(index, 1)}><HvIcon name="down" /></button>
          <button type="button" title="Remove round" aria-label={`Remove L${index + 1}`} className={`ibtn ${styles.remove}`} disabled={rounds.length <= 1}
            onClick={() => onChange(rounds.filter((_, i) => i !== index))}><HvIcon name="trash" /></button>
        </div>
      </li>)}
    </ol>
    <p className={styles.hint}>AI rounds create a private interview link for the candidate. Other rounds are scheduled with a date, time and panel, or the candidate picks a time.</p>
  </>;
}

/**
 * Rounds section of the job form. `initial` is null for an existing job that has none stored (it keeps the
 * classic four stages until the recruiter sets rounds up), so saving that job does not change its flow.
 * The chosen rounds are posted with the form as JSON in `interview_rounds_json` (empty = leave as stored).
 */
export function InterviewRoundsField({ initial }: { initial: InterviewRound[] | null }) {
  const [rounds, setRounds] = useState<InterviewRound[] | null>(initial);
  return <section className="card" aria-labelledby="interview-rounds-title">
    <input type="hidden" name="interview_rounds_json" value={rounds ? JSON.stringify(cleanRounds(rounds)) : ""} />
    <div className="ch"><h3 id="interview-rounds-title">Interview rounds</h3>
      <p>Choose how many rounds this job has and the type of each. Every candidate goes through them in order.</p>
      {rounds && <div className="r"><RoundStepper rounds={rounds} onChange={setRounds} idPrefix="job-round" /></div>}
    </div>
    {rounds ? <InterviewRoundsEditor rounds={rounds} onChange={setRounds} idPrefix="job-round" showStepper={false} />
      : <div className={styles.classic}>
        <span>This job uses the classic four stages: {classicRounds().map(round => round.name).join(" → ")}.</span>
        <button type="button" className="btn sm" onClick={() => setRounds(classicRounds())}>Set up interview rounds</button>
      </div>}
  </section>;
}

type Job = { id: string; version: number; status: string; job_details: Record<string, unknown> };

/** Overview card: the job's interview flow, changeable until the job closes. */
export function JobInterviewRounds({ job, canEdit, onSaved }: { job: Job; canEdit: boolean; onSaved: (job: Job) => void }) {
  const stored = savedRounds(job.job_details);
  const shown = stored ?? classicRounds();
  const [draft, setDraft] = useState<InterviewRound[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const editable = canEdit && editableStatuses.includes(job.status);

  async function save() {
    if (!draft) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch(`/api/v1/rms/requisitions/${job.id}/interview-rounds`, { method: "PUT", cache: "no-store",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expected_version: job.version, rounds: cleanRounds(draft) }) });
      const value = await response.json().catch(() => ({}));
      if (!response.ok) {
        const detail = Array.isArray(value.detail) ? value.detail.map((d: { msg?: string }) => String(d.msg ?? "").replace(/^Value error, /, "")).join(" ") : value.detail;
        throw new Error(typeof detail === "string" && detail ? detail : "We couldn't save the interview rounds. Please try again.");
      }
      setDraft(null); setMessage("Interview rounds saved.");
      onSaved(value as Job);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="card" aria-labelledby={`rounds-${job.id}`}>
    <div className="ch"><h3 id={`rounds-${job.id}`}>Interview rounds</h3>
      <p>{stored ? `${stored.length} round${stored.length === 1 ? "" : "s"}. Every candidate goes through them in order.`
        : "No rounds set for this job, so it uses the classic four stages."}</p>
      {editable && !draft && <div className="r"><button type="button" data-ui="button" className="more" onClick={() => { setDraft(shown.map(round => ({ ...round }))); setMessage(""); setError(""); }}>Change rounds</button></div>}
    </div>
    {draft ? <fieldset disabled={busy} style={{ border: 0, padding: 0, margin: 0, minWidth: 0 }}>
      <InterviewRoundsEditor rounds={draft} onChange={setDraft} idPrefix={`job-${job.id}-round`} />
      <div className={styles.actions}>
        <button type="button" data-ui="button" data-variant="primary" className="btn sm primary" onClick={() => void save()}>{busy ? "Saving…" : "Save rounds"}</button>
        <button type="button" data-ui="button" className="btn sm" onClick={() => { setDraft(null); setError(""); }}>Cancel</button>
      </div>
    </fieldset> : <RoundFlow rounds={shown} />}
    {error && <div role="alert" className="info red" style={{ marginTop: 12 }}><HvIcon name="alert" />{error}</div>}
    {message && <div role="status" className="info green" style={{ marginTop: 12 }}><HvIcon name="check" />{message}</div>}
  </section>;
}

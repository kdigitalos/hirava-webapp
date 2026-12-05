import { Check, CalendarDays, Sparkles } from "lucide-react";
import { type InterviewRound, roundTitle, roundTypeLabel, scheduledLevels } from "@/components/interviews/interviewRounds";
import ui from "./HiringFlowList.module.css";

type InterviewRecord = { id?: number; candidateId?: number; S2?: unknown; S3?: unknown; S4?: unknown };

/** Horizontal stepper of the job's interview rounds. The next round's action depends on its type. */
export default function HiringFlowList({ rounds, l1, candidateOverallStatus, onSchedule, onAiLink, disabled }: {
  rounds: InterviewRound[]; l1?: InterviewRecord; candidateOverallStatus: string;
  onSchedule: (round: InterviewRound) => void; onAiLink: (round: InterviewRound) => void; disabled?: boolean;
}) {
  const scheduled = scheduledLevels(l1);
  const next = rounds.findIndex((_, index) => !scheduled[index]);
  const blocked = disabled || candidateOverallStatus === "Rejected";
  // Once an offer is out (or the candidate is hired) further rounds are not needed, so no scheduling prompts.
  const closed = candidateOverallStatus === "Offered" || candidateOverallStatus === "Hired";
  const hasRecord = Boolean(l1?.id || l1?.candidateId);
  return <ol className={ui.flow} aria-label="Interview rounds">{rounds.map((round, index) => {
    const done = Boolean(scheduled[index]), current = index === next;
    const state = done ? "done" : current && !closed ? "ready" : "upcoming";
    const status = done ? "Round scheduled" : closed ? "Not needed" : current ? (round.ai ? "Ready to send link" : "Ready to schedule") : "Upcoming stage";
    const showActions = !closed && (current || (done && round.ai));
    return <li key={`${round.level}-${round.type}`} className={ui.step} data-state={state}>
      <span className={ui.dot} aria-hidden="true">{done ? <Check size={13}/> : round.level}</span>
      <div className={ui.body}>
        <h3 className={ui.title}>L{round.level} · {roundTitle(round)}</h3>
        <span className={ui.chip} data-ai={round.ai}>{round.ai && <Sparkles size={11}/>}{roundTypeLabel(round.type)}</span>
        <p className={ui.status}>{status}</p>
        {showActions && <div className={ui.actions}>
          {round.ai && <button data-ui="button" type="button" className={current ? "record-primary" : "record-secondary"} onClick={() => onAiLink(round)} disabled={blocked}><Sparkles size={12}/>{done ? "AI interview link" : "Create AI interview link"}</button>}
          {current && (!round.ai || hasRecord) && <button data-ui="button" type="button" className={round.ai ? "record-secondary" : "record-primary"} onClick={() => onSchedule(round)} disabled={blocked}><CalendarDays size={12}/>{round.ai ? "Schedule slot" : "Schedule"}</button>}
        </div>}
      </div>
    </li>;
  })}</ol>;
}

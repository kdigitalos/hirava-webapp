"use client";
import { copyToClipboard, encodeBase64 } from "../CommonData";
import { RoundFeedback, usePanelTasks } from "@/features/jobs/RoundFeedback";
import { toast } from "react-toastify";
import { HvIcon } from "@/features/hv/HvIcon";

import { VoiceInterviewPanel } from "@/features/jobs/VoiceInterviewPanel";
import { type InterviewRound, readRounds, roundTitle, roundTypeLabel, scheduledLevels } from "./interviewRounds";

type Interview = { id?: number; candidateName?: string; jobId?: number; candidateId?: number; S2?: unknown; S3?: unknown; S4?: unknown; hiringFlow?: string; interviewRounds?: unknown };
type Feedback = { id: number; level: number };
interface Props {
  showVoiceInterview?: boolean;
  /** The job's rounds; read from `data.interviewRounds` when omitted. */
  rounds?: InterviewRound[];
  data?: Interview;
  feedback?: Feedback[];
  feedbackLoading?: boolean;
  feedbackError?: boolean;
  handelOnSchedule: () => void;
  handelOnFeedBack: (level: string) => void;
  handelOnShowFeedbackDetails: (level: string) => void;
}
export default function InterviewFeedback({ data, feedback = [], feedbackLoading, feedbackError, handelOnSchedule, handelOnFeedBack, handelOnShowFeedbackDetails, showVoiceInterview = true, rounds: jobRounds }: Props) {
  const panel = usePanelTasks(data?.id, `${data?.S2}-${data?.S3}-${data?.S4}`);
  const levels = scheduledLevels({ id: data?.id, S2: data?.S2, S3: data?.S3, S4: data?.S4 });
  // Labels keep the "L<n> " prefix: the feedback handlers read the level from it.
  const rounds = (jobRounds?.length ? jobRounds : readRounds(data?.interviewRounds, data?.hiringFlow)).map((round, index) => ({ ...round, label: `L${round.level} ${roundTitle(round)}`, typeLabel: roundTypeLabel(round.type), scheduled: Boolean(levels[index]) }));
  const scheduled = rounds.filter(item => item.scheduled).length;
  const submitted = rounds.filter((item, index) => item.scheduled && (feedback.some(row => row.level === index + 1) || panel.tasks.some(t => t.level === index + 1 && t.current_round && t.status === "submitted"))).length;
  async function getLink(level: number) {
    const encoded = encodeBase64(JSON.stringify({ id: data?.id, candidateName: data?.candidateName, jobId: data?.jobId, candidateId: data?.candidateId, interviewLevel: `L${level}` }));
    try { await copyToClipboard(`${window.location.origin}/RMS/feedback/apply/${encoded}`); toast.success("Feedback link copied."); }
    catch { toast.error("Unable to copy feedback link."); }
  }
  return <div>
    {/* Rounds in the prototype's .round cards (new screens/interview-detail.html); same statuses, actions and links. */}
    <div className="ch">
      <h3>Interview feedback</h3>
      {feedbackLoading ? <p role="status">Loading feedback status...</p> : feedbackError ? <p role="alert" style={{ color: "var(--red)" }}>Unable to load feedback. Refresh this page before adding or editing.</p> : <p>{submitted} of {scheduled} scheduled rounds have feedback. {scheduled - submitted} still need a submission.</p>}
      <div className="r"><button type="button" className="btn sm" onClick={panel.refresh}><HvIcon name="refresh" />Refresh interviewer feedback</button></div>
    </div>
    <p style={{ fontSize: 12, color: "var(--muted)", marginBottom: 12 }}>Select interviewers when scheduling. Their feedback and reminders appear in the corresponding round below.</p>
    {panel.error && <div role="alert" className="info red" style={{ marginBottom: 10 }}><HvIcon name="alert" />{panel.error}</div>}
    {rounds.map((item, index) => {
      const tasks = panel.tasks.filter(t => t.level === index + 1);
      const assigned = tasks.some(t => t.current_round && t.status !== "cancelled");
      const saved = feedback.some(row => row.level === index + 1);
      const status = !item.scheduled ? "Not scheduled" : feedbackLoading || feedbackError ? "Feedback status unavailable" : assigned ? "See interviewer responses below" : saved ? "Feedback submitted" : "Awaiting feedback";
      const tone = !item.scheduled ? "grey" : feedbackLoading || feedbackError ? "red" : assigned ? "blue" : saved ? "green" : "amber";
      return <div key={item.label} className="round">
        <div className="h">
          <b>{item.label}</b>
          <span className={`rtype ${item.ai ? "ai" : ""}`}><HvIcon name={item.ai ? "video" : "users"} />{item.typeLabel}</span>
          <span className={`chip ${tone}`}>{status}</span>
          <span style={{ flex: 1 }} />
          {item.scheduled && (saved || (panel.loaded && !panel.error && !assigned)) && <>
            {saved && <button type="button" className="btn sm" onClick={() => handelOnShowFeedbackDetails(item.label)}>View feedback</button>}
            <button type="button" className={saved ? "btn sm" : "btn sm primary"} disabled={feedbackLoading || feedbackError} onClick={() => handelOnFeedBack(item.label)}>{saved ? "Edit saved round feedback" : "Add feedback"}</button>
            <button type="button" className="btn sm" onClick={() => void getLink(index + 1)}>Copy feedback link</button>
          </>}
        </div>
        {showVoiceInterview && item.ai && data?.id && <div style={{ marginTop: 10 }}><VoiceInterviewPanel key={`${data.id}-${item.level}`} interviewId={data.id} mode={item.type === "ai_audio" ? "audio" : "video"} title={`AI interview · L${item.level}`} /></div>}
        {item.scheduled && data?.id && panel.loaded && !panel.error && <div className="task"><RoundFeedback interviewId={data.id} level={index + 1} tasks={tasks} refresh={panel.refresh} /></div>}
      </div>;
    })}
    {data?.id && scheduled < rounds.length && <button type="button" className="btn primary sm" style={{ marginTop: 12 }} onClick={handelOnSchedule}>Schedule next round</button>}
  </div>;
}

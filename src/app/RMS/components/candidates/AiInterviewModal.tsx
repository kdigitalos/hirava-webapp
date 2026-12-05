"use client";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { VoiceInterviewPanel } from "@/features/jobs/VoiceInterviewPanel";
import { type InterviewRound, roundTitle } from "@/components/interviews/interviewRounds";

/** Create and review AI interview links for a candidate's interview, from the hiring-flow stepper. */
export default function AiInterviewModal({ round, interviewId, candidateName, onClose }: {
  round: InterviewRound | null; interviewId?: number; candidateName: string; onClose: () => void;
}) {
  return <Dialog open={Boolean(round && interviewId)} onOpenChange={open => { if (!open) onClose(); }}>
    <DialogContent className="overflow-y-auto bg-white max-h-[85vh] max-w-[min(760px,94vw)] rounded-[20px] p-6">
      <DialogTitle className="border-b border-b-[#ece6f5] pb-3">{round ? `L${round.level} · ${roundTitle(round)}` : "AI interview"}<span className="block text-xs font-normal text-slate-500 mt-1">{candidateName}</span></DialogTitle>
      {round && interviewId && <VoiceInterviewPanel key={`${interviewId}-${round.level}`} interviewId={interviewId} defaultOpen mode={round.type === "ai_audio" ? "audio" : "video"} />}
    </DialogContent>
  </Dialog>;
}

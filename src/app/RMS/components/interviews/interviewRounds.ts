/** Interview rounds configured per job (GET /api/candidate, /api/interview return them as `interviewRounds`). */
export type InterviewRound = { level: number; type: string; name: string; label: string; ai: boolean; configured?: boolean };

export const ROUND_TYPE_LABELS: Record<string, string> = {
  ai_video: "AI interview (video)", ai_audio: "AI interview (audio)", face_to_face: "Face to face",
  tr1: "TR1 · Technical round 1", tr2: "TR2 · Technical round 2", video: "Video call",
  voice: "Voice call", whatsapp: "WhatsApp call", telephonic: "Telephonic",
};

/** The classic stages, used when the backend sends no rounds (matches the backend's CLASSIC_ROUNDS). */
const CLASSIC: [string, string][] = [["telephonic", "Telephonic screening"], ["video", "Technical interview"], ["face_to_face", "HR round"], ["face_to_face", "Hiring decision"]];

export const isAiRound = (type?: string) => type === "ai_video" || type === "ai_audio";
export const roundTitle = (round: InterviewRound) => round.name || round.label || ROUND_TYPE_LABELS[round.type] || "Interview";
export const roundTypeLabel = (type?: string) => ROUND_TYPE_LABELS[type || ""] || "Interview";

/** Label for the schedule form's platform field, by round type. */
export function platformLabel(type?: string) {
  if (type === "face_to_face") return "Location";
  if (type === "whatsapp") return "WhatsApp number";
  if (type === "telephonic" || type === "voice") return "Phone number";
  return "Meeting Platform";
}

/** Normalise the backend's rounds; fall back to the classic stages (limited by the legacy hiring-flow string). */
export function readRounds(value: unknown, hiringFlow?: string): InterviewRound[] {
  if (Array.isArray(value) && value.length) {
    return value.slice(0, 4).map((item, index) => {
      const row = (item && typeof item === "object" ? item : {}) as Partial<InterviewRound>;
      const type = String(row.type || "video");
      return { level: Number(row.level) || index + 1, type, name: String(row.name || ""), label: String(row.label || roundTypeLabel(type)), ai: row.ai ?? isAiRound(type), configured: row.configured };
    });
  }
  const count = Math.min(4, hiringFlow?.split("-").filter(Boolean).length || 4);
  return CLASSIC.slice(0, count).map(([type, name], index) => ({ level: index + 1, type, name, label: roundTypeLabel(type), ai: false, configured: false }));
}

/** Which levels hold a schedule: the interview record is L1, S2..S4 are L2..L4. */
export function scheduledLevels(record?: { id?: unknown; candidateId?: unknown; S2?: unknown; S3?: unknown; S4?: unknown }) {
  return [Boolean(record?.id || record?.candidateId), Boolean(record?.S2), Boolean(record?.S3), Boolean(record?.S4)];
}

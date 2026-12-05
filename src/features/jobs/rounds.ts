/** Interview rounds configured per job (job_details.interview_rounds). Mirrors new-backend recruiting/interview_rounds.py. */

export const ROUND_TYPES = ["ai_video", "ai_audio", "face_to_face", "tr1", "tr2", "video", "voice", "whatsapp", "telephonic"] as const;
export type RoundType = (typeof ROUND_TYPES)[number];
export type InterviewRound = { type: RoundType; name: string };

/** Existing interview storage holds four levels (L1..L4). */
export const MAX_ROUNDS = 4;
export const ROUND_NAME_MAX = 80;

export const roundLabels: Record<RoundType, string> = {
  ai_video: "AI interview (video)", ai_audio: "AI interview (audio)", face_to_face: "Face to face",
  tr1: "TR1 · Technical round 1", tr2: "TR2 · Technical round 2", video: "Video call",
  voice: "Voice call", whatsapp: "WhatsApp call", telephonic: "Telephonic",
};

export const isAiRound = (type: RoundType) => type === "ai_video" || type === "ai_audio";

export const defaultRounds = (): InterviewRound[] => [
  { type: "ai_video", name: "AI screening" }, { type: "tr1", name: "Technical round" }, { type: "face_to_face", name: "HR discussion" },
];

/** What the server uses for jobs that have no rounds configured. */
export const classicRounds = (): InterviewRound[] => [
  { type: "telephonic", name: "Telephonic screening" }, { type: "video", name: "Technical interview" },
  { type: "face_to_face", name: "HR round" }, { type: "face_to_face", name: "Hiring decision" },
];

const isRoundType = (value: unknown): value is RoundType => ROUND_TYPES.includes(value as RoundType);

/** Rounds stored on a job, or null when the job has none (it then uses the classic four stages). */
export function savedRounds(details: Record<string, unknown> | undefined): InterviewRound[] | null {
  const value = details?.interview_rounds;
  if (!Array.isArray(value) || !value.length) return null;
  const rounds = value.filter((item): item is { type: RoundType; name?: unknown } => !!item && typeof item === "object" && isRoundType(item.type))
    .slice(0, MAX_ROUNDS).map(item => ({ type: item.type, name: typeof item.name === "string" ? item.name : "" }));
  return rounds.length ? rounds : null;
}

/** Payload shape: trimmed names within the server limit. */
export const cleanRounds = (rounds: InterviewRound[]): InterviewRound[] =>
  rounds.slice(0, MAX_ROUNDS).map(round => ({ type: round.type, name: round.name.trim().slice(0, ROUND_NAME_MAX) }));

export const roundTitle = (round: InterviewRound) => round.name.trim() || roundLabels[round.type];

/** "L1 AI interview (video) → L2 TR1 · Technical round 1 → …" for read-only lists. */
export const roundsSummary = (rounds: InterviewRound[]) =>
  rounds.map((round, index) => `L${index + 1} ${roundTitle(round)}${round.name.trim() ? ` (${roundLabels[round.type]})` : ""}`).join(" → ");

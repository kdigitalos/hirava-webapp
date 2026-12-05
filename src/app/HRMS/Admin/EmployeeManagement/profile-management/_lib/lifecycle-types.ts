export type LifecycleStageKey = "ONBOARDING" | "PROBATION" | "CONFIRMATION";
export type LifecycleStageStatus = "COMPLETED" | "ACTIVE" | "UPCOMING";

export type LifecycleStage = {
  key: LifecycleStageKey;
  label: string;
  status: LifecycleStageStatus;
  reachedOn: string | null;
};

export type LifecycleEventKind =
  | "JOINED"
  | "ONBOARDING_COMPLETED"
  | "PROBATION_COMPLETED"
  | "CONFIRMED"
  | "OTHER";

export type LifecycleTimelineEntry = {
  id: string;
  kind: LifecycleEventKind;
  title: string;
  occurredOn: string;
  bullets: string[];
};

export type LifecycleResponse = {
  employeeId: string;
  stages: LifecycleStage[];
  timeline: LifecycleTimelineEntry[];
};

export const LIFECYCLE_EVENT_KIND_OPTIONS: { value: LifecycleEventKind; label: string }[] = [
  { value: "JOINED", label: "Joined" },
  { value: "ONBOARDING_COMPLETED", label: "Onboarding Completed" },
  { value: "PROBATION_COMPLETED", label: "Probation Completed" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "OTHER", label: "Other" },
];

export function formatTimelineDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

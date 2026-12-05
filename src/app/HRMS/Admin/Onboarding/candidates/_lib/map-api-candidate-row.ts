import { formatIsoDateToDisplay } from "./candidates-format";
import type { CandidateDetailsStored } from "./candidate-details-stored";
import type { CandidateRow, CandidateStatus, ChecklistItem } from "./candidates-types";

export type OnboardingCandidateApiRow = {
  id: string;
  email: string;
  name: string;
  roleLabel: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  details: unknown;
};

function asDetails(raw: unknown): CandidateDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as CandidateDetailsStored;
}

function dbStatusToUi(status: string): CandidateStatus {
  switch (status) {
    case "INVITED":
      return "invited";
    case "IN_PROGRESS":
      return "in_progress";
    case "COMPLETED":
      return "completed";
    case "WITHDRAWN":
      return "withdrawn";
    default:
      return "invited";
  }
}

function relativeActivity(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return "—";
  const diffMs = Date.now() - t;
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(diffMs / 86_400_000);
  if (days < 1) return "Today";
  if (days === 1) return "1 day";
  return `${days} days`;
}

export function mapApiCandidateRow(row: OnboardingCandidateApiRow): CandidateRow {
  const d = asDetails(row.details);
  const startDateIso =
    d.startDateIso && d.startDateIso.length >= 8
      ? d.startDateIso
      : row.createdAt.slice(0, 10);

  const nameFromDetails =
    (typeof d.fullName === "string" && d.fullName.trim()) ||
    (typeof d.candidateName === "string" && d.candidateName.trim()) ||
    "";
  const nameFromRow = typeof row.name === "string" ? row.name.trim() : "";
  const resolvedName = nameFromDetails || nameFromRow;

  return {
    recordId: row.id,
    candidateId: d.displayCandidateId ?? row.id.slice(0, 8).toUpperCase(),
    email: row.email,
    name: resolvedName || "—",
    startDate: formatIsoDateToDisplay(startDateIso),
    startDateIso,
    // Joiners created by "Convert to employee" in RMS only store the labels; the edit form selects by name, so fall back to them.
    department: d.department || (d.departmentLabel && d.departmentLabel !== "—" ? d.departmentLabel : ""),
    departmentLabel: d.departmentLabel ?? "—",
    role: d.role || d.roleLabel || row.roleLabel || "",
    roleLabel: d.roleLabel ?? row.roleLabel ?? "—",
    template: d.template ?? "—",
    probationPolicy: d.probationPolicy ?? "",
    probationLabel: d.probationLabel ?? "—",
    manager: d.manager ?? "",
    managerLabel: d.managerLabel ?? "—",
    description: d.description ?? "",
    status: dbStatusToUi(row.status),
    lastActivity: relativeActivity(row.updatedAt ?? row.createdAt),
    checklist: Array.isArray((d as { checklist?: unknown }).checklist) ? (d as { checklist: ChecklistItem[] }).checklist : [],
  };
}

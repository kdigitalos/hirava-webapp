import type { EmployeeStatus } from "@/generated/prisma/client";
import { initialsOf } from "@/lib/initials";

export type EmployeeDetailsStored = {
  userName?: string;
  address?: string;
  location?: string;
  manager?: string;
  accountHolderName?: string;
  accountNumber?: string;
  bankName?: string;
  branchName?: string;
  employeePhoto?: string;
};

export type ApiEmployeeRow = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  status: EmployeeStatus;
  employeeDetails: unknown;
  department: { id: string; name: string } | null;
  jobTitle: { id: string; name: string } | null;
  /** Reports-to employee's name, else the typed manager (same rule as the profile and probation pages). */
  managerName?: string | null;
  /** An active or extended probation record exists. */
  onProbation?: boolean;
};

export type DirectoryEmpStatus = "Active" | "Probation" | "On leave" | "Inactive";

export type DirectoryEmployee = {
  id: string;
  name: string;
  empId: string;
  avatarPhoto?: string;
  initials: string;
  avatarColor: string;
  department: string;
  role: string;
  status: DirectoryEmpStatus;
  location: string;
  manager: string;
};

const AVATAR_PALETTES = [
  "bg-blue-200 text-blue-700",
  "bg-green-200 text-green-700",
  "bg-orange-200 text-orange-700",
  "bg-slate-200 text-slate-700",
  "bg-pink-200 text-pink-700",
  "bg-amber-200 text-amber-700",
  "bg-cyan-200 text-cyan-700",
  "bg-violet-200 text-violet-700",
  "bg-teal-200 text-teal-700",
  "bg-indigo-200 text-indigo-700",
];

function pickAvatarClass(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) | 0;
  }
  return AVATAR_PALETTES[Math.abs(h) % AVATAR_PALETTES.length]!;
}

function mapDbStatus(s: EmployeeStatus): DirectoryEmpStatus {
  switch (s) {
    case "ACTIVE":
      return "Active";
    case "PROBATION":
      return "Probation";
    case "ON_LEAVE":
      return "On leave";
    case "TERMINATED":
      return "Inactive";
    default:
      return "Active";
  }
}

function parseDetails(raw: unknown): EmployeeDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as EmployeeDetailsStored;
}

export function mapApiEmployeeToDirectoryRow(row: ApiEmployeeRow): DirectoryEmployee {
  const details = parseDetails(row.employeeDetails);
  const name = `${row.firstName} ${row.lastName}`.trim();
  const initials = initialsOf(row.firstName, row.lastName);
  const rel = details.employeePhoto?.trim();
  const avatarPhoto = rel ? `/api/uploads/${rel.replace(/^\/+/, "")}` : undefined;
  return {
    id: row.id,
    name,
    empId: row.employeeCode,
    avatarPhoto,
    initials,
    avatarColor: pickAvatarClass(row.id),
    department: row.department?.name ?? "—",
    role: row.jobTitle?.name ?? "—",
    status: row.status === "ACTIVE" && row.onProbation ? "Probation" : mapDbStatus(row.status),
    location: details.location?.trim() || "—",
    manager: row.managerName?.trim() || details.manager?.trim() || "—",
  };
}

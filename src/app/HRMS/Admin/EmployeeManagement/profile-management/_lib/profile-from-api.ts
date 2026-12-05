import type { EmployeeDetailsStored } from "@/app/Admin/EmployeeManagement/employee-directory/_lib/map-employee-directory-row";
import type { EmployeeStatus } from "@/generated/prisma/client";

import { formatEmployeeCodeDisplay, type ProfileBasicInfoForm } from "./profile-cards-data";
import { initialsOf } from "@/lib/initials";

export type ApiEmployeeProfileRow = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  employeeDetails: unknown;
  hireDate: string | null;
  status: EmployeeStatus;
  department: { name: string } | null;
  jobTitle: { name: string } | null;
  user: { picture: string | null } | null;
};

function parseDetails(raw: unknown): EmployeeDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as EmployeeDetailsStored;
}

function formatHireDdMmYyyy(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const day = String(d.getUTCDate()).padStart(2, "0");
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const y = d.getUTCFullYear();
  return `${day}/${month}/${y}`;
}

export function buildBasicInfoFormFromApi(row: ApiEmployeeProfileRow): ProfileBasicInfoForm {
  const details = parseDetails(row.employeeDetails);
  const name = `${row.firstName} ${row.lastName}`.trim();
  const email = row.email?.trim() || "";
  const phone = row.phone?.trim() || "";

  return {
    cardName: name,
    jobTitle: row.jobTitle?.name?.trim() || "—",
    employeeCode: formatEmployeeCodeDisplay(row.employeeCode),
    dateOfJoin: formatHireDdMmYyyy(row.hireDate),
    fullName: (details as { displayFullName?: string }).displayFullName?.trim() || name,
    displayName: (details as { displayName?: string }).displayName?.trim() || name,
    gender: (details as { gender?: string }).gender?.trim() || "",
    country: (details as { country?: string }).country?.trim() || "",
    state: (details as { state?: string }).state?.trim() || "",
    language: (details as { language?: string }).language?.trim() || "",
    timeZone:
      (details as { timeZone?: string }).timeZone?.trim() ||
      "",
    personalEmail: email,
    phoneMasked: phone,
    currentAddressMasked: details.address?.trim() || "",
    permanentAddressMasked: (details as { permanentAddress?: string }).permanentAddress?.trim() || "",
    emergencyRelation: (details as { emergencyRelation?: string }).emergencyRelation?.trim() || "",
    emergencyNameMasked: (details as { emergencyContactName?: string }).emergencyContactName?.trim() || "",
    emergencyPhoneMasked: (details as { emergencyContactPhone?: string }).emergencyContactPhone?.trim() || "",
  };
}

export function apiRowToProfileCard(row: ApiEmployeeProfileRow): {
  id: string;
  name: string;
  empId: string;
  role: string;
  department: string;
  location: string;
  status: "Active" | "Probation" | "Onboarding" | "Inactive";
  avatarPhoto?: string;
  initials: string;
  avatarColor: string;
} {
  const details = parseDetails(row.employeeDetails);
  const name = `${row.firstName} ${row.lastName}`.trim();
  const initials = initialsOf(row.firstName, row.lastName);
  const rel = details.employeePhoto?.trim();
  const palettes = [
    "bg-blue-200 text-blue-700",
    "bg-green-200 text-green-700",
    "bg-orange-200 text-orange-700",
    "bg-slate-200 text-slate-700",
    "bg-pink-200 text-pink-700",
  ];
  let h = 0;
  for (let i = 0; i < row.id.length; i++) {
    h = (h * 31 + row.id.charCodeAt(i)) | 0;
  }
  const avatarColor = palettes[Math.abs(h) % palettes.length]!;
  let status: "Active" | "Probation" | "Onboarding" | "Inactive" = "Active";
  switch (row.status) {
    case "PROBATION":
      status = "Probation";
      break;
    case "ON_LEAVE":
    case "TERMINATED":
      status = "Inactive";
      break;
    default:
      status = "Active";
  }

  return {
    id: row.id,
    name,
    empId: row.employeeCode,
    role: row.jobTitle?.name ?? "—",
    department: row.department?.name ?? "—",
    location: details.location?.trim() || "—",
    status,
    avatarPhoto: rel ? `/api/uploads/${rel.replace(/^\/+/, "")}` : undefined,
    initials,
    avatarColor,
  };
}

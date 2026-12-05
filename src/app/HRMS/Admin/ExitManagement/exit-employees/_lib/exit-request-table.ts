import type { EmployeeDetailsStored } from "@/app/Admin/EmployeeManagement/employee-directory/_lib/map-employee-directory-row";
import { initialsOf } from "@/lib/initials";

export type ClearanceStatus = "Pending" | "In Progress" | "Completed";
export type FFStatus = "Pending" | "In Progress" | "Completed";

export type ExitEmployee = {
  id: string;
  name: string;
  empId: string;
  initials: string;
  avatarColor: string;
  avatarPhoto?: string;
  department: string;
  manager: string;
  joiningDate: string;
  noticeStart: string;
  exitDate: string;
  exitReason: string;
  exitType: string;
  clearance: ClearanceStatus;
  ff: FFStatus;
};

type ApiEmployee = {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  hireDate?: string | Date | null;
  employeeDetails?: unknown;
  department?: { name: string } | null;
  reportsToEmployee?: {
    firstName: string;
    lastName: string;
    employeeCode: string;
  } | null;
};

export type ApiFnfSettlementSlim = {
  status: string;
  updatedAt?: string | Date | null;
};

export type ApiExitRequestRow = {
  id: string;
  status: string;
  exitType: string | null;
  resignationDate: string | null;
  lastWorkingDate: string | null;
  reason: string | null;
  departmentEntered?: string | null;
  managerEntered?: string | null;
  clearanceJson?: unknown;
  fnfSettlements?: ApiFnfSettlementSlim[];
  employee: ApiEmployee;
};

const AVATAR_COLORS = [
  "bg-pink-200 text-pink-700",
  "bg-blue-200 text-blue-700",
  "bg-purple-200 text-purple-700",
  "bg-orange-200 text-orange-700",
  "bg-green-200 text-green-700",
  "bg-teal-200 text-teal-700",
  "bg-indigo-200 text-indigo-700",
] as const;

function initials(first: string, last: string) {
  return initialsOf(first, last);
}

function fmtDate(iso: string | Date | null | undefined): string {
  if (iso == null || iso === "") return "—";
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
}

function parseDetails(raw: unknown): EmployeeDetailsStored {
  if (!raw || typeof raw !== "object") return {};
  return raw as EmployeeDetailsStored;
}

/** Prefer column `hireDate`; else nested `work.hireDate` sometimes stored in `employeeDetails`. */
function hireDateIsoForDisplay(e: ApiEmployee): string | Date | null | undefined {
  if (e.hireDate != null && e.hireDate !== "") return e.hireDate;
  const raw = e.employeeDetails;
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const work = o.work;
  if (work && typeof work === "object") {
    const h = (work as Record<string, unknown>).hireDate;
    if (typeof h === "string" && h.trim()) return h.trim();
  }
  return null;
}

function departmentLabel(row: ApiExitRequestRow): string {
  const fromEmp = row.employee.department?.name?.trim();
  if (fromEmp) return fromEmp;
  const entered = row.departmentEntered?.trim();
  if (entered) return entered;
  return "—";
}

function managerLabel(row: ApiExitRequestRow): string {
  const rt = row.employee.reportsToEmployee;
  if (rt) {
    const n = `${rt.firstName ?? ""} ${rt.lastName ?? ""}`.trim();
    if (n) return n;
  }
  const fromDetails = parseDetails(row.employee.employeeDetails).manager?.trim();
  if (fromDetails) return fromDetails;
  const entered = row.managerEntered?.trim();
  if (entered) return entered;
  return "—";
}

function clearanceFromJsonOrStatus(
  status: string,
  clearanceJson: unknown,
): ClearanceStatus {
  if (status === "COMPLETED") return "Completed";
  if (
    clearanceJson &&
    typeof clearanceJson === "object" &&
    Array.isArray((clearanceJson as { departments?: unknown }).departments)
  ) {
    const depts = (clearanceJson as { departments: unknown[] }).departments;
    if (depts.length > 0) {
      const statuses = depts.map((d) => {
        if (!d || typeof d !== "object") return null;
        const v = (d as { status?: unknown }).status;
        return typeof v === "string" ? v : null;
      });
      if (statuses.every((s) => s === "Approved")) return "Completed";
      if (statuses.some((s) => s === "Approved" || s === "Rejected"))
        return "In Progress";
      return "Pending";
    }
  }
  switch (status) {
    case "IN_PROGRESS":
      return "In Progress";
    default:
      return "Pending";
  }
}

function ffFromSettlementsOrStatus(
  status: string,
  settlements: ApiFnfSettlementSlim[] | undefined,
): FFStatus {
  const latest = settlements?.[0]?.status;
  if (latest === "APPROVED" || latest === "COMPLETED") return "Completed";
  if (
    latest === "DRAFT" ||
    latest === "UNDER_REVIEW" ||
    latest === "OVERDUE"
  ) {
    return "In Progress";
  }
  if (status === "COMPLETED") return "Completed";
  return "Pending";
}

function colorForId(id: string): string {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[h % AVATAR_COLORS.length]!;
}

export function mapExitRequestToRow(row: ApiExitRequestRow): ExitEmployee {
  const e = row.employee;
  const name = `${e.firstName} ${e.lastName}`.trim() || "Employee";
  return {
    id: row.id,
    name,
    empId: e.employeeCode,
    initials: initials(e.firstName, e.lastName),
    avatarColor: colorForId(row.id),
    department: departmentLabel(row),
    manager: managerLabel(row),
    joiningDate: fmtDate(hireDateIsoForDisplay(e)),
    noticeStart: fmtDate(row.resignationDate),
    exitDate: fmtDate(row.lastWorkingDate),
    exitReason: row.reason?.trim() || "—",
    exitType: row.exitType?.trim() || "—",
    clearance: clearanceFromJsonOrStatus(row.status, row.clearanceJson),
    ff: ffFromSettlementsOrStatus(row.status, row.fnfSettlements),
  };
}

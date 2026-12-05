import type { LeaveHistoryLeaveKind, LeaveHistoryStatus } from "../leave-history-data";

export type LeaveTypeApi = {
  id: string;
  name: string;
  daysPerYear: number | null;
  colorHex: string | null;
};

export type LeaveBalanceApi = {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  year: number;
  balanceDays: number;
  leaveType: LeaveTypeApi;
};

export type LeaveRequestApi = {
  id: string;
  employeeId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED";
  reason: string | null;
  createdAt: string;
  leaveType?: LeaveTypeApi | null;
};

export type LeaveRequestsResponse = {
  requests: LeaveRequestApi[];
  pendingTotal: number;
};

export type BalanceTone = {
  bar: string;
  iconBg: string;
  iconColor: string;
};

const toneByKind: Record<LeaveHistoryLeaveKind, BalanceTone> = {
  sick: { bar: "bg-red-500", iconBg: "bg-red-50", iconColor: "text-red-500" },
  annual: { bar: "bg-blue-500", iconBg: "bg-blue-50", iconColor: "text-blue-500" },
  personal: { bar: "bg-violet-500", iconBg: "bg-violet-50", iconColor: "text-violet-600" },
  public: { bar: "bg-emerald-500", iconBg: "bg-emerald-50", iconColor: "text-emerald-600" },
};

const defaultTone: BalanceTone = {
  bar: "bg-slate-400",
  iconBg: "bg-slate-100",
  iconColor: "text-slate-500",
};

/** Map a LeaveType name to one of the legend dot kinds. */
export function leaveKindFromName(name: string): LeaveHistoryLeaveKind {
  const lower = name.toLowerCase();
  if (lower.includes("sick") || lower.includes("medical")) return "sick";
  if (lower.includes("public") || lower.includes("holiday")) return "public";
  if (lower.includes("personal") || lower.includes("maternity") || lower.includes("paternity")) return "personal";
  return "annual";
}

export function toneForLeaveType(name: string): BalanceTone {
  return toneByKind[leaveKindFromName(name)] ?? defaultTone;
}

export function leaveHistoryStatusFrom(api: LeaveRequestApi["status"]): LeaveHistoryStatus | "Rejected" | "Cancelled" {
  if (api === "APPROVED") return "Approved";
  if (api === "PENDING") return "Pending";
  if (api === "REJECTED") return "Rejected";
  return "Cancelled";
}

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Format an ISO date as DD-MM-YY (matching the existing static history rows). */
export function formatDdMmYy(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${String(d.getFullYear()).slice(-2)}`;
}

export function formatLeavePeriod(startIso: string, endIso: string): string {
  const start = formatDdMmYy(startIso);
  const end = formatDdMmYy(endIso);
  if (!end || start === end) return start;
  return `${start} to ${end}`;
}

/** Format an ISO datetime like "5-08-25 10.30 AM" (matches the existing UI). */
export function formatAppliedOn(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const dd = d.getDate();
  const mm = pad(d.getMonth() + 1);
  const yy = String(d.getFullYear()).slice(-2);
  let hours = d.getHours();
  const minutes = pad(d.getMinutes());
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${dd}-${mm}-${yy} ${pad(hours)}.${minutes} ${ampm}`;
}

/** Inclusive day count between two ISO dates. */
export function dayCount(startIso: string, endIso: string): number {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const ms = Math.abs(e.getTime() - s.getTime());
  return Math.max(1, Math.round(ms / 86_400_000) + 1);
}

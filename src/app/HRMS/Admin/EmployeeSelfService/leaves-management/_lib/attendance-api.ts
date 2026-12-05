export type AttendanceRecordApi = {
  id: string;
  employeeId: string;
  workDate: string;
  checkIn: string | null;
  checkOut: string | null;
};

export type AttendanceUiStatus = "Present" | "Late" | "Absent" | "On Leave";

export type AttendanceRowUi = {
  id: string;
  workDateIso: string;
  /** DD-MM-YY */
  date: string;
  /** "9:45 AM" or "—" */
  checkIn: string;
  /** "6:45 PM" or "—" */
  checkOut: string;
  /** "8h 0 min" or "—" */
  totalHours: string;
  /** Decimal hours (used for sums). */
  hoursDecimal: number;
  status: AttendanceUiStatus;
};

export const LATE_CUTOFF_HOUR = 9;
export const LATE_CUTOFF_MINUTE = 30;

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function ymdInUtc(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayUtcYmd(): string {
  return ymdInUtc(new Date());
}

export function thisMonthUtcYm(): string {
  const d = new Date();
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function formatDdMmYy(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${pad(d.getUTCDate())}-${pad(d.getUTCMonth() + 1)}-${String(d.getUTCFullYear()).slice(-2)}`;
}

export function formatClockTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${hours}:${pad(minutes)} ${ampm}`;
}

export function hoursBetween(checkIn: string | null, checkOut: string | null): number {
  if (!checkIn || !checkOut) return 0;
  const a = new Date(checkIn).getTime();
  const b = new Date(checkOut).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 0;
  return (b - a) / 3_600_000;
}

export function formatHoursMinutes(hoursDecimal: number): string {
  if (!Number.isFinite(hoursDecimal) || hoursDecimal <= 0) return "—";
  const totalMinutes = Math.round(hoursDecimal * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${m} min`;
}

export function isLateCheckIn(checkInIso: string | null): boolean {
  if (!checkInIso) return false;
  const d = new Date(checkInIso);
  if (Number.isNaN(d.getTime())) return false;
  const hours = d.getHours();
  const minutes = d.getMinutes();
  if (hours > LATE_CUTOFF_HOUR) return true;
  if (hours < LATE_CUTOFF_HOUR) return false;
  return minutes > LATE_CUTOFF_MINUTE;
}

export function recordToRow(record: AttendanceRecordApi): AttendanceRowUi {
  const hoursDecimal = hoursBetween(record.checkIn, record.checkOut);
  const status: AttendanceUiStatus = record.checkIn
    ? isLateCheckIn(record.checkIn)
      ? "Late"
      : "Present"
    : "Absent";
  return {
    id: record.id,
    workDateIso: record.workDate.slice(0, 10),
    date: formatDdMmYy(record.workDate),
    checkIn: formatClockTime(record.checkIn),
    checkOut: formatClockTime(record.checkOut),
    totalHours: formatHoursMinutes(hoursDecimal),
    hoursDecimal,
    status,
  };
}

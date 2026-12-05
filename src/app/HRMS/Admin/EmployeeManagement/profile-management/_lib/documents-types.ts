export type DocumentStatus = "PENDING" | "APPROVED" | "REJECTED";

export type EmployeeDocumentRow = {
  id: string;
  employeeId: string;
  category: string;
  title: string;
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  documentType: string | null;
  expiresAt: string | null;
  status: DocumentStatus;
  rejectionReason: string | null;
  uploadedAt: string;
  updatedAt: string;
};

export const DOCUMENT_TYPE_OPTIONS = [
  "Contract",
  "Identity",
  "Address Proof",
  "Education",
  "Experience",
  "Bank Details",
  "Tax",
  "Other",
] as const;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log10(bytes) / 3));
  const v = bytes / 10 ** (i * 3);
  const rounded = v >= 100 ? Math.round(v) : v >= 10 ? v.toFixed(1) : v.toFixed(2);
  return `${rounded} ${units[i]}`;
}

export function formatUploadDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

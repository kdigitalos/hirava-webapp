"use client";

import { useCallback, useEffect, useId, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import type {
  LostDamageCaseStatus,
  LostDamageIncidentType,
  LostDamagePriority,
} from "@/generated/prisma/enums";

import { HvIcon } from "@/features/hv/HvIcon";

type Attachment = {
  originalFilename: string;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
};

export type IncidentDetail = {
  id: string;
  incidentNumber: string;
  incidentType: LostDamageIncidentType;
  incidentDate: string;
  location: string;
  description: string;
  estimatedCost: string | null;
  priority: LostDamagePriority;
  status: LostDamageCaseStatus;
  createdAt: string;
  updatedAt: string;
  attachmentsJson: unknown;
  asset: { id: string; assetTag: string; name: string; model: string | null; serialNumber: string | null };
  reporter: {
    id: string;
    firstName: string;
    lastName: string;
    employeeCode: string;
    displayName: string;
    departmentName: string | null;
  };
};

function formatYyyyMmDd(iso: string): string {
  const part = iso.slice(0, 10);
  const [y, m, d] = part.split("-");
  if (!y || !m || !d) return iso;
  return `${y}-${m}-${d}`;
}

function formatInrBold(raw: string | null): string | null {
  if (raw == null) return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return `₹ ${raw}`;
  return `₹ ${n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

async function parseJsonError(res: Response): Promise<string> {
  const text = await res.text();
  try {
    const j = JSON.parse(text) as { error?: string };
    if (j.error) return j.error;
  } catch {
    /* ignore */
  }
  return text.slice(0, 200) || `Request failed (${res.status})`;
}

function parseAttachments(raw: unknown): Attachment[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (x): x is Attachment =>
      x != null &&
      typeof x === "object" &&
      typeof (x as Attachment).storagePath === "string" &&
      typeof (x as Attachment).originalFilename === "string",
  );
}

function statusChip(s: LostDamageCaseStatus): string {
  if (s === "UNDER_REVIEW") return "chip amber dot";
  if (s === "APPROVED") return "chip green dot";
  if (s === "RESOLVED") return "chip dot";
  return "chip red dot";
}

function statusLabel(s: LostDamageCaseStatus): string {
  switch (s) {
    case "UNDER_REVIEW":
      return "Under Review";
    case "APPROVED":
      return "Approved";
    case "RESOLVED":
      return "Resolved";
    case "REJECTED":
      return "Rejected";
    default:
      return s;
  }
}

function typeChip(t: LostDamageIncidentType): string {
  return t === "LOST" ? "chip blue" : "chip amber";
}

function typeLabel(t: LostDamageIncidentType): string {
  return t === "LOST" ? "Lost" : "Damaged";
}

function priorityChip(p: LostDamagePriority): string {
  if (p === "HIGH") return "chip red dot";
  if (p === "MEDIUM") return "chip amber dot";
  return "chip blue dot";
}

function priorityLabel(p: LostDamagePriority): string {
  return p.charAt(0) + p.slice(1).toLowerCase();
}

function FieldLabel({ children }: { children: ReactNode }) {
  return <p style={{ fontSize: 11, fontWeight: 600, color: "#7b8295", marginBottom: 4 }}>{children}</p>;
}

type Props = {
  incidentId: string | null;
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
};

export function IncidentDetailModal({ incidentId, open, onClose, onUpdated }: Props) {
  const titleId = useId();
  const subtitleId = useId();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<IncidentDetail | null>(null);

  const load = useCallback(async () => {
    if (!incidentId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/lost-damage-incidents/${incidentId}`, {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) throw new Error(await parseJsonError(res));
      const row = (await res.json()) as IncidentDetail;
      setDetail(row);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to load");
      setDetail(null);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    if (open && incidentId) void load();
  }, [open, incidentId, load]);

  const patchStatus = async (status: LostDamageCaseStatus) => {
    if (!detail) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/lost-damage-incidents/${detail.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(await parseJsonError(res));
      toast.success(status === "APPROVED" ? "Claim approved" : "Claim rejected");
      setDetail({ ...detail, status });
      onUpdated();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Update failed");
    } finally {
      setSaving(false);
    }
  };

  if (!open || !incidentId) return null;

  const attachments = detail ? parseAttachments(detail.attachmentsJson) : [];
  const canDecide = detail?.status === "UNDER_REVIEW";
  const costDisplay = detail ? formatInrBold(detail.estimatedCost) : null;

  const busy = saving ? { pointerEvents: "none" as const, opacity: 0.5 } : undefined;

  return (
    <>
      <div className="scrim open" role="presentation" style={{ zIndex: 110 }} onClick={onClose} />
      <div
        className="modal open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitleId}
        style={{ zIndex: 111, width: "min(780px, calc(100vw - 24px))", maxHeight: "90vh" }}
      >
        <div className="dh">
          <span className="sq"><HvIcon name="file" /></span>
          <div>
            <h3 id={titleId}>Incident Details</h3>
            <p id={subtitleId}>Complete information about the reported incident</p>
          </div>
          <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>

        {loading ? (
          <div className="db"><div className="empty"><HvIcon name="clock" />Loading…</div></div>
        ) : detail ? (
          <>
            <div className="db">
              <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))", gap: "16px 20px" }}>
                <div>
                  <FieldLabel>Incident ID</FieldLabel>
                  <b style={{ fontSize: 15 }}>{detail.incidentNumber}</b>
                </div>
                <div>
                  <FieldLabel>Status</FieldLabel>
                  <span className={statusChip(detail.status)}>{statusLabel(detail.status)}</span>
                </div>
                <div>
                  <FieldLabel>Asset</FieldLabel>
                  <b style={{ display: "block" }}>{detail.asset.name}</b>
                  <small style={{ color: "var(--muted)", fontSize: 11.5 }}>
                    {[detail.asset.serialNumber, detail.asset.assetTag].filter(Boolean).join(" • ") || detail.asset.assetTag}
                  </small>
                </div>
                <div>
                  <FieldLabel>Type</FieldLabel>
                  <span className={typeChip(detail.incidentType)}>{typeLabel(detail.incidentType)}</span>
                </div>
                <div>
                  <FieldLabel>Reported By</FieldLabel>
                  <b style={{ display: "block" }}>{detail.reporter.displayName}</b>
                  <small style={{ color: "var(--muted)", fontSize: 11.5 }}>
                    {detail.reporter.employeeCode}
                    {detail.reporter.departmentName != null && detail.reporter.departmentName !== ""
                      ? ` • ${detail.reporter.departmentName}`
                      : ""}
                  </small>
                </div>
                <div>
                  <FieldLabel>Reported Date</FieldLabel>
                  <span>{formatYyyyMmDd(detail.incidentDate)}</span>
                </div>
                {detail.location ? (
                  <div>
                    <FieldLabel>Location</FieldLabel>
                    <span>{detail.location}</span>
                  </div>
                ) : null}
                <div>
                  <FieldLabel>Estimated Cost</FieldLabel>
                  <b style={{ fontSize: 15 }}>{costDisplay ?? "—"}</b>
                </div>
                <div>
                  <FieldLabel>Priority</FieldLabel>
                  <span className={priorityChip(detail.priority)}>{priorityLabel(detail.priority)}</span>
                </div>
                <div style={{ gridColumn: "1 / -1", background: "#faf8ff", border: "1px solid var(--ac-soft-2,#f0ebfb)", borderRadius: 12, padding: "10px 14px" }}>
                  <FieldLabel>Description</FieldLabel>
                  <p style={{ whiteSpace: "pre-wrap", lineHeight: 1.6 }}>{detail.description}</p>
                </div>
              </div>

              {attachments.length > 0 ? (
                <div style={{ marginTop: 16 }}>
                  <FieldLabel>Attachments</FieldLabel>
                  <div className="list">
                    {attachments.map((a) => (
                      <a
                        key={a.storagePath}
                        className="li"
                        href={`/api/uploads/${a.storagePath.replace(/^\/+/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <span className="sq"><HvIcon name="file" /></span>
                        <div className="t"><b style={{ color: "var(--purple)" }}>{a.originalFilename}</b></div>
                        <HvIcon name="download" />
                      </a>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="df">
              {canDecide ? (
                <>
                  <button type="button" className="btn no" disabled={saving} style={busy} onClick={() => void patchStatus("REJECTED")}>
                    <HvIcon name="x" />Reject Claim
                  </button>
                  <button type="button" className="btn ok" disabled={saving} style={busy} onClick={() => void patchStatus("APPROVED")}>
                    <HvIcon name="check" />{saving ? "Saving…" : "Approve Claim"}
                  </button>
                </>
              ) : (
                <button type="button" className="btn" onClick={onClose}>Close</button>
              )}
            </div>
          </>
        ) : (
          <div className="db"><div className="empty"><HvIcon name="file" />No data</div></div>
        )}
      </div>
    </>
  );
}

"use client";

import { useEffect, useState } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";

import { DialogHead, Field, HvDialog } from "../../employee-directory/_components/hv-ui";

type Detail = {
  id: string;
  referenceCode: string;
  requestType: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | string;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedBy: { id: string; name: string | null; email: string | null } | null;
  reviewNote: string | null;
  employee: {
    id: string;
    employeeCode: string | null;
    displayName: string;
  };
  payload: Record<string, unknown> | null;
  current: Record<string, unknown>;
};

const FIELD_LABELS: Record<string, string> = {
  firstName: "First name",
  lastName: "Last name",
  workEmail: "Work email",
  workPhone: "Work phone",
  jobTitleName: "Job title",
  departmentName: "Department",
  employmentType: "Employment type",
  workLocation: "Work location",
  dateOfBirth: "Date of birth",
  nationality: "Nationality",
  maritalStatus: "Marital status",
  displayName: "Display name",
  gender: "Gender",
  country: "Country",
  state: "State",
  preferredLanguage: "Preferred language",
  timeZone: "Time zone",
  personalEmail: "Personal email",
  personalPhone: "Personal phone",
  homeAddress: "Home address",
  permanentAddress: "Permanent address",
  emergencyName: "Emergency contact name",
  emergencyPhone: "Emergency contact phone",
  emergencyEmail: "Emergency contact email",
  emergencyRelationship: "Emergency contact relationship",
  socialSecurityNumber: "Social security number",
  driversLicense: "Driver's license",
  passportNumber: "Passport number",
  pastCompanyName: "Past company name",
  pastJobTitle: "Past job title",
  pastEmploymentType: "Past employment type",
  pastStartDate: "Past start date",
  pastEndDate: "Past end date",
  pastLocation: "Past location",
  pastResponsibilities: "Past responsibilities",
  degree: "Degree",
  fieldOfStudy: "Field of study",
  institution: "Institution",
  eduStartDate: "Education start date",
  eduEndDate: "Education end date",
  grade: "Grade",
  modeOfStudy: "Mode of study",
  eduLocation: "Education location",
  workSchedule: "Work schedule",
  lastPromotionDate: "Last promotion date",
  salaryBand: "Salary band",
  payFrequency: "Pay frequency",
  bankName: "Bank name",
  bankAccountNumber: "Bank account number",
  bankRoutingNumber: "Bank routing number",
};

function labelFor(key: string): string {
  return (
    FIELD_LABELS[key] ??
    key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())
  );
}

function isEmpty(v: unknown): boolean {
  return v === null || v === undefined || v === "";
}

function formatValue(v: unknown): string {
  if (isEmpty(v)) return "—";
  if (v instanceof Date) return v.toLocaleDateString();
  if (typeof v === "string") {
    // Trim ISO date strings to YYYY-MM-DD for readability.
    if (/^\d{4}-\d{2}-\d{2}T/.test(v)) return v.slice(0, 10);
    return v;
  }
  if (typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function RequestReviewModal({
  requestId,
  onClose,
  onActionDone,
}: {
  requestId: string;
  onClose: () => void;
  onActionDone: () => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [working, setWorking] = useState<"approve" | "reject" | null>(null);
  const [rejectNote, setRejectNote] = useState("");
  const [showRejectInput, setShowRejectInput] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`/api/admin/self-service-requests/${requestId}`, {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || `Failed to load (${res.status})`);
        }
        return res.json() as Promise<Detail>;
      })
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Failed to load request");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submitReview(status: "APPROVED" | "REJECTED") {
    if (!detail) return;
    setWorking(status === "APPROVED" ? "approve" : "reject");
    try {
      const res = await fetch(`/api/admin/self-service-requests/${detail.id}`, {
        method: "PATCH",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewNote: status === "REJECTED" ? rejectNote.trim() || null : null,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(j.error || `Failed (${res.status})`);
      }
      toast.success(
        status === "APPROVED"
          ? "Request approved — changes applied to the employee profile."
          : "Request rejected.",
      );
      onActionDone();
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Action failed");
    } finally {
      setWorking(null);
    }
  }

  const isProfileUpdate = detail?.requestType === "PROFILE_UPDATE";
  const isPending = detail?.status === "PENDING";

  const diffRows = (() => {
    if (!detail || !detail.payload) return [];
    return Object.entries(detail.payload).map(([key, proposed]) => {
      const current = (detail.current as Record<string, unknown>)[key];
      const changed = formatValue(current) !== formatValue(proposed);
      const isNew = changed && isEmpty(current) && !isEmpty(proposed);
      return { key, current, proposed, changed, isNew };
    });
  })();

  const statusTone =
    detail?.status === "PENDING" ? "var(--amber)" : detail?.status === "APPROVED" ? "var(--green)" : detail?.status === "REJECTED" ? "var(--red)" : undefined;

  return (
    <HvDialog kind="drawer" label="Review request" onClose={onClose} width={760}>
      <DialogHead
        icon="check"
        title="Review request"
        sub={
          detail
            ? `${detail.referenceCode} · ${detail.employee.displayName}${detail.employee.employeeCode ? ` (${detail.employee.employeeCode})` : ""}`
            : undefined
        }
        onClose={onClose}
      />

      <div className="db">
        {loading && (
          <div className="empty" role="status"><HvIcon name="clock" />Loading…</div>
        )}
        {error && !loading && (
          <div className="info red"><HvIcon name="alert" />{error}</div>
        )}
        {detail && !loading && !error && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="mini">
              <div>
                <small>Type</small>
                <b style={{ fontSize: 13 }}>{detail.requestType.replace(/_/g, " ")}</b>
              </div>
              <div>
                <small>Status</small>
                <b style={{ fontSize: 13, color: statusTone }}>{detail.status}</b>
              </div>
              <div>
                <small>Submitted</small>
                <b style={{ fontSize: 13 }}>{new Date(detail.submittedAt).toLocaleString()}</b>
              </div>
              {detail.reviewedAt && (
                <div>
                  <small>Reviewed</small>
                  <b style={{ fontSize: 13 }}>
                    {new Date(detail.reviewedAt).toLocaleString()}
                    {detail.reviewedBy?.name ? ` by ${detail.reviewedBy.name}` : ""}
                  </b>
                </div>
              )}
            </div>

            {detail.reviewNote && (
              <div className="info">
                <HvIcon name="msg" />
                <div>
                  <p style={{ marginBottom: 4, fontSize: 11, fontWeight: 700, letterSpacing: ".04em", textTransform: "uppercase" }}>
                    Review note
                  </p>
                  <p style={{ whiteSpace: "pre-line" }}>{detail.reviewNote}</p>
                </div>
              </div>
            )}

            {isProfileUpdate ? (
              diffRows.length === 0 ? (
                <div className="empty"><HvIcon name="file" />This request has no proposed changes recorded.</div>
              ) : (
                <div className="card flush" style={{ boxShadow: "none" }}>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Field</th>
                          <th>Current</th>
                          <th>Proposed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {diffRows.map((row) => (
                          <tr key={row.key} style={row.changed ? { background: "#fffbeb66" } : undefined}>
                            <td style={{ fontWeight: 600, color: "#344054" }}>{labelFor(row.key)}</td>
                            <td style={{ whiteSpace: "normal" }}>
                              {isEmpty(row.current) ? (
                                <span style={{ fontStyle: "italic", color: "var(--muted-2)" }}>Not set</span>
                              ) : (
                                <span style={{ color: "var(--muted)" }}>{formatValue(row.current)}</span>
                              )}
                            </td>
                            <td style={{ whiteSpace: "normal", fontWeight: row.changed ? 500 : undefined, color: row.changed ? "var(--ink)" : "var(--muted)" }}>
                              <span>{formatValue(row.proposed)}</span>
                              {row.isNew && <span className="chip green" style={{ marginLeft: 8 }}>New</span>}
                              {row.changed && !row.isNew && <span className="chip amber" style={{ marginLeft: 8 }}>Changed</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            ) : (
              <div className="empty"><HvIcon name="file" />This request type does not include a structured payload.</div>
            )}

            {isPending && showRejectInput && (
              <Field label="Reason for rejection (optional)">
                <textarea
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  rows={3}
                  placeholder="Let the employee know why this change wasn't approved."
                />
              </Field>
            )}
          </div>
        )}
      </div>

      {detail && isPending && (
        <div className="df">
          {!showRejectInput ? (
            <>
              <button type="button" className="btn no" onClick={() => setShowRejectInput(true)} disabled={working !== null}>
                Reject
              </button>
              <button type="button" className="btn ok" onClick={() => submitReview("APPROVED")} disabled={working !== null}>
                <HvIcon name="check" />
                {working === "approve" ? "Approving…" : "Approve & Apply"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setShowRejectInput(false);
                  setRejectNote("");
                }}
                disabled={working !== null}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn primary"
                style={{ background: "var(--red)", borderColor: "var(--red)" }}
                onClick={() => submitReview("REJECTED")}
                disabled={working !== null}
              >
                {working === "reject" ? "Rejecting…" : "Confirm Reject"}
              </button>
            </>
          )}
        </div>
      )}
    </HvDialog>
  );
}

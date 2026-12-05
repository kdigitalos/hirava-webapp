"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { toast } from "@/lib/toast";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import { ExtendProbationModal } from "../_components/extend-probation-modal";
import { TerminateProbationModal } from "../_components/terminate-probation-modal";
import { ScoreBadge } from "@/features/probation/ScoreRating";
import { TriggerReviewModal } from "../_components/trigger-review-modal";
import type { ProbationDetailResponse, TimelineStep } from "../_lib/probation-detail-types";

const STATUS_CHIP: Record<ProbationDetailResponse["status"], string> = {
  "Active Probation": "chip dot",
  Overdue: "chip red dot",
  Extended: "chip amber dot",
  Confirmed: "chip green dot",
  "Termination in progress": "chip red dot",
  Terminated: "chip grey dot",
};

const basePath = "/Admin/EmployeeManagement/probation-management";

const EXIT_STATUS: Record<string, string> = {
  PENDING: "waiting for approval",
  PENDING_HR: "waiting for approval",
  APPROVED: "approved, clearance next",
  IN_PROGRESS: "clearance in progress",
  COMPLETED: "completed",
};

function TimelineStepper({ steps }: { steps: TimelineStep[] }) {
  return (
    <div className="tl">
      {steps.map((step) => (
        <div
          key={step.id}
          className={`stp${step.state === "completed" ? " done" : step.state === "current" ? " now" : ""}`}
          aria-current={step.state === "current" ? "step" : undefined}
        >
          <div className="dot">{step.state === "completed" ? <HvIcon name="check" /> : null}</div>
          <b>{step.label}</b>
          {step.date}
        </div>
      ))}
    </div>
  );
}

function DetailAvatar({
  d,
  failed,
  onFail,
}: {
  d: ProbationDetailResponse;
  failed: boolean;
  onFail: () => void;
}) {
  if (d.avatarPhoto && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={d.avatarPhoto} alt={d.name} onError={onFail} className="avatar lg" style={{ objectFit: "cover" }} />
    );
  }
  return <Avatar name={d.name} initials={d.initials} size="lg" />;
}

function EmptyRow({ children }: { children: ReactNode }) {
  return (
    <p className="empty">
      <HvIcon name="clock" />
      {children}
    </p>
  );
}

export default function ProbationRecordDetailPage() {
  const params = useParams();
  const router = useRouter();
  const recordId = typeof params.recordId === "string" ? params.recordId : "";
  const [data, setData] = useState<ProbationDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [terminateOpen, setTerminateOpen] = useState(false);
  const [confirmAsk, setConfirmAsk] = useState(false);

  const load = useCallback(async () => {
    if (!recordId) return;
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/probation-records/${encodeURIComponent(recordId)}`);
      if (!res.ok) {
        const t = await res.text();
        if (res.status === 404) {
          setErr("Probation record not found.");
        } else {
          throw new Error(t || `Failed to load (${res.status})`);
        }
        setData(null);
        return;
      }
      setData((await res.json()) as ProbationDetailResponse);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [recordId]);

  useEffect(() => {
    setAvatarFailed(false);
    void load();
  }, [load]);

  const onConfirm = async () => {
    if (!data || data.status === "Confirmed") return;
    setConfirming(true);
    try {
      const res = await fetch(`/api/probation-records/${encodeURIComponent(recordId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm" }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Request failed (${res.status})`);
      }
      setData((await res.json()) as ProbationDetailResponse);
      setConfirmAsk(false);
      toast.success("Employee confirmed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not confirm");
    } finally {
      setConfirming(false);
    }
  };

  const closed = data?.status === "Confirmed" || data?.status === "Terminated" || data?.status === "Termination in progress";
  const latestRecommendation = data?.reviews.length ? data.reviews[data.reviews.length - 1]!.recommendation : undefined;

  if (!recordId) {
    return (
      <div className="hv" data-page="probation">
        <p className="empty"><HvIcon name="alert" />Invalid link.</p>
        <Link href={basePath} className="more">
          Back to Probation Management
        </Link>
      </div>
    );
  }

  return (
    <div className="hv" data-page="probation">
      <div>
        <button type="button" onClick={() => router.push(basePath)} className="more">
          ← Back to dashboard
        </button>
      </div>

      {err && !loading && (
        <div className="info red" role="alert">
          <HvIcon name="alert" />
          <span>
            {err}{" "}
            <Link href={basePath} className="more">
              Return to list
            </Link>
          </span>
        </div>
      )}

      {loading && !data && !err && (
        <p className="empty" role="status"><HvIcon name="clock" />Loading probation record…</p>
      )}

      {data && (
        <>
          <section className="card">
            <div className="detail-h">
              <DetailAvatar
                d={data}
                failed={avatarFailed}
                onFail={() => setAvatarFailed(true)}
              />
              <div style={{ minWidth: 0, flex: 1 }}>
                <h1 style={{ fontSize: 20, fontWeight: 700, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  {data.name}
                  <span className={STATUS_CHIP[data.status]}>{data.status}</span>
                </h1>
                <small style={{ color: "var(--muted)", fontSize: 12 }}>{data.role}</small>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  disabled={closed || data.extensions >= data.maxExtensions}
                  title={data.extensions >= data.maxExtensions ? `Already extended ${data.extensions} times — the limit in Probation settings` : undefined}
                  onClick={() => setExtendOpen(true)}
                  className="btn"
                >
                  Extend Probation
                </button>
                <button
                  type="button"
                  disabled={data.status === "Confirmed" || data.status === "Terminated"}
                  onClick={() => setReviewOpen(true)}
                  className="btn"
                >
                  Trigger Review
                </button>
                <button
                  type="button"
                  disabled={closed || confirming}
                  onClick={() => setConfirmAsk(true)}
                  className="btn ok"
                >
                  Confirm Employee
                </button>
                <button
                  type="button"
                  disabled={closed}
                  onClick={() => setTerminateOpen(true)}
                  className="btn no"
                >
                  Terminate
                </button>
              </div>
              <div className="meta" style={{ width: "100%" }}>
                <span>Employee ID <b>{data.empId}</b></span>
                <span>Department <b>{data.department}</b></span>
                <span>Location <b>{data.location}</b></span>
                <span>Reports to <b>{data.reportingManager || "—"}</b></span>
              </div>
            </div>
          </section>

          {confirmAsk && !closed && (
            <div className="info" role="alert" style={{ alignItems: "center", flexWrap: "wrap" }}>
              <HvIcon name="check" />
              <span style={{ flex: 1, minWidth: 240 }}>
                Confirm {data.name} as a permanent employee? This closes the probation and cannot be undone.
                {latestRecommendation && latestRecommendation !== "CONFIRM"
                  ? " Note: the latest review did not recommend confirmation."
                  : ""}
              </span>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn sm" type="button" onClick={() => setConfirmAsk(false)} disabled={confirming}>
                  Cancel
                </button>
                <button className="btn sm primary" type="button" onClick={() => void onConfirm()} disabled={confirming}>
                  {confirming ? "Confirming…" : "Yes, confirm"}
                </button>
              </div>
            </div>
          )}

          {data.termination && (
            <div className="info red" role="status">
              <HvIcon name="door" />
              <div>
                <p style={{ fontWeight: 600 }}>
                  {data.status === "Terminated" ? "Employment ended during probation" : "Termination in progress"}
                  {data.termination.lastWorkingDate ? ` · last working day ${data.termination.lastWorkingDate}` : ""}
                </p>
                {data.termination.reason ? <p style={{ marginTop: 4 }}>{data.termination.reason}</p> : null}
                <p style={{ marginTop: 4, fontSize: 12 }}>
                  Exit status: {EXIT_STATUS[data.termination.exitStatus] ?? data.termination.exitStatus}.{" "}
                  <Link href="/HRMS/Admin/ExitManagement/exit-employees" style={{ fontWeight: 600, textDecoration: "underline" }}>
                    Open Exit Management
                  </Link>
                </p>
              </div>
            </div>
          )}

          {!closed && latestRecommendation === "TERMINATE" && (
            <div className="info amber" role="status">
              <HvIcon name="alert" />
              <span>
                The latest review recommends terminating employment. Use <strong>Terminate</strong> to start the exit,
                or <strong>Extend Probation</strong> to give more time.
              </span>
            </div>
          )}

          <section className="card">
            <div className="ch">
              <h3>Probation Timeline</h3>
            </div>
            <div style={{ overflowX: "auto", paddingBottom: 4 }}>
              <div style={{ minWidth: data.timeline.length > 5 ? 720 : 480 }}>
                <TimelineStepper steps={data.timeline} />
              </div>
            </div>
          </section>

          <section className="card">
            <div className="ch">
              <h3>Probation Details</h3>
            </div>
            <div className="mini">
              <div>
                <b>{data.durationMonths} months</b>
                <small>Probation Duration</small>
              </div>
              <div>
                <b>{data.probationStart}</b>
                <small>Start Date</small>
              </div>
              <div>
                <b>{data.probationEnd}</b>
                <small>End Date</small>
              </div>
              <div>
                <b>
                  <span className={STATUS_CHIP[data.status]}>{data.status}</span>
                </b>
                <small>Current Status</small>
              </div>
              <div>
                <b>{data.extensions} of {data.maxExtensions}</b>
                <small>Total Extensions</small>
              </div>
            </div>

            <div className="ch" style={{ marginTop: 18, marginBottom: 8 }}>
              <h3>Extension History</h3>
            </div>
            {data.extensionHistory.length === 0 ? (
              <EmptyRow>No extensions recorded</EmptyRow>
            ) : (
              <div className="list" style={{ maxHeight: 240, overflow: "auto" }}>
                {data.extensionHistory.map((e) => (
                  <div key={e.id} className="li">
                    <span className="sq" aria-hidden>
                      <HvIcon name="clock" />
                    </span>
                    <div className="t">
                      <b>{e.date}</b>
                      {e.note ? <small style={{ whiteSpace: "normal" }}>{e.note}</small> : null}
                    </div>
                    <span className="chip">+{e.monthsAdded} month(s)</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="ch">
              <h3>Review History</h3>
            </div>
            {data.reviews.length === 0 ? (
              <EmptyRow>No reviews recorded yet</EmptyRow>
            ) : (
              <div>
                {data.reviews.map((r) => {
                  const done = r.status === "Completed";
                  const recoLabel =
                    r.recommendation === "CONFIRM"
                      ? "Confirm Employee"
                      : r.recommendation === "EXTEND"
                        ? "Extend Probation"
                        : r.recommendation === "TERMINATE"
                          ? "Terminate Employment"
                          : null;
                  const recoStyle =
                    r.recommendation === "CONFIRM"
                      ? "chip green"
                      : r.recommendation === "EXTEND"
                        ? "chip amber"
                        : r.recommendation === "TERMINATE"
                          ? "chip red"
                          : "chip";
                  return (
                    <div key={r.id} className="rev">
                      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <b>{r.title}</b>
                        <small style={{ color: "var(--muted)" }}>{r.date}</small>
                        {typeof r.performanceRating === "number" ? (
                          <ScoreBadge rating={r.performanceRating} scale={r.ratingScale ?? 5} />
                        ) : null}
                        {typeof r.performanceRating === "number" && r.attendanceRating ? (
                          <small style={{ color: "var(--muted)" }}>· Attendance: {r.attendanceRating}</small>
                        ) : null}
                        <span className={done ? "chip green" : "chip amber"} style={{ marginLeft: "auto" }}>
                          {r.status}
                        </span>
                      </div>
                      {r.skills && r.skills.length > 0 ? (
                        <div className="chips" style={{ margin: "10px 0 0" }}>
                          {r.skills.map((skill) => (
                            <span key={skill} className="tag">
                              {skill}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {r.description ? <p style={{ marginTop: 10, fontSize: 12.5, color: "#475467" }}><b>Manager comments:</b> {r.description}</p> : null}
                      {r.hrComments ? <p style={{ marginTop: 4, fontSize: 12.5, color: "#475467" }}><b>HR comments:</b> {r.hrComments}</p> : null}
                      {recoLabel || r.recommendationReason || r.reviewedBy ? (
                        <p style={{ marginTop: 6, display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 6px", fontSize: 12.5, color: "#475467" }}>
                          {recoLabel ? (
                            <>
                              <b>Recommendation:</b>
                              <span className={recoStyle}>{recoLabel}</span>
                            </>
                          ) : null}
                          {r.recommendationReason ? (
                            <span>{recoLabel ? "· " : ""}<b>Reason:</b> {r.recommendationReason}</span>
                          ) : null}
                          {r.reviewedBy ? (
                            <span>{recoLabel || r.recommendationReason ? "· " : ""}<b>Reviewed by:</b> {r.reviewedBy}</span>
                          ) : null}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <ExtendProbationModal
            open={extendOpen}
            record={data}
            onClose={() => setExtendOpen(false)}
            onExtended={(next) => setData(next)}
          />
          {terminateOpen && (
            <TerminateProbationModal
              open
              record={data}
              onClose={() => setTerminateOpen(false)}
              onTerminated={(next) => setData(next)}
            />
          )}
          <TriggerReviewModal
            open={reviewOpen}
            record={data}
            onClose={() => setReviewOpen(false)}
            onAdded={(next) => setData(next)}
          />
        </>
      )}
    </div>
  );
}

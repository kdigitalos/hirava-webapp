"use client";

import { useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import css from "../../_components/onboarding.module.css";

type Candidate = {
  id: string;
  name: string;
  email: string;
  roleLabel: string | null;
  status: string;
  details: { displayId?: string } | null;
  employee: { employeeCode: string | null } | null;
};

type GroupDetail = {
  id: string;
  name: string;
  description: string | null;
  roleLabel: string | null;
  location: string | null;
  manager: string | null;
  department: string | null;
  windowStart: string | null;
  windowEnd: string | null;
  probationPolicy: string | null;
  autoConvert: boolean;
  templateSource: string | null;
  additionalRecipients: string | null;
  groupCode: string | null;
  candidates: Candidate[];
};

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
}

function candidateDisplayId(c: Candidate, index: number): string {
  const fromEmployee = c.employee?.employeeCode?.trim();
  if (fromEmployee) return fromEmployee;
  const fromDetails =
    typeof c.details === "object" && c.details && typeof c.details.displayId === "string"
      ? c.details.displayId.trim()
      : "";
  if (fromDetails) return fromDetails;
  return `EMP${String(index + 1).padStart(4, "0")}`;
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <dt>{children}</dt>;
}

function Field({
  label,
  value,
  placeholder,
  className,
}: {
  label: string;
  value: string | null | undefined;
  placeholder?: string;
  className?: string;
}) {
  const hasValue = !!value && value.trim().length > 0;
  return (
    <div className={className}>
      <SectionLabel>{label}</SectionLabel>
      <dd className={hasValue ? undefined : css.ph}>{hasValue ? value : placeholder ?? "—"}</dd>
    </div>
  );
}

function ScheduleField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <dd style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        {formatDate(value)}
        <span style={{ color: "var(--ac-light,#a78bfa)" }}><HvIcon name="cal" size={15} /></span>
      </dd>
    </div>
  );
}

function SectionCard({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`${css.box} ${className ?? ""}`}>
      <header>
        <h3 className="eyebrow">{title}</h3>
        {subtitle ? <small>{subtitle}</small> : null}
      </header>
      {children}
    </section>
  );
}

export function OnboardingGroupDetailModal({
  groupId,
  onClose,
}: {
  groupId: string;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/onboarding-groups/${groupId}?include=candidates`, {
      credentials: "include",
      cache: "no-store",
    })
      .then(async (res) => {
        if (!res.ok) {
          const j = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(j.error || `Failed to load (${res.status})`);
        }
        return res.json() as Promise<GroupDetail>;
      })
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [groupId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="scrim open" onClick={onClose} aria-hidden />
      <div className="modal open" role="dialog" aria-modal style={{ width: "min(896px, calc(100vw - 24px))", textAlign: "left" }}>
        <div className="dh">
          <span className="sq"><HvIcon name="users" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3>{detail?.name ?? "Onboarding group"}</h3>
            <p>Group details and candidates</p>
          </div>
          <button type="button" onClick={onClose} className="ibtn" aria-label="Close">
            <HvIcon name="x" />
          </button>
        </div>

        <div className="db" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {loading && (
            <div className="empty"><HvIcon name="clock" />Loading group details…</div>
          )}

          {error && !loading && (
            <div className="info red"><HvIcon name="alert" />{error}</div>
          )}

          {detail && !loading && !error && (
            <>
              <SectionCard title="Basic Information">
                <dl className={css.kv}>
                  <Field label="Group Name" value={detail.name} />
                  <Field label="Role" value={detail.roleLabel} />
                  <Field label="Location" value={detail.location} />
                  <Field label="Manager" value={detail.manager} />
                  <Field label="Department" value={detail.department} />
                </dl>
              </SectionCard>

              <div className={css.pair}>
                <SectionCard title="Schedule">
                  <dl className={css.kv}>
                    <ScheduleField label="Start Date" value={detail.windowStart} />
                    <ScheduleField label="End Date" value={detail.windowEnd} />
                  </dl>
                </SectionCard>

                <SectionCard title="Notifications" subtitle="Notification Recipients">
                  <dl className={css.kv}>
                    <Field
                      label="Additional Recipients"
                      value={detail.additionalRecipients}
                      placeholder="Enter email address separated by commas"
                    />
                  </dl>
                </SectionCard>
              </div>

              <SectionCard
                title="Policies & Assigned Templates"
                subtitle="Probation & Conversion"
              >
                <dl className={css.kv}>
                  <Field
                    label="Default Probation Policy"
                    value={detail.probationPolicy}
                    placeholder="Select Probation Policy"
                  />
                  <div>
                    <SectionLabel>Default Probation Policy</SectionLabel>
                    <dd>
                      {detail.autoConvert
                        ? "Automatically convert candidates to employees after onboarding completions"
                        : "Manual conversion — admin must mark conversion."}
                    </dd>
                  </div>
                  <Field label="Template Source" value={detail.templateSource} />
                </dl>
              </SectionCard>

              <section className={css.box}>
                <header>
                  <h3 className="eyebrow">Candidates</h3>
                  <span className="chip">{detail.candidates.length}</span>
                </header>
                {detail.candidates.length === 0 ? (
                  <div className="empty"><HvIcon name="users" />No candidates have been added to this group yet.</div>
                ) : (
                  <div className={css.people}>
                    {detail.candidates.map((c, i) => (
                      <div key={c.id}>
                        <small className="eyebrow">{i + 1}.</small>
                        <Avatar name={c.name} size="xs" />
                        <b>
                          {c.name}{" "}
                          <em>({candidateDisplayId(c, i)})</em>
                        </b>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </>
  );
}

"use client";

// Shared profile pieces for the Profile Management detail tabs (prototype language: employees.html).
// One full-width card: hero row (avatar, name, job title, meta) then Personal / Contact / Emergency sections
// in a four-column form, so no side column ends early.
import { useState, type ReactNode } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";

import type { ProfileBasicInfoForm } from "../_lib/profile-cards-data";
import pm from "./profile.module.css";

export function ProfileAvatar({ emp }: { emp: { name: string; avatarPhoto?: string | null; initials: string } }) {
  const [failed, setFailed] = useState(false);
  if (emp.avatarPhoto && !failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={emp.avatarPhoto} alt={emp.name} className={`avatar lg ${pm.photo}`} onError={() => setFailed(true)} />;
  }
  return <Avatar name={emp.name || "?"} initials={emp.initials} size="lg" />;
}

export function EditButton({ onEdit, label, disabled = false, small = true }: { onEdit: () => void; label?: string; disabled?: boolean; small?: boolean }) {
  return (
    <button type="button" className={`btn primary${small ? " sm" : ""}`} disabled={disabled} onClick={onEdit}>
      <HvIcon name="edit" />
      {label ?? "Edit"}
    </button>
  );
}

export function ReadField({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`f ${className ?? ""}`.trim()}>
      <label>{label}</label>
      <div className={pm.ro}>{value}</div>
    </div>
  );
}

/** Section label (`sect`) with an optional action after the rule line. */
export function Sect({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="sect">
      {title}
      {children ? <span className={pm.sectAct} style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>{children}</span> : null}
    </div>
  );
}

export function ProfileHero({
  emp,
  basic,
  actions,
  children,
}: {
  emp: { name: string; avatarPhoto?: string | null; initials: string };
  basic: ProfileBasicInfoForm;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className={pm.hero}>
      <ProfileAvatar emp={emp} />
      <div className={pm.heroText}>
        {children ?? (
          <>
            <h2>{basic.cardName}</h2>
            <p className={pm.jt}>{basic.jobTitle}</p>
            <div className={pm.meta}>
              <span>Employee ID:<b>{basic.employeeCode}</b></span>
              <span>Date of join:<b>{basic.dateOfJoin}</b></span>
            </div>
          </>
        )}
      </div>
      {actions ? <div className={pm.heroActs}>{actions}</div> : null}
    </div>
  );
}

/**
 * Read-only profile card shown at the top of the Payroll, Attendance, Documents and Life cycle tabs.
 * Every section keeps its own Edit button (all open Basic info for editing).
 */
export function ProfileSummaryCard({
  emp,
  basic,
  onEdit,
  heroEdit = false,
  emptyText,
}: {
  emp: { name: string; avatarPhoto?: string | null; initials: string };
  basic: ProfileBasicInfoForm;
  onEdit: () => void;
  heroEdit?: boolean;
  emptyText?: string;
}) {
  const v = (s: string) => (emptyText ? s || emptyText : s);
  return (
    <section className="card">
      <ProfileHero emp={emp} basic={basic} actions={heroEdit ? <EditButton onEdit={onEdit} /> : undefined} />
      <div className={pm.form4} style={{ marginTop: 10 }}>
        <Sect title="Personal information"><EditButton onEdit={onEdit} /></Sect>
        <ReadField label="Full Name" value={v(basic.fullName)} />
        <ReadField label="Display Name" value={v(basic.displayName)} />
        <ReadField label="Gender" value={v(basic.gender)} />
        <ReadField label="Country/Region" value={v(basic.country)} />
        <ReadField label="State" value={v(basic.state)} />
        <ReadField label="Language" value={v(basic.language)} />
        <ReadField label="Time Zone" value={v(basic.timeZone)} className={pm.w2} />

        <Sect title="Contact Details"><EditButton onEdit={onEdit} /></Sect>
        <ReadField label="Personal Email" value={v(basic.personalEmail)} />
        <ReadField label="Phone Number" value={v(basic.phoneMasked)} />
        <ReadField label="Current Address" value={v(basic.currentAddressMasked)} />
        <ReadField label="Permanent Address" value={v(basic.permanentAddressMasked)} />

        <Sect title="Emergency Contact">
          <span className="tag">{basic.emergencyRelation}</span>
          <EditButton onEdit={onEdit} />
        </Sect>
        <ReadField label="Contact Name" value={v(basic.emergencyNameMasked)} className={pm.w2} />
        <ReadField label="Contact Phone" value={v(basic.emergencyPhoneMasked)} className={pm.w2} />
      </div>
    </section>
  );
}

/** Prototype modal (scrim + modal, dh/db/df). Rendered inline inside the page's `.hv` root. */
export function HvModal({
  icon,
  title,
  onClose,
  closeDisabled,
  wide,
  children,
}: {
  icon: string;
  title: string;
  onClose: () => void;
  closeDisabled?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <div className="scrim open" />
      <div className="modal open" role="dialog" aria-modal="true" aria-label={title} style={wide ? { width: "min(820px, calc(100vw - 24px))" } : undefined}>
        <div className="dh">
          <span className="sq"><HvIcon name={icon} /></span>
          <div><h3>{title}</h3></div>
          <button type="button" className="ibtn x" onClick={onClose} disabled={closeDisabled} aria-label="Close"><HvIcon name="x" /></button>
        </div>
        {children}
      </div>
    </>
  );
}

import { HvIcon } from "@/features/hv/HvIcon";

import { Track, chipTone } from "../../_components/hv-bits";
import type { OffboardingCase, OnboardingCase } from "./dashboard-types";

// Case tiles follow the prototype's `.cases > .case` blocks (new screens/onboarding.html).

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return <span className="eyebrow" style={{ display: "block", marginBottom: 6 }}>{children}</span>;
}

function CaseHead({ name, chip }: { name: string; chip: React.ReactNode }) {
  return (
    <div className="h">
      <b>{name}</b>
      {chip}
      <button type="button" className="ibtn" style={{ width: 24, height: 24 }} aria-label="More options">
        <HvIcon name="more" />
      </button>
    </div>
  );
}

const META_ROW: React.CSSProperties = { display: "flex", gap: 12, flexWrap: "wrap", fontSize: 11.5, color: "var(--muted)", margin: "-4px 0 10px" };
const META_ITEM: React.CSSProperties = { display: "inline-flex", gap: 4, alignItems: "center" };

export function Meta({ members, date, person }: { members?: React.ReactNode; date: string; person?: string }) {
  return (
    <div style={META_ROW}>
      {person !== undefined ? <span style={META_ITEM}><HvIcon name="users" size={13} />{person}</span> : null}
      {members !== undefined ? <span style={META_ITEM}><HvIcon name="users" size={13} />{members}</span> : null}
      <span style={META_ITEM}><HvIcon name="cal" size={13} />{date}</span>
    </div>
  );
}

function OwnerInitials({ initials }: { initials: string }) {
  return <span className="avatar xs">{initials}</span>;
}

function OnboardingCaseCard({ c }: { c: OnboardingCase }) {
  return (
    <article className="case">
      <Eyebrow>Onboarding case</Eyebrow>
      <CaseHead name={c.name} chip={<span className={c.status === "Active" ? "chip green" : chipTone(c.status)}>{c.status}</span>} />
      <div className="m">{`${c.department}, ${c.location}`}</div>
      <Meta members={c.members} date={c.date} />
      <div className="pl"><span>Progress</span><span>{c.progress}%</span></div>
      <Track value={c.progress} />
      <div className="ft">
        <span className="who"><OwnerInitials initials={c.ownerInitials} />{c.ownerName}</span>
      </div>
    </article>
  );
}

function OffboardingCaseCard({ c }: { c: OffboardingCase }) {
  return (
    <article className="case">
      <Eyebrow>Offboarding case</Eyebrow>
      <CaseHead name={c.name} chip={<span className={c.status === "In Progress" ? "chip amber" : chipTone(c.status)}>{c.status}</span>} />
      <div className="m">{c.department}</div>
      <Meta members={c.members} date={c.date} />
      <div className="pl"><span>Checklist</span><span>{c.checklist}%</span></div>
      <Track value={c.checklist} />
      <div className="ft">
        <span className="who"><OwnerInitials initials={c.ownerInitials} /><span><b>{c.ownerName}</b><small>{c.ownerRole}</small></span></span>
      </div>
    </article>
  );
}

export function EmptyTile({ eyebrow, text }: { eyebrow: string; text: string }) {
  return (
    <div className="empty" style={{ alignSelf: "start" }}>
      <HvIcon name="inbox" />
      <span><b style={{ color: "var(--ink-2)" }}>{eyebrow}:</b> {text}</span>
    </div>
  );
}

export function CasesSection({
  onboardingCases,
  offboardingCases,
}: {
  onboardingCases: OnboardingCase[];
  offboardingCases: OffboardingCase[];
}) {
  return (
    <section className="card">
      <div className="ch">
        <h3>Onboarding Groups &amp; Offboarding Cases</h3>
        <p>Active Onboarding Groups &amp; offboarding Cases</p>
      </div>

      <div className="cases">
        {onboardingCases.map((c) => (
          <OnboardingCaseCard key={`on-${c.id}`} c={c} />
        ))}
        {onboardingCases.length === 0 ? (
          <EmptyTile eyebrow="Onboarding cases" text="No onboarding cases found." />
        ) : null}
        {offboardingCases.map((c) => (
          <OffboardingCaseCard key={`off-${c.id}`} c={c} />
        ))}
        {offboardingCases.length === 0 ? (
          <EmptyTile eyebrow="Offboarding cases" text="No offboarding cases found." />
        ) : null}
      </div>
    </section>
  );
}

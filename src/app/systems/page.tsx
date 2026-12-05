import Image from "next/image";
import Link from "next/link";
import { backendResponse } from "@/lib/backend";
import { HvIcon } from "@/features/hv/HvIcon";

import { getSessionOrNull } from "@/server/auth/session";

/**
 * System chooser for platform users.
 *
 * Two cards, one per product (HRMS and RMS). Each links straight into that system's
 * main dashboard — navigation from there is handled by the system's own layouts.
 */

type System = {
  name: string;
  full: string;
  description: string;
  href: string;
  cta: string;
  icon: string;
  /** Prototype accent class (`hr` violet, `rm` green — new screens/systems.html). */
  tone: "hr" | "rm";
};

const SYSTEMS: System[] = [
  {
    name: "HRMS",
    full: "Human Resource Management System",
    description:
      "Organization setup, employee lifecycle, attendance and leave, onboarding, exits, assets, payroll and helpdesk.",
    href: "/HRMS/Admin/dashboard",
    cta: "Open HRMS",
    tone: "hr",
    icon: "users",
  },
  {
    name: "RMS",
    full: "Recruitment Management System",
    description:
      "Job requisitions, candidate pipeline, interview scheduling, panel feedback and the public application portal.",
    href: "/RMS/dashboard",
    cta: "Open RMS",
    tone: "rm",
    icon: "brief",
  },
];

import { getAppParty } from "@/server/auth/party-auth";
import { initialsOr } from "@/lib/initials";

export default async function PlatformHome() {
  const session = await getSessionOrNull();
  const user = session?.user;
  let platformAccess = false;
  if (user) {
    try { platformAccess = (await backendResponse('/api/platform/access')).ok; } catch { /* Keep ordinary workspaces available. */ }
  }
  const partyWithAccess = user ? await getAppParty() : null;
  const userModules = partyWithAccess?.modules ?? []; // Default show all if public

  // Interviewers who are not recruiting staff land on their feedback tasks, the only RMS page they use.
  const rmsStaff = (partyWithAccess?.roles ?? []).some((role) => ["ADMIN", "HR", "RECRUITER"].includes(role));
  const partyRoles = partyWithAccess?.roles ?? [];
  const hrmsWorkOnly = !partyRoles.some((role) => ["ADMIN", "HR", "EMPLOYEE"].includes(role))
    && partyRoles.some((role) => ["FINANCE", "PAYROLL_MANAGER"].includes(role));
  const availableSystems = SYSTEMS.filter((system) =>
    !user || userModules.length === 0 || userModules.includes(system.name)
  ).map((system) => system.name === "RMS" && user && !rmsStaff ? { ...system, href: "/RMS/feedback" }
    // Finance or payroll logins without an employee record have no self-service pages; start them in Payroll.
    : system.name === "HRMS" && user && hrmsWorkOnly ? { ...system, href: "/HRMS/payroll" } : system);


  const arrow = <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden><path d="M5 12h14M12 5l7 7-7 7" /></svg>;

  // Markup and classes follow the approved prototype (new screens/systems.html); data and links are unchanged.
  return (
    <div className="hv system-choice" data-page="systems" style={{ minHeight: "100vh", gap: 0 }}>
      <header>
        <Link href="/" className="brand">
          <Image src="/brand/hirava-reference.png" alt="Hirava" width={51} height={30} priority />
          <strong>Hirava</strong>
        </Link>

        <div className="who">
          {user ? (
            <>
              <span className="pillu">
                {user.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element -- profile picture URL from the identity provider
                  <img src={user.picture} alt="" className="avatar xs" style={{ objectFit: "cover" }} />
                ) : (
                  <span className="avatar xs">{initialsOr("U", user.name || user.email).charAt(0)}</span>
                )}
                <span style={{ maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user.name || user.email}</span>
              </span>
              <Link href="/auth/logout" className="btn"><HvIcon name="logout" />Log Out</Link>
            </>
          ) : (
            <Link href="/auth/login?returnTo=/systems" className="btn primary"><HvIcon name="logout" />Log In</Link>
          )}
        </div>
      </header>

      <main>
        <h1>Choose a system</h1>
        <p className="lead">
          {user
            ? `Welcome back! Select the system you want to work in.`
            : `Select a system below. Log in with your Auth0 account to access.`}
        </p>

        <div className="sys">
          {availableSystems.map((system) => (
            <Link
              key={system.name}
              href={user ? system.href : `/auth/login?returnTo=${encodeURIComponent(system.href)}`}
              className={system.tone}
            >
              <span className="t"><HvIcon name={system.icon} /></span>
              <h2>{system.name}</h2>
              <p className="full">{system.full}</p>
              <p className="d">{system.description}</p>
              <span className="cta">{user ? system.cta : `Log in & ${system.cta}`} {arrow}</span>
            </Link>
          ))}
        </div>
        {platformAccess && <Link href="/platform/registrations" className="pa"><strong>Platform Admin</strong><span>Review company registrations and requested subscriptions →</span></Link>}
      </main>
    </div>
  );
}

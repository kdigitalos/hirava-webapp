import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { HvIcon } from "@/features/hv/HvIcon";
import { getSessionOrNull } from "@/server/auth/session";

import SubscriptionForm from "../_components/SubscriptionForm";
import { initialsOr } from "@/lib/initials";

export const metadata: Metadata = {
  title: "Client Subscription & Onboarding — Hirava Platform",
  description:
    "Register your organisation for Hirava Recruitment (RMS) and Human Resource Management Systems (HRMS).",
};

const HIGHLIGHTS = [
  {
    title: "Recruitment, end to end",
    body: "Job requisitions, candidate pipeline, interview scheduling and panel feedback in one place.",
  },
  {
    title: "The full employee lifecycle",
    body: "Onboarding, attendance and leave, performance, assets, payroll inputs and exits.",
  },
  {
    title: "Configured for you",
    body: "Choose RMS, HRMS or both and share the number of users you need.",
  },
];

const NEXT_STEPS = [
  "Submit your company details and preferred subscription.",
  "Your request is saved for follow-up using your primary contact details.",
  "Workspace access begins separately after activation is confirmed.",
];

export default async function SubscriptionPage() {
  const session = await getSessionOrNull();
  const user = session?.user;

  // Markup and classes follow the approved prototype language (new screens/systems.html header and cards).
  // Text, links and the registration form are unchanged; SubscriptionForm itself lives in app/_components.
  return (
    <div className="hv system-choice" data-page="systems" style={{ minHeight: "100vh", gap: 0 }}>
      <header>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginRight: 24 }}>
          <Link href="/" className="btn sm">← <span>Back to Login</span></Link>
          <Link href="/" className="brand">
            <Image src="/brand/hirava-reference.png" alt="Hirava" width={51} height={30} priority />
            <strong>Hirava</strong>
          </Link>
        </div>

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
              <Link href="/systems" className="btn">Systems</Link>
            </>
          ) : (
            <Link href="/" className="btn primary">Login</Link>
          )}
        </div>
      </header>

      <main style={{ maxWidth: 1100, textAlign: "left", display: "flex", flexDirection: "column", gap: 18 }}>
        <section style={{ textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Link href="/" className="more">&larr; Back to sign in</Link>
          <span className="chip dot">RMS &amp; HRMS Registration</span>
          <h1>Client Subscription &amp; Onboarding</h1>
          <p className="lead" style={{ maxWidth: 620, marginTop: 0 }}>
            Share a few details about your organisation and our onboarding team will
            contact you about the next steps. Submitting this form does not create a login or take payment.
          </p>
        </section>

        {/* Full-width strip instead of the old sticky side column, so nothing ends early beside the form. */}
        <div className="grid g12">
          <section className="card s6">
            <div className="ch"><h3>What you get</h3></div>
            <div className="list">
              {HIGHLIGHTS.map((item) => (
                <div key={item.title} className="li">
                  <span className="sq ic-green"><HvIcon name="check" /></span>
                  <div style={{ flex: 1, minWidth: 0 }}><b style={{ display: "block", fontWeight: 600 }}>{item.title}</b><small style={{ display: "block", fontSize: 11.5, color: "var(--muted)" }}>{item.body}</small></div>
                </div>
              ))}
            </div>
          </section>
          <section className="card s6">
            <div className="ch"><h3>What happens next</h3></div>
            <div className="list">
              {NEXT_STEPS.map((text, i) => (
                <div key={text} className="li">
                  <span className="sq">{i + 1}</span>
                  <div style={{ flex: 1, minWidth: 0 }}><small style={{ display: "block", whiteSpace: "normal", fontSize: 12.5, color: "var(--ink-2)" }}>{text}</small></div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <SubscriptionForm />
      </main>

      <footer style={{ borderTop: "1px solid var(--line)", background: "#fff" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, opacity: 0.6 }}><Image src="/brand/hirava-reference.png" alt="" width={41} height={24} style={{ width: "auto", height: 24 }} /><strong style={{ fontSize: 16 }}>Hirava</strong></span>
          <p style={{ fontSize: 12, color: "var(--muted)" }}>
            © {new Date().getFullYear()}
            {" Hirava. Human Resource & Recruitment Management."}
          </p>
        </div>
      </footer>
    </div>
  );
}

import Link from "next/link";

import { HvIcon } from "@/features/hv/HvIcon";

import { QUICK_ACTIONS } from "./dashboard-mock-data";

/** Prototype icons for the six quick actions (new screens/onboarding.html `.qa6`). */
const QA_ICON: Record<string, string> = {
  "add-person": "userplus",
  people: "users",
  grid: "file",
  plus: "door",
  document: "layers",
  audit: "grid",
};

export function QuickActions() {
  return (
    <section className="card">
      <div className="ch"><h3>Quick Actions</h3></div>
      <div className="qa6">
        {QUICK_ACTIONS.map((a) => {
          const inner = (
            <>
              <span className="sq"><HvIcon name={QA_ICON[a.icon] ?? "plus"} /></span>
              {a.label}
            </>
          );
          if (a.href) {
            return <Link key={a.label} href={a.href}>{inner}</Link>;
          }
          return <a key={a.label} role="button" tabIndex={0}>{inner}</a>;
        })}
      </div>
    </section>
  );
}

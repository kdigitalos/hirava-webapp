"use client";

import { usePathname } from "next/navigation";

import { SectionTabs } from "./hv-bits";

const tabs = [
  { href: "/Admin/Onboarding/groups", label: "Groups" },
  { href: "/Admin/Onboarding/candidates", label: "Candidates" },
  { href: "/Admin/Onboarding/templates", label: "Template" },
] as const;

/**
 * Groups / Candidates / Template tabs, as prototype pill tabs (`.tabs`).
 */
export function OnboardingSectionTabs() {
  const pathname = usePathname();
  return <SectionTabs pathname={pathname} tabs={tabs} />;
}

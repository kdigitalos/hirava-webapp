export type OnboardingNavItem = {
  href: string;
  label: string;
};

/** Admin → Onboarding sub-modules (Dashboard = onboarding home, not app `/`). */
export const onboardingNav: OnboardingNavItem[] = [
  { href: "/Admin/Onboarding/dashboard", label: "Dashboard" },
  { href: "/Admin/Onboarding/groups", label: "Groups" },
  { href: "/Admin/Onboarding/candidates", label: "Candidates" },
  { href: "/Admin/Onboarding/templates", label: "Templates" },
];

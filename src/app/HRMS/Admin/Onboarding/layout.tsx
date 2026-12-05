import { OnboardingSubnav } from "./_components/onboarding-subnav";

export default function AdminOnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="module-workspace">
      <OnboardingSubnav />
      <div className="module-workspace-content">
        {children}
      </div>
    </div>
  );
}

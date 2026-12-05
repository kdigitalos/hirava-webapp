import { Suspense } from "react";

import { RecruitmentSubnav } from "./_components/recruitment-subnav";

export default function AdminRecruitmentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="module-workspace">
      {/* Reads `?tab=`, so it needs its own boundary to stay prerenderable. */}
      <Suspense fallback={null}>
        <RecruitmentSubnav />
      </Suspense>
      <div className="module-workspace-content">{children}</div>
    </div>
  );
}

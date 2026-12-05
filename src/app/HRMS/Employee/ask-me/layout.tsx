import type { ReactNode } from "react";

import { EmployeeAskMeTopBar } from "./_components/employee-ask-me-top-bar";

// Employee Ask Me shell: prototype `.hv` scope (new screens/ask-me.html) with the section `.subnav` on top.
// The re-exported admin pages (reports, settings, roles-permissions) render as fragments inside this scope.
export default function EmployeeAskMeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="hv" data-page="ask-me">
      <EmployeeAskMeTopBar />
      {children}
    </div>
  );
}

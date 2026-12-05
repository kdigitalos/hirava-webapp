import { redirect } from "next/navigation";

import { EmployeeSidebar } from "@/app/components/EmployeeSidebar";
import { isAdminPanelRole } from "@/lib/app-role";
import { workspaceAccess } from "@/lib/roles";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { getAuth0Client } from "@/lib/auth0";
import { getAppUser } from "@/server/auth/get-app-user";

export default async function EmployeePortalLayout({
  children ,
}: {     
  children: React.ReactNode;
}) {
  // With no Auth0 credentials there is no session to read, and the checks
  // below would bounce every employee screen to "/". Skipping them in that
  // state gates nothing that was protected — once credentials exist the
  // original login and role redirects apply unchanged.
  const user = await getAppUser();
  if (getAuth0Client()) {
    if (!user) {
      redirect(getAuthLoginUrl());
    }
    /** Employee ESS is only for non–admin-panel roles; admins use `/admin` and related modules. */
    if (isAdminPanelRole(user.role)) {
      redirect("/admin/dashboard");
    }
  }

  // `h-full` gives EmployeeSidebar's `lg:h-full` a definite height to resolve
  // against, and the -mb-* pair lets the canvas reach the bottom edge —
  // matching the Admin module layouts.
  return (
    <div className="module-workspace">
      <EmployeeSidebar showTeamApprovals={workspaceAccess(user).teamApprovals} />
      <div className="module-workspace-content">{children}</div>
    </div>
  );
}

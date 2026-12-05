import { redirect } from "next/navigation";

import { isAdminPanelRole } from "@/lib/app-role";
import { getAuth0Client } from "@/lib/auth0";
import { getAppUser } from "@/server/auth/get-app-user";
import { hasRole } from "@/lib/roles";

/**
 * Route by the verified application account, not just the provider session.
 */
export default async function DashboardRouterPage() {
  if (!getAuth0Client()) {
    redirect("/");
  }

  const user = await getAppUser();
  if (!user) {
    redirect("/login?reason=session-expired");
  }

  if (isAdminPanelRole(user.role)) {
    redirect("/admin/dashboard");
  }

  // Finance or payroll logins without an employee record have no self-service dashboard.
  if (!hasRole(user, "employee") && hasRole(user, "finance", "payroll_manager")) {
    redirect("/HRMS/payroll");
  }

  redirect("/Employee/Dashboard");
}

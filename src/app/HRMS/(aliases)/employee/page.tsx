import { redirect } from "next/navigation";

import { isAdminPanelRole } from "@/lib/app-role";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { getAuth0Client } from "@/lib/auth0";
import { getAppUser } from "@/server/auth/get-app-user";

/** `/employee` → employee portal home (`/Employee/Dashboard`). */
export default async function EmployeeAliasPage() {
  if (!getAuth0Client()) {
    redirect("/");
  }
  const user = await getAppUser();
  if (!user) {
    redirect(getAuthLoginUrl());
  }
  if (isAdminPanelRole(user.role)) {
    redirect("/Admin");
  }
  redirect("/Employee/Dashboard");
}

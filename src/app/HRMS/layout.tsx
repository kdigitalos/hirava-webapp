import type { ReactNode } from "react";
import { AppToaster } from "@/app/components/app-toaster";
import { ModuleSubnavProvider } from "@/app/components/module-subnav-context";
import { requireSession } from "@/lib/require-session";
import { getAppUser } from "@/server/auth/get-app-user";
import { AccountNavigationProvider } from "@/features/auth/AccountNavigationContext";
import { WorkspaceShell } from "@/features/workspace/WorkspaceShell";
import { workspaceAccess } from "@/lib/roles";
export default async function HrmsLayout({children}:{children:ReactNode}) {
 await requireSession();
 const user = await getAppUser();
 return <AccountNavigationProvider allowed={workspaceAccess(user).accountAdmin}><ModuleSubnavProvider><WorkspaceShell module="HRMS" name={user?.name || user?.email || "Hirava user"} user={user}>{children}</WorkspaceShell><AppToaster /></ModuleSubnavProvider></AccountNavigationProvider>;
}

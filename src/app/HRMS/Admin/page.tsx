import Link from "next/link";
import { redirect } from "next/navigation";

import { isAdminPanelRole } from "@/lib/app-role";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { getAuth0Client } from "@/lib/auth0";
import { getAppUser } from "@/server/auth/get-app-user";

export default async function AdminDashboardPage() {
  if (!getAuth0Client()) {
    redirect("/");
  }

  const user = await getAppUser();
  if (!user) {
    redirect(getAuthLoginUrl());
  }
  if (!isAdminPanelRole(user.role)) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 p-6 md:p-8">
      <div>
        <h1 data-ui="title" className="text-2xl font-bold tracking-tight text-slate-900">Admin</h1>
        <p className="mt-1 text-sm text-slate-600">
          Signed in as <span className="font-medium text-slate-800">{user.email}</span>. Open the
          main HR overview or any module below.
        </p>
      </div>
      <ul className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <li>
          <Link
            href="/admin/dashboard"
            className="block rounded-xl px-4 py-3 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50"
          >
            HR overview dashboard →
          </Link>
        </li>
        <li>
          <Link
            href="/Admin/Onboarding/groups"
            className="block rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Onboarding
          </Link>
        </li>
        <li>
          <Link
            href="/Admin/EmployeeManagement/employee-directory"
            className="block rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Employee management
          </Link>
        </li>
        <li>
          <Link
            href="/Admin/EmployeeSelfService/dashboard"
            className="block rounded-xl px-4 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Employee self-service (preview)
          </Link>
        </li>
      </ul>
    </div>
  );
}

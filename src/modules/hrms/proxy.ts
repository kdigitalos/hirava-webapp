import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { publicUrl } from "@/lib/public-url";

import { UserRole } from "@/generated/prisma/enums";
import { isAdminPanelRole } from "@/lib/app-role";
import {
  ADMIN_ESS_BASE,
  EMPLOYEE_ESS_BASE,
  ESS_BASE_COOKIE,
} from "@/lib/ess-base";
import { getAuthLoginUrl } from "@/lib/auth-login-url";
import { getAuth0Client } from "@/lib/auth0";

async function fetchAppUserRole(request: NextRequest): Promise<UserRole | null> {
  try {
    const res = await fetch(new URL("/api/users/me", request.nextUrl.origin), {
      headers: {
        cookie: request.headers.get("cookie") ?? "",
      },
      cache: "no-store",
    });
    if (!res.ok) {
      return null;
    }
    const data = (await res.json()) as { role?: string };
    const raw = data.role;
    if (typeof raw !== "string") {
      return null;
    }
    return (Object.values(UserRole) as string[]).includes(raw)
      ? (raw as UserRole)
      : null;
  } catch {
    return null;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const normalized = pathname.replace(/\/$/, "") || "/";

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);
  // Public careers pages live outside the authenticated RMS layout.
  const legacyApplication = normalized.match(/^\/RMS\/candidate\/apply\/(\d+)$/);
  if (legacyApplication) return NextResponse.redirect(publicUrl(`/careers/apply/${legacyApplication[1]}`, request));
  const publicCareers = ["/careers", "/offer", "/application-status", "/book-interview"].includes(normalized) || /^\/careers\/apply\/\d+$/.test(normalized)
    || (["GET", "HEAD", "POST"].includes(request.method) && /^\/api\/v1\/careers\/interview-booking\/[A-Za-z0-9_-]{20,100}$/.test(normalized))
    || (["GET", "HEAD"].includes(request.method) && /^\/api\/v1\/careers\/offer-links\/(status\/)?[A-Za-z0-9_-]{20,100}(\/letter)?$/.test(normalized))
    || (request.method === "POST" && /^\/api\/v1\/careers\/offer-links\/[A-Za-z0-9_-]{20,100}\/respond$/.test(normalized))
    || normalized === "/voice-interview"
    || (request.method === "POST" && /^\/api\/voice-interview\/public\/(state|start|finish|speech|transcribe|answer|live|live-ready)$/.test(normalized))
    || (request.method === "POST" && /^\/api\/v1\/careers\/jobs\/\d+\/apply$/.test(normalized))
    || (["GET", "HEAD"].includes(request.method) && /^\/api\/v1\/careers\/jobs(?:\/\d+)?$/.test(normalized))
    || (request.method === "GET" && normalized === "/api/v1/auth/me");

  const auth0 = getAuth0Client();
  if (!auth0) {
    if (/^\/(HRMS|RMS)(\/|$)/i.test(pathname) && !request.cookies.get("hirava_new_session")?.value) {
      const login = publicUrl("/login", request);
      login.searchParams.set("returnTo", pathname + search);
      return NextResponse.redirect(login);
    }
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const authRes = await auth0.middleware(request);

  if (authRes.status >= 300 && authRes.status < 400) {
    return authRes;
  }

  const isPublic =
    publicCareers ||
    normalized === "/" ||
    normalized === "/systems" ||
    normalized === "/login" ||
    normalized === "/subscription" ||
    pathname.startsWith("/auth") ||
    pathname.startsWith("/api/auth") ||
    pathname.startsWith("/api/subscription-requests");

  // A provider cookie does not prove that FastAPI accepts the session. Let
  // rejected sessions render the recovery page instead of bouncing them back.
  const recoveringSession = normalized === "/login"
    && request.nextUrl.searchParams.get("reason") === "session-expired";
  if (normalized === "/login" && !recoveringSession) {
    const session = await auth0.getSession(request);
    if (session) {
      return NextResponse.redirect(publicUrl("/dashboard", request));
    }
    return authRes;
  } else if (!isPublic) {
    const session = await auth0.getSession(request);
    if (!session) {
      return NextResponse.redirect(
        publicUrl(getAuthLoginUrl(pathname + search), request),
      );
    }

    // Only these legacy HRMS redirects use the application role. Fetching it
    // for RMS pages adds a serial API round trip before navigation can render.
    const needsRoleRedirect = normalized.toLowerCase() === "/admin/dashboard"
      || normalized.toLowerCase() === "/hrms/admin/dashboard"
      || pathname.startsWith("/Admin/EmployeeSelfService")
      || pathname.startsWith("/Admin/AskMe");
    if (needsRoleRedirect) {
      const role = await fetchAppUserRole(request);
      if (
        !isAdminPanelRole(role) &&
        (normalized === "/" ||
          normalized.toLowerCase() === "/admin/dashboard" ||
          normalized.toLowerCase() === "/hrms/admin/dashboard")
      ) {
        return NextResponse.redirect(
          publicUrl("/Employee/Dashboard", request),
        );
      }
      /** Employees: never use `/Admin/EmployeeSelfService/*` — mirror under `/Employee/*`. */
      if (!isAdminPanelRole(role) && pathname.startsWith("/Admin/EmployeeSelfService")) {
        const rest =
          pathname.slice("/Admin/EmployeeSelfService".length) || "/dashboard";
        const suffix = rest.startsWith("/") ? rest : `/${rest}`;
        const target =
          suffix === "/dashboard"
            ? "/Employee/Dashboard"
            : `/Employee${suffix}`;
        return NextResponse.redirect(publicUrl(target, request));
      }
      /** Employees: Ask Me under `/Employee/ask-me` (home) and `/Employee/ask-me/*`. */
      if (!isAdminPanelRole(role) && pathname.startsWith("/Admin/AskMe")) {
        const rest = pathname.slice("/Admin/AskMe".length) || "/dashboard";
        let suffix = rest.startsWith("/") ? rest : `/${rest}`;
        if (suffix === "/dashboard" || suffix === "") {
          suffix = "";
        }
        return NextResponse.redirect(
          publicUrl(`/Employee/ask-me${suffix}`, request),
        );
      }
      if (isAdminPanelRole(role) && normalized === "/") {
        return NextResponse.redirect(
          publicUrl("/admin/dashboard", request),
        );
      }
    }
  }

  /** Avoid RSC `redirect()` on these indexes — can race the client router in dev. */
  if (normalized === "/Admin/Onboarding") {
    return NextResponse.redirect(
      publicUrl(`/Admin/Onboarding/dashboard${search}`, request),
    );
  }
  if (normalized === "/Admin/ExitManagement") {
    return NextResponse.redirect(
      publicUrl(`/Admin/ExitManagement/dashboard${search}`, request),
    );
  }
  if (normalized === "/Admin/EmployeeManagement") {
    return NextResponse.redirect(
      publicUrl(
        `/Admin/EmployeeManagement/employee-directory${search}`,
        request,
      ),
    );
  }
  if (normalized === "/Admin/EmployeeSelfService") {
    return NextResponse.redirect(
      publicUrl(
        `/Admin/EmployeeSelfService/dashboard${search}`,
        request,
      ),
    );
  }
  if (normalized === "/Admin/AssetManagement") {
    return NextResponse.redirect(
      publicUrl(
        `/Admin/AssetManagement/asset-categories${search}`,
        request,
      ),
    );
  }
  if (normalized === "/Admin/AttendanceLeave") {
    return NextResponse.redirect(
      publicUrl(
        `/Admin/AttendanceLeave/policy-configuration${search}`,
        request,
      ),
    );
  }
  if (normalized === "/Admin/AskMe") {
    return NextResponse.redirect(
      publicUrl(`/Admin/AskMe/dashboard${search}`, request),
    );
  }
  if (normalized === "/Employee") {
    return NextResponse.redirect(
      publicUrl(`/Employee/Dashboard${search}`, request),
    );
  }
  const res = NextResponse.next({
    request: { headers: requestHeaders },
  });

  authRes.headers.forEach((value: string, key: string) => {
    if (key.toLowerCase() === "set-cookie") {
      res.headers.append("Set-Cookie", value);
    }
  });

  if (pathname.startsWith("/Employee/") || pathname === "/Employee") {
    res.cookies.set(ESS_BASE_COOKIE, EMPLOYEE_ESS_BASE, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 400,
    });
  } else if (pathname.startsWith("/Admin/EmployeeSelfService")) {
    res.cookies.set(ESS_BASE_COOKIE, ADMIN_ESS_BASE, {
      path: "/",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 400,
    });
  }

  return res;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};

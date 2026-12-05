"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Layouts persist during navigation, so also detect expiry in an open tab. */
export function SessionGuard() {
  const pathname = usePathname();
  useEffect(() => {
    if (!/^\/(HRMS|RMS)(\/|$)/i.test(pathname)) return;
    const controller = new AbortController();
    let pending = false;
    let redirecting = false;
    async function check() {
      if (pending || redirecting || document.visibilityState === "hidden") return;
      pending = true;
      try {
        const response = await fetch("/api/v1/auth/me", { cache: "no-store", signal: controller.signal });
        if (response.status === 401 && !controller.signal.aborted) {
          redirecting = true;
          const returnTo = location.pathname + location.search;
          location.replace(`/login?reason=session-expired&returnTo=${encodeURIComponent(returnTo)}`);
        }
      } catch {
        // A network outage is not evidence that the user has signed out.
      } finally { pending = false; }
    }
    void check();
    const interval = window.setInterval(check, 60_000);
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      controller.abort();
      window.clearInterval(interval);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [pathname]);
  return null;
}

"use client";

import { EmployeeDashboardView } from "./employee-dashboard-view";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

import type { EmployeeSelfServiceDashboardResponse } from "@/contracts/api/employee-self-service/dashboard";
import { essBaseFromPathname } from "@/lib/ess-base";

export default function EmployeeSelfServiceDashboardPage() {
  const pathname = usePathname();
  const essBase = essBaseFromPathname(pathname);
  const [data, setData] = useState<EmployeeSelfServiceDashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/employee-self-service/dashboard", { cache: "no-store" });
      if (res.status === 401) {
        setError("Sign in to view your dashboard.");
        setData(null);
        return;
      }
      if (res.status === 403) {
        const body = await res.json().catch(() => null);
        setError(body?.detail === "No employee record linked to your account"
          ? "Your login is not linked to an employee profile. Ask HR to link your account before using self service."
          : "Your account does not have access to this employee dashboard. Ask your administrator to review your access.");
        setData(null);
        return;
      }
      if (res.status === 404) {
        setError(
          "The employee dashboard is unavailable. Please contact your administrator.",
        );
        setData(null);
        return;
      }
      if (res.status === 503) {
        setError("The service is temporarily unavailable. Please try again shortly.");
        setData(null);
        return;
      }
      if (!res.ok) {
        setError("Could not load dashboard data.");
        setData(null);
        return;
      }
      const j = (await res.json()) as EmployeeSelfServiceDashboardResponse;
      setData(j);
      setError(null);
    } catch {
      setError("Could not load dashboard data.");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return <EmployeeDashboardView data={data} error={error} loading={loading} onRetry={load} essBase={essBase} />;
}


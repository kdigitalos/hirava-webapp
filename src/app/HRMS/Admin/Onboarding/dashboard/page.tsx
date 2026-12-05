"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { HvIcon } from "@/features/hv/HvIcon";

import { CasesSection } from "./_components/cases-section";
import { FiltersBar } from "./_components/filters-bar";
import type {
  CandidateInProgress,
  DashboardFilters,
  DashboardPayload,
  OffboardingCase,
  OnboardingCase,
  TodaysTask,
} from "./_components/dashboard-types";
import { QuickActions } from "./_components/quick-actions";
import { StatCards } from "./_components/stat-cards";
import { TasksCandidatesSection } from "./_components/tasks-candidates-section";
import { initialsOr } from "@/lib/initials";

function initialsFromName(name: string): string {
  return initialsOr("HR", name);
}

export default function OnboardingDashboardPage() {
  const router = useRouter();
  const [loadError, setLoadError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<DashboardFilters>({
    team: "",
    location: "",
    status: "",
    owner: "",
    dateRange: "",
  });

  const dashboardUrl = useMemo(() => {
    const params = new URLSearchParams();
    if (filters.team) params.set("team", filters.team);
    if (filters.location) params.set("location", filters.location);
    if (filters.status) params.set("status", filters.status);
    if (filters.owner) params.set("owner", filters.owner);
    if (filters.dateRange) params.set("dateRange", filters.dateRange);
    const qs = params.toString();
    return qs ? `/api/admin/onboarding-dashboard?${qs}` : "/api/admin/onboarding-dashboard";
  }, [filters]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    setDashboardData(null);
    void fetch(dashboardUrl, { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Could not load onboarding dashboard. Please try again.");
        return res.json() as Promise<DashboardPayload>;
      })
      .then((data) => {
        if (!cancelled && data) setDashboardData(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Could not load dashboard.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [dashboardUrl]);

  const statValues = dashboardData?.stats ?? null;

  const onboardingCases: OnboardingCase[] = useMemo(() => {
    return (dashboardData?.onboardingGroups ?? []).map((group) => ({
      id: group.id,
      name: group.name,
      department: group.department || "—",
      location: group.location || "—",
      status: group.status,
      members: group.members,
      date: group.start,
      progress: group.progress,
      ownerInitials: group.manager ? initialsFromName(group.manager) : "—",
      ownerName: group.manager || "Unassigned",
    }));
  }, [dashboardData?.onboardingGroups]);

  const offboardingCases: OffboardingCase[] = useMemo(() => {
    return (dashboardData?.offboardingCases ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      department: item.department || "—",
      status: item.status,
      members: item.members,
      date: item.start,
      checklist: item.progress,
      ownerInitials: item.manager ? initialsFromName(item.manager) : "—",
      ownerName: item.manager || "Unassigned",
      ownerRole: "Manager",
    }));
  }, [dashboardData?.offboardingCases]);

  const todaysTasks: TodaysTask[] = useMemo(() => {
    return (dashboardData?.todaysTasks ?? []).map((task) => ({
      ...task,
      status: (task.status === "done"
        ? "pending-grey-done"
        : task.status === "in-progress"
          ? "in-progress"
          : "pending-orange") as TodaysTask["status"],
    }));
  }, [dashboardData?.todaysTasks]);

  const candidatesInProgress: CandidateInProgress[] = useMemo(() => {
    return (dashboardData?.candidatesInProgressList ?? []).map((candidate) => ({
      id: candidate.id,
      name: candidate.name,
      role: candidate.role,
      stage: candidate.stage,
      atRisk: candidate.atRisk,
      progress: candidate.progress,
      start: candidate.start,
      location: candidate.location,
    }));
  }, [dashboardData?.candidatesInProgressList]);

  function openTask(taskId: string) {
    if (taskId.startsWith("probation-")) {
      router.push(`/HRMS/Admin/EmployeeManagement/probation-management/${encodeURIComponent(taskId.slice(10))}`);
    } else {
      router.push("/HRMS/Admin/Onboarding/candidates");
    }
  }

  // Markup follows the approved prototype (new screens/onboarding.html); data, filters and links are unchanged.
  return (
    <div className="hv" data-page="onboarding">
      <div className="ph">
        <div>
          <h1>Dashboard</h1>
          <p>Manage Workforce Onboarding and Offboarding</p>
        </div>
        {loading ? <span className="chip grey"><HvIcon name="clock" />Loading live dashboard…</span> : null}
      </div>

      {loadError ? <div role="alert" className="info red"><HvIcon name="alert" />{loadError}</div> : null}
      <StatCards values={statValues} />
      <QuickActions />
      <FiltersBar filters={filters} onChange={setFilters} />
      {dashboardData ? <>
      <CasesSection
        onboardingCases={onboardingCases}
        offboardingCases={offboardingCases}
      />
      <TasksCandidatesSection
        tasks={todaysTasks}
        candidates={candidatesInProgress}
        actionBusyId={null}
        onCompleteTask={openTask}
      />
      </> : null}
    </div>
  );
}

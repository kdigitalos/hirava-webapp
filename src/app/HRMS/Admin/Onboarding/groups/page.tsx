import { viewData } from "@/lib/backend";
import Link from "next/link";

import {
  OnboardingCandidateStatus,
  OnboardingGroupStatus,
  type OnboardingGroup,
} from "@/generated/prisma/client";
import type { Prisma } from "@/generated/prisma/client";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";

import { UrlPager } from "../_components/hv-bits";
import { OnboardingSectionTabs } from "../_components/onboarding-section-tabs";
import { OnboardingGroupRowActions } from "./_components/onboarding-group-row-actions";
import { OnboardingGroupsFiltersForm } from "./onboarding-groups-filters-form";

export const dynamic = "force-dynamic";

function formatDayDdMmYyyy(d: Date | null): string {
  if (!d) return "—";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatStartWindow(start: Date | null, end: Date | null): string {
  if (!start && !end) return "—";
  return `${formatDayDdMmYyyy(start)} / ${formatDayDdMmYyyy(end)}`;
}

const STATUS_PILL: Record<OnboardingGroupStatus, string> = {
  ACTIVE: "chip green dot",
  CONVERSION_PENDING: "chip blue dot",
  DRAFT: "chip amber dot",
  ARCHIVED: "chip grey dot",
};

const STATUS_LABEL: Record<OnboardingGroupStatus, string> = {
  ACTIVE: "Active",
  CONVERSION_PENDING: "Conversion Pending",
  DRAFT: "Draft",
  ARCHIVED: "Archived",
};

function progressTone(percent: number): string {
  if (percent >= 75) return "var(--green)";
  if (percent >= 40) return "var(--amber)";
  return "var(--red)";
}

function qv(v: string | string[] | undefined): string {
  return Array.isArray(v) ? (v[0] ?? "") : (v ?? "");
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "", label: "All Status" },
  { value: "NOT_STARTED", label: "Not Started" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "PENDING_APPROVAL", label: "Pending Approval" },
  { value: "REJECTED", label: "Rejected" },
  { value: "COMPLETED", label: "Completed" },
  { value: OnboardingGroupStatus.ACTIVE, label: "Active" },
  { value: OnboardingGroupStatus.CONVERSION_PENDING, label: "Conversion Pending" },
  { value: OnboardingGroupStatus.DRAFT, label: "Draft" },
  { value: OnboardingGroupStatus.ARCHIVED, label: "Archived" },
];

const ROLE_OPTIONS: string[] = [
  "Software Engineer",
  "Sales Representative",
  "Marketing Specialist",
  "Data Analyst",
  "Team Lead",
];

export default async function OnboardingGroupsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = searchParams ? await searchParams : {};
  const selectedStatus = qv(params.status).toUpperCase();
  const selectedRole = qv(params.role);
  const query = qv(params.q).trim();
  const data = await viewData<{ groups: OnboardingGroup[]; candidateCounts: Record<string, number>; activeCount: number; startingSoonCount: number; draftCount: number; totalCandidates: number; roleOptions: string[]; loadError: string | null }>("onboarding-groups", { status: selectedStatus, role: selectedRole, q: query });
  const groups = data.groups.map(g => ({ ...g, windowStart: g.windowStart ? new Date(g.windowStart) : null, windowEnd: g.windowEnd ? new Date(g.windowEnd) : null }));
  const candidateCounts = new Map(Object.entries(data.candidateCounts));
  const { activeCount, startingSoonCount, draftCount, totalCandidates, roleOptions, loadError } = data;
  const PAGE_SIZE = 10;
  const totalGroups = groups.length;
  const pageCount = Math.max(1, Math.ceil(totalGroups / PAGE_SIZE));
  const rawPage = Number.parseInt(qv(params.page) || "1", 10);
  const currentPage = Math.min(
    Math.max(1, Number.isNaN(rawPage) ? 1 : rawPage),
    pageCount,
  );
  const pageStart = (currentPage - 1) * PAGE_SIZE;
  const pageGroups = groups.slice(pageStart, pageStart + PAGE_SIZE);

  const stats = [
    { label: "Active Groups", value: activeCount, hint: "Currently running", icon: "users", tone: "" },
    { label: "Starting Soon", value: startingSoonCount, hint: "Window begins after today", icon: "cal", tone: "ic-blue" },
    { label: "Drafts", value: draftCount, hint: "Save draft, not activated", icon: "edit", tone: "ic-amber" },
    { label: "Total Candidates", value: totalCandidates, hint: "Across all groups", icon: "userplus", tone: "ic-teal" },
  ] as const;

  // Markup follows the approved prototype language (new screens/onboarding.html); data and actions unchanged.
  return (
    <div className="hv" data-page="onboarding">
      {/* Tabs + Create Group */}
      <div className="ph">
        <OnboardingSectionTabs />
        <div className="actions">
          <Link href="/Admin/Onboarding/groups/create" className="btn primary">
            <HvIcon name="plus" />
            Create Group
          </Link>
        </div>
      </div>

      {loadError ? (
        <div className="info amber"><HvIcon name="alert" />{loadError}</div>
      ) : null}

      <div className="kpis">
        {stats.map((s) => (
          <div key={s.label} className="card kpi lift">
            <div className="k-top">
              <span className={`k-ico ${s.tone}`.trim()}><HvIcon name={s.icon} /></span>
              {s.label}
            </div>
            <div className="k-val"><CountUp value={s.value} /></div>
            <div className="k-sub">{s.hint}</div>
          </div>
        ))}
      </div>

      {/* Process Overview table; search + filters sit in its toolbar (GET form; selects auto-submit) */}
      <section className="card flush">
        <div className="ch">
          <h3>Process Overview</h3>
          <p>
            {totalGroups} {totalGroups === 1 ? "group" : "groups"}
          </p>
        </div>
        <OnboardingGroupsFiltersForm
          query={query}
          selectedStatus={selectedStatus}
          selectedRole={selectedRole}
          roleOptions={roleOptions}
          statusOptions={STATUS_OPTIONS}
        />
        <div className="tw">
          <table style={{ minWidth: 1100 }}>
            <thead>
              <tr>
                <th>Group Name</th>
                <th>Role</th>
                <th>Manager</th>
                <th>Start Window</th>
                <th>Candidates</th>
                <th>Progress</th>
                <th>Status</th>
                <th style={{ width: "1%", textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {groups.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="empty">
                      <HvIcon name="users" />
                      <span>
                        No groups yet.{" "}
                        <Link href="/Admin/Onboarding/groups/create" className="more">
                          Create a group
                        </Link>
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                pageGroups.map((g, idx) => {
                  const candidates = candidateCounts.get(g.id) ?? 0;
                  const percent = g.progressPercent;
                  return (
                    <tr key={g.id}>
                      <td>
                        <b style={{ fontWeight: 600 }}>
                          {pageStart + idx + 1}. {g.name}
                        </b>
                      </td>
                      <td>{g.roleLabel ?? "—"}</td>
                      <td>{g.manager ?? "—"}</td>
                      <td>{formatStartWindow(g.windowStart, g.windowEnd)}</td>
                      <td>{candidates}</td>
                      <td>
                        {percent !== null && percent !== undefined ? (
                          <span className="days" style={{ color: progressTone(percent) }}>{percent}%</span>
                        ) : (
                          <span style={{ color: "var(--muted-2)" }}>—</span>
                        )}
                      </td>
                      <td>
                        <span className={STATUS_PILL[g.status]}>{STATUS_LABEL[g.status]}</span>
                      </td>
                      <td>
                        <OnboardingGroupRowActions
                          id={g.id}
                          name={g.name}
                          groupCode={g.groupCode}
                          progressPercent={percent}
                          currentTask={g.currentTask}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        {totalGroups > 0 ? (
          <UrlPager total={totalGroups} pageSize={PAGE_SIZE} itemLabel="group" />
        ) : null}
      </section>
    </div>
  );
}

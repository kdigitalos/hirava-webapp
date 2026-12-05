"use client";

import { useState } from "react";

// ── Types ─────────────────────────────────────────────────────────────────────

type Tab =
  | "Overview"
  | "Improvement Areas"
  | "Action Plan"
  | "Reviews"
  | "Acknowledgment"
  | "View Timeline"
  | "Final Evaluation";

type Stakeholder = {
  name: string;
  role: string;
  avatarUrl?: string;
};

type Severity = "High" | "Medium" | "Low";

type ImprovementArea = {
  id: string;
  title: string;
  severity: Severity;
  currentPerformance: string;
  expectedPerformance: string;
  measurementCriteria: string;
};

type ActionPlanItem = {
  id: string;
  title: string;
  progressPct: number;
  actionSteps: string;
  responsibleOwner: string;
  supportProvided: string;
  targetDate: string;
  successCriteria: string;
};

type ReviewStatus = "Improving" | "On Track" | "At Risk" | "Off Track";

type ReviewItem = {
  id: string;
  title: string;
  date: string;
  status: ReviewStatus;
  body: string;
  reviewerInitials: string;
  reviewerName: string;
};

// ── Demo data (matches Figma) ────────────────────────────────────────────────

const TABS: Tab[] = [
  "Overview",
  "Improvement Areas",
  "Action Plan",
  "Reviews",
  "Acknowledgment",
  "View Timeline",
  "Final Evaluation",
];

const EMPLOYEE = {
  name: "Ram",
  code: "EMP001",
  role: "Senior Software Engineer",
  department: "Engineering",
  joined: "March 2023",
  tenure: "2 Years",
  manager: "Shiva",
  status: "Active" as const,
  rangeLabel: "Jan 15, 2026 – Apr 15, 2026",
  daysRemaining: 71,
  progressPct: 22,
  avatarUrl:
    "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=facearea&w=256&h=256&q=80",
};

const PIP_REASON = {
  headline: "Performance Below Expectations",
  detail:
    "Recent sprint deliverables have not met quality standards. Multiple code reviews required significant rework, and deadlines have been missed in the last two quarters.",
};

const TIMELINE = {
  startDate: "January 15, 2026",
  endDate: "April 15, 2026",
  duration: "90 Days",
};

const STAKEHOLDERS: Stakeholder[] = [
  {
    name: "Shiva",
    role: "Reporting Manager",
    avatarUrl:
      "https://images.unsplash.com/photo-1502685104226-ee32379fefbe?auto=format&fit=facearea&w=256&h=256&q=80",
  },
  {
    name: "Paru",
    role: "HR",
    avatarUrl:
      "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=facearea&w=256&h=256&q=80",
  },
];

const IMPROVEMENT_AREAS: ImprovementArea[] = [
  {
    id: "1",
    title: "Code Quality",
    severity: "High",
    currentPerformance: "Code requires multiple review cycles and often contains bugs that reach QA",
    expectedPerformance: "First-pass code review approval rate of 80%+, minimal bugs escaping to QA",
    measurementCriteria: "Pull request approval metrics, bug count in QA",
  },
  {
    id: "2",
    title: "Project Delivery",
    severity: "High",
    currentPerformance: "Missing sprint commitments 60% of the time",
    expectedPerformance: "Meet 90% of sprint commitments with accurate estimates",
    measurementCriteria: "Sprint completion rate, estimation accuracy",
  },
  {
    id: "3",
    title: "Technical Documentation",
    severity: "Medium",
    currentPerformance: "Documentation is incomplete or missing for features",
    expectedPerformance: "Complete technical documentation for all delivered features",
    measurementCriteria: "Documentation review by tech lead",
  },
];

const ACTION_PLAN: ActionPlanItem[] = [
  {
    id: "1",
    title: "Improve Code Review Pass Rate",
    progressPct: 45,
    actionSteps:
      'Complete "Clean Code" course, implement self-review checklist before submitting PRs, shadow senior developers during code reviews',
    responsibleOwner: "Ram",
    supportProvided:
      'Complete "Clean Code" course, implement self-review checklist before submitting PRs, shadow senior developers during code reviews',
    targetDate: "Mar 01, 2026",
    successCriteria: "Achieve 75% first-pass approval rate on PRs",
  },
  {
    id: "2",
    title: "Enhance Sprint Planning Accuracy",
    progressPct: 30,
    actionSteps:
      "Break down tasks into smaller units, use historical data for estimates, buffer for unknowns",
    responsibleOwner: "Ram",
    supportProvided: "Scrum Master coaching sessions",
    targetDate: "Mar 01, 2026",
    successCriteria: "Meet 85% of sprint commitments for 4 consecutive sprints",
  },
];

type TimelineEvent = {
  id: string;
  title: string;
  actor: string;
  time: string;
  date: string;
};

const TIMELINE_EVENTS: TimelineEvent[] = [
  {
    id: "1",
    title: "Review Added",
    actor: "sai kiran (manager)",
    time: "9:00 pm",
    date: "Jan 29, 2026",
  },
  {
    id: "2",
    title: "Review Added",
    actor: "sai kiran (manager)",
    time: "10:15 PM",
    date: "Jan 29, 2026",
  },
  {
    id: "3",
    title: "Employee Acknowledged",
    actor: "krishna (Employee)",
    time: "7:50 PM",
    date: "Jan 29, 2026",
  },
  {
    id: "4",
    title: "PIP Created",
    actor: "sai kiran (manager)",
    time: "3:00 PM",
    date: "Jan 29, 2026",
  },
];

const ACKNOWLEDGMENT = {
  title: "PIP Acknowledged",
  acknowledgedOn: "January 16, 2026",
  employeeComments:
    "I understand the areas that need improvement and appreciate the support being provided. I am committed to working on these goals.",
};

const REVIEWS: ReviewItem[] = [
  {
    id: "1",
    title: "Weekly Check in",
    date: "January 22, 2026",
    status: "Improving",
    body: "Positive progress. Last PR received approval with minor comments. Sprint planning shows better task breakdown.",
    reviewerInitials: "sk",
    reviewerName: "Sai kiran",
  },
  {
    id: "2",
    title: "Weekly Check in",
    date: "January 22, 2026",
    status: "On Track",
    body: "Ram has shown commitment to improvement. Enrolled in Clean Code course and completed first 3 modules. Started using self-review checklist.",
    reviewerInitials: "sk",
    reviewerName: "Sai kiran",
  },
];

const SUPPORT_DETAIL =
  "Weekly one-on-one mentoring sessions with Senior Architect, access to advanced coding courses on company learning platform, pair programming opportunities.";

const FOOTER_NOTE =
  "This plan is designed to support your growth. We are committed to providing the resources and guidance you need to succeed.";

// ── Icons ─────────────────────────────────────────────────────────────────────

function IconBuilding({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M3 21h18M5 21V7a2 2 0 012-2h10a2 2 0 012 2v14M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01" />
    </svg>
  );
}

function IconCalendar({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

function IconClock({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="9" strokeWidth={1.75} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75} d="M12 7v5l3 2" />
    </svg>
  );
}

function IconDoc({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M9 12h6m-6 4h6M7 3h8l5 5v11a2 2 0 01-2 2H7a2 2 0 01-2-2V5a2 2 0 012-2z" />
    </svg>
  );
}

function IconUsers({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M17 20h5v-2a4 4 0 00-3-3.87M9 20H2v-2a4 4 0 013-3.87m3 5.87a4 4 0 006 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
    </svg>
  );
}

function IconHandshake({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M11 17l-2 2a2 2 0 01-2.83 0l-1.17-1.17a2 2 0 010-2.83l5-5 4 4m-6-4l3-3 4 4 2-2a2 2 0 012.83 0l1.17 1.17a2 2 0 010 2.83l-5 5-3-3" />
    </svg>
  );
}

function IconRole({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M3 7h18M3 12h18M3 17h18" />
    </svg>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function PerformanceImprovementPlanPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");

  return (
    <div className="flex min-h-full flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Header */}
      <header className="flex flex-col gap-1">
        <h1 data-ui="title" className="text-2xl font-bold text-indigo-500">Performance Improvement Plans</h1>
        <p className="text-sm text-slate-500">Track and manage employee development plans</p>
      </header>

      {/* Employee overview card */}
      <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          {/* Left — employee */}
          <div className="flex items-start gap-4">
            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
              {EMPLOYEE.avatarUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={EMPLOYEE.avatarUrl} alt={EMPLOYEE.name} className="h-full w-full object-cover" />
              )}
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-lg font-bold text-slate-900">
                {EMPLOYEE.name} <span className="text-slate-600">( {EMPLOYEE.code} )</span>
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <IconRole className="h-4 w-4 text-slate-400" />
                  {EMPLOYEE.role}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <IconBuilding className="h-4 w-4 text-slate-400" />
                  {EMPLOYEE.department}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
                <span>Joined:</span>
                <span className="font-semibold text-indigo-500">{EMPLOYEE.joined}</span>
                <span className="text-slate-400">,</span>
                <span className="font-semibold text-indigo-500">{EMPLOYEE.tenure}</span>
                <span className="ml-2 text-slate-400">·</span>
                <span>Manager:</span>
                <span className="font-semibold text-indigo-500">{EMPLOYEE.manager}</span>
              </div>
            </div>
          </div>

          {/* Right — status + dates */}
          <div className="flex flex-col items-start gap-1.5 lg:items-end">
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500">Status:</span>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-500">
                {EMPLOYEE.status}
              </span>
            </div>
            <span className="inline-flex items-center gap-2 text-sm text-slate-600">
              <IconCalendar className="h-4 w-4 text-slate-400" />
              {EMPLOYEE.rangeLabel}
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-600">
              <IconClock className="h-4 w-4 text-slate-400" />
              {EMPLOYEE.daysRemaining} days remaining
            </span>
          </div>
        </div>

        {/* PIP progress */}
        <div className="mt-6">
          <p className="mb-2 text-base font-semibold text-slate-800">PIP Progress</p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-500 transition-[width]"
              style={{ width: `${EMPLOYEE.progressPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Tabs */}
      <nav
        className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-slate-200"
        aria-label="PIP sections"
      >
        {TABS.map((tab) => {
          const active = tab === activeTab;
          return (
            <button data-ui="button"
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={
                "relative -mb-px px-0.5 pb-3 pt-1 text-sm transition-colors " +
                (active
                  ? "font-semibold text-indigo-500"
                  : "font-medium text-slate-500 hover:text-slate-700")
              }
            >
              {tab}
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-indigo-500" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab content */}
      {activeTab === "Overview" ? (
        <div className="flex flex-col gap-6">
          {/* PIP Summary */}
          <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="text-slate-700"><IconDoc className="h-5 w-5" /></span>
              <h2 data-ui="section-title" className="text-base font-bold text-slate-900">PIP Summary</h2>
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">Reason for PIP</p>
            <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/70 p-4">
              <p className="text-sm font-bold text-indigo-500">{PIP_REASON.headline}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{PIP_REASON.detail}</p>
            </div>
          </section>

          {/* Timeline */}
          <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="text-indigo-500"><IconCalendar className="h-5 w-5" /></span>
              <h2 data-ui="section-title" className="text-base font-bold text-slate-900">Timeline</h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <TimelineCell label="Start Date" value={TIMELINE.startDate} />
              <TimelineCell label="End Date" value={TIMELINE.endDate} />
              <TimelineCell label="Duration" value={TIMELINE.duration} />
            </div>
          </section>

          {/* Assigned Stakeholders */}
          <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="text-emerald-600"><IconUsers className="h-5 w-5" /></span>
              <h2 data-ui="section-title" className="text-base font-bold text-slate-900">Assigned Stakeholders</h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {STAKEHOLDERS.map((s) => (
                <StakeholderCard key={s.name} {...s} />
              ))}
            </div>
          </section>

          {/* Support Provided by Company */}
          <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-2">
              <span className="text-amber-600"><IconHandshake className="h-5 w-5" /></span>
              <h2 data-ui="section-title" className="text-base font-bold text-slate-900">Support Provided by Company</h2>
            </div>
            <div className="mt-4 rounded-xl border border-amber-100 bg-orange-50/80 p-4">
              <p className="text-sm leading-relaxed text-slate-800">{SUPPORT_DETAIL}</p>
            </div>
            <p className="mt-4 text-sm text-slate-500">{FOOTER_NOTE}</p>
          </section>
        </div>
      ) : activeTab === "Improvement Areas" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Improvement Areas</h2>
            <p className="text-sm text-slate-500">
              Specific areas that require improvement with clear expectations
            </p>
          </header>
          {IMPROVEMENT_AREAS.map((area, idx) => (
            <ImprovementAreaCard key={area.id} area={area} index={idx + 1} />
          ))}
        </div>
      ) : activeTab === "Action Plan" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Action Plan</h2>
            <p className="text-sm text-slate-500">
              Concrete steps, owners, and success criteria to turn each improvement area into measurable progress
            </p>
          </header>
          {ACTION_PLAN.map((item, idx) => (
            <ActionPlanCard key={item.id} item={item} index={idx + 1} />
          ))}
        </div>
      ) : activeTab === "Reviews" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Rewiews &amp; Check-in</h2>
            <p className="text-sm text-slate-500">Regular reviews help track progress and provide feedback</p>
          </header>
          <ReviewTimeline reviews={REVIEWS} />
        </div>
      ) : activeTab === "Acknowledgment" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Employee Acknowledgement</h2>
            <p className="text-sm text-slate-500">
              Ensure transparency and mutual understanding of the improvement plan
            </p>
          </header>
          <AcknowledgmentCard />
        </div>
      ) : activeTab === "View Timeline" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Activity Timeline</h2>
            <p className="text-sm text-slate-500">Complete audit trail of all PIP activities and changes</p>
          </header>
          <ActivityTimelineCard events={TIMELINE_EVENTS} />
        </div>
      ) : activeTab === "Final Evaluation" ? (
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-1">
            <h2 data-ui="section-title" className="text-lg font-bold text-slate-900">Final Evaluation &amp; Outcome</h2>
            <p className="text-sm text-slate-500">
              Complete the final assessment and determine the outcome of this PIP
            </p>
          </header>
          <FinalEvaluationCard />
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
          <p className="text-sm font-medium text-slate-600">
            <span className="font-semibold text-slate-800">{activeTab}</span> content will appear here.
          </p>
        </div>
      )}
    </div>
  );
}

// ── Subcomponents ────────────────────────────────────────────────────────────

function TimelineCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
      <p className="text-sm font-semibold text-indigo-500">{label}</p>
      <p className="mt-1 text-base font-semibold text-slate-800">{value}</p>
    </div>
  );
}

function StakeholderCard({ name, role, avatarUrl }: Stakeholder) {
  return (
    <div data-ui="surface" className="flex items-center gap-3 rounded-xl border border-slate-100 bg-white p-4">
      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
        {avatarUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
        )}
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-indigo-500">{name}</p>
        <p className="truncate text-xs text-slate-500">{role}</p>
      </div>
    </div>
  );
}

function severityBadgeClasses(sev: Severity): string {
  switch (sev) {
    case "High":
      return "bg-rose-100 text-rose-600";
    case "Medium":
      return "bg-amber-100 text-amber-700";
    case "Low":
      return "bg-emerald-100 text-emerald-700";
  }
}

function ImprovementAreaCard({ area, index }: { area: ImprovementArea; index: number }) {
  return (
    <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-semibold text-white">
          {index}
        </span>
        <h3 className="text-lg font-bold text-slate-900">{area.title}</h3>
        <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${severityBadgeClasses(area.severity)}`}>
          {area.severity}
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <PerformancePanel
          dotClass="bg-orange-500"
          label="Current Performance"
          body={area.currentPerformance}
          bodyClass="border-amber-100 bg-amber-50/70 text-slate-800"
        />
        <PerformancePanel
          dotClass="bg-emerald-500"
          label="Expected Performance"
          body={area.expectedPerformance}
          bodyClass="border-emerald-100 bg-emerald-50/70 text-slate-800"
        />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <p className="text-sm font-semibold text-slate-800">Measurement Criteria</p>
        <p className="mt-1 text-sm text-slate-500">{area.measurementCriteria}</p>
      </div>
    </section>
  );
}

function PerformancePanel({
  dotClass,
  label,
  body,
  bodyClass,
}: {
  dotClass: string;
  label: string;
  body: string;
  bodyClass: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${dotClass}`} />
        <p className="text-sm font-semibold text-slate-700">{label}</p>
      </div>
      <div className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${bodyClass}`}>{body}</div>
    </div>
  );
}

function IconChecklist({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2M9 13l2 2 4-4" />
    </svg>
  );
}

function IconPerson({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M5.121 17.804A13.937 13.937 0 0112 16c2.5 0 4.847.655 6.879 1.804M15 10a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}

function IconBook({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

function IconTarget({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="9" strokeWidth={1.75} />
      <circle cx="12" cy="12" r="5" strokeWidth={1.75} />
      <circle cx="12" cy="12" r="1.5" strokeWidth={1.75} />
    </svg>
  );
}

function ActionPlanCard({ item, index }: { item: ActionPlanItem; index: number }) {
  const pct = Math.max(0, Math.min(100, item.progressPct));
  return (
    <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      {/* Header row */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500 text-sm font-semibold text-white">
          {index}
        </span>
        <h3 className="text-lg font-bold text-slate-900">{item.title}</h3>
      </div>

      {/* Progress */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-slate-800">Progress</p>
          <p className="text-sm font-semibold text-slate-800">{pct}%</p>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-500 transition-[width]"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Meta rows */}
      <div className="mt-5 flex flex-col gap-4">
        <MetaRow icon={<IconChecklist className="h-5 w-5 text-slate-500" />} label="Action Steps" body={item.actionSteps} />
        <MetaRow icon={<IconPerson className="h-5 w-5 text-slate-500" />} label="Responsible Owner" body={item.responsibleOwner} />
        <MetaRow icon={<IconBook className="h-5 w-5 text-slate-500" />} label="Support Provided" body={item.supportProvided} />
      </div>

      {/* Footer cards */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center gap-2">
            <IconCalendar className="h-5 w-5 text-indigo-500" />
            <p className="text-sm font-semibold text-indigo-500">Target Date</p>
          </div>
          <p className="mt-1 text-base font-semibold text-slate-800">{item.targetDate}</p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-4">
          <div className="flex items-center gap-2">
            <IconTarget className="h-5 w-5 text-emerald-600" />
            <p className="text-sm font-semibold text-emerald-700">Success Criteria</p>
          </div>
          <p className="mt-1 text-sm font-semibold text-emerald-700">{item.successCriteria}</p>
        </div>
      </div>
    </section>
  );
}

function MetaRow({ icon, label, body }: { icon: React.ReactNode; label: string; body: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-slate-800">{label}</p>
        <p className="mt-0.5 text-sm leading-relaxed text-slate-500">{body}</p>
      </div>
    </div>
  );
}

function reviewStatusClasses(status: ReviewStatus): string {
  switch (status) {
    case "Improving":
    case "On Track":
      return "bg-emerald-100 text-emerald-700";
    case "At Risk":
      return "bg-amber-100 text-amber-700";
    case "Off Track":
      return "bg-rose-100 text-rose-700";
  }
}

function ReviewTimeline({ reviews }: { reviews: ReviewItem[] }) {
  return (
    <ol className="relative flex flex-col gap-6">
      {reviews.map((r, idx) => {
        const isLast = idx === reviews.length - 1;
        return (
          <li key={r.id} className="relative flex gap-4">
            {/* Left rail: circle + connector line */}
            <div className="relative flex shrink-0 flex-col items-center">
              <span className="z-10 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100 text-rose-500">
                <IconCalendar className="h-5 w-5" />
              </span>
              {!isLast && (
                <span aria-hidden className="mt-1 w-0.5 flex-1 bg-slate-200" />
              )}
            </div>

            {/* Right side: card */}
            <ReviewCard review={r} />
          </li>
        );
      })}
    </ol>
  );
}

function FinalEvaluationCard() {
  return (
    <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
      <div className="flex flex-col items-center justify-center gap-4 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-500">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
              d="M9 12l2 2 4-4m5 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
        <div>
          <p className="text-lg font-bold text-slate-900">PIP evaluation pending</p>
          <p className="mt-1 text-sm text-slate-500">
            The manager or HR will complete the final evaluation
          </p>
        </div>
      </div>
    </section>
  );
}

function ActivityTimelineCard({ events }: { events: TimelineEvent[] }) {
  return (
    <section data-ui="surface" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-bold text-slate-900">Timeline &amp; Activity Log</h3>
      <ol className="mt-6 flex flex-col">
        {events.map((ev, idx) => {
          const isLast = idx === events.length - 1;
          return (
            <li key={ev.id} className="flex gap-4">
              {/* Left rail: dot + connector */}
              <div className="relative flex shrink-0 flex-col items-center">
                <span className="z-10 flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 ring-4 ring-white">
                  <span className="h-1.5 w-1.5 rounded-full bg-white" />
                </span>
                {!isLast && <span aria-hidden className="mt-1 w-0.5 flex-1 bg-slate-200" />}
              </div>

              {/* Right: event body + date */}
              <div className={`flex flex-1 items-start justify-between gap-4 ${isLast ? "pb-0" : "pb-8"}`}>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-slate-900">{ev.title}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{ev.actor}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{ev.time}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2 text-sm text-slate-700">
                  <IconClock className="h-4 w-4 text-indigo-500" />
                  <span>{ev.date}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function AcknowledgmentCard() {
  return (
    <section className="rounded-2xl border border-emerald-100 bg-emerald-50/60 p-5 shadow-sm sm:p-6">
      <h3 className="text-lg font-bold text-slate-900">{ACKNOWLEDGMENT.title}</h3>
      <p className="mt-0.5 text-sm text-slate-500">
        Acknowledged on {ACKNOWLEDGMENT.acknowledgedOn}
      </p>

      <p className="mt-5 text-sm font-semibold text-slate-700">Employee Comments:</p>
      <div data-ui="surface" className="mt-2 rounded-xl border border-slate-200 bg-white px-4 py-3">
        <p className="text-sm leading-relaxed text-slate-700">{ACKNOWLEDGMENT.employeeComments}</p>
      </div>
    </section>
  );
}

function ReviewCard({ review }: { review: ReviewItem }) {
  return (
    <article data-ui="surface" className="flex-1 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{review.title}</h3>
          <p className="mt-0.5 text-sm text-slate-500">{review.date}</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-semibold ${reviewStatusClasses(review.status)}`}>
          {review.status}
        </span>
      </div>

      <div className="mt-4 rounded-xl border border-amber-100 bg-orange-50/70 px-4 py-3">
        <p className="text-sm leading-relaxed text-slate-800">{review.body}</p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 text-xs font-semibold uppercase text-indigo-500">
          {review.reviewerInitials}
        </span>
        <p className="text-sm text-slate-600">
          Reviewed by <span className="font-medium text-slate-700">{review.reviewerName}</span>
        </p>
      </div>
    </article>
  );
}

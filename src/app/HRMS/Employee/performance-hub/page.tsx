"use client";

// Employee Performance Hub. Markup follows the approved prototype language (new screens/self-service.html,
// reviews.html and feedback.html); data, API calls and behaviour are unchanged from the original page.

import { useCallback, useEffect, useState } from "react";

import { HvTabs } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import { toast } from "@/lib/toast";

import { AppraisalTab } from "./AppraisalTab";
import { GiveFeedbackModal, type CreatedFeedback } from "./GiveFeedbackModal";
import { GoalModal, type GoalFormInitial } from "./GoalModal";
import css from "./performance.module.css";
import { initialsOr } from "@/lib/initials";

// ── Types (mirror /api/performance-hub) ────────────────────────────────────────

type Tab = "Dashboard" | "Goals" | "Reviews" | "Appraisal";
const TAB_ITEMS = (["Dashboard", "Goals", "Reviews", "Appraisal"] as const).map((t) => [t, t] as const);

type Goal = {
  id: string;
  title: string;
  description: string;
  progress: number;
  weight: number;
  weightLabel: string;
  target: string | null;
  dueDate: string | null;
  dueDateISO: string;
  createdDate: string;
  owner: string;
  commentCount: number;
  tags: string[];
  status: "ACTIVE" | "COMPLETED" | "ARCHIVED";
};

type RecentFeedback = { id: string; reviewer: string; rating: number; comment: string; date: string };

type HubPayload = {
  employeeName: string;
  stats: { activeGoals: number; avgProgress: number; recentFeedbackCount: number; appraisalStatus: string };
  goals: Goal[];
  recentFeedback: RecentFeedback[];
};

type FeedbackItem = {
  id: string;
  reviewer: string;
  rating: number;
  comment: string;
  date: string;
  direction: "Received" | "Given";
  sentiment?: "Positive" | "Negative";
  avatarUrl?: string;
};

// ── Small pieces ──────────────────────────────────────────────────────────────

function Stars({ rating }: { rating: number }) {
  return (
    <span className={css.starsRo} aria-label={`${rating} / 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <svg key={n} className={n <= rating ? css.on : undefined} fill="currentColor" viewBox="0 0 20 20" aria-hidden>
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </span>
  );
}

function Progress({ value, warn }: { value: number; warn?: boolean }) {
  return (
    <span className={`track ${css.bar}`}>
      <i className={warn ? css.warn : undefined} style={{ width: `${value}%` }} />
    </span>
  );
}

// ── Cards ───────────────────────────────────────────────────────────────────

function GoalCard({ goal }: { goal: Goal }) {
  return (
    <div className={css.box}>
      <b className={css.boxTitle}>{goal.title}</b>
      <Progress value={goal.progress} warn={goal.progress < 50} />
      <div className={css.split}>
        <span className={css.accent}>{goal.progress}% Complete</span>
        <span>Due:{goal.dueDate ?? "—"}</span>
      </div>
    </div>
  );
}

function FeedbackCard({ item }: { item: RecentFeedback }) {
  return (
    <div className={css.box}>
      <div className={css.split}>
        <b className={css.boxTitle}>{item.reviewer}</b>
        <Stars rating={item.rating} />
      </div>
      <p className={css.clamp}>{item.comment}</p>
      <small className={css.meta}>{item.date}</small>
    </div>
  );
}

function GoalsGridCard({ goal, onEdit }: { goal: Goal; onEdit: (g: Goal) => void }) {
  return (
    <article className={css.box}>
      <div className={css.split}>
        <b className={css.boxTitle}>{goal.title}</b>
        {goal.status === "COMPLETED" ? <span className="chip green">Done</span> : null}
      </div>
      <p className={css.boxText}>{goal.description}</p>

      <div>
        <div className={css.split}>
          <span>Progress</span>
          <b>{goal.progress}%</b>
        </div>
        <Progress value={goal.progress} />
      </div>

      <div className={css.metaRow}>
        <span><HvIcon name="users" />{goal.owner}</span>
        <span><HvIcon name="cal" />{goal.dueDate ?? goal.createdDate}</span>
        {goal.weight > 0 ? <span>{goal.weightLabel}</span> : null}
      </div>

      {goal.tags.length > 0 ? (
        <div className="skills">
          {goal.tags.map((tag) => (
            <span key={tag} className="tag">{tag}</span>
          ))}
        </div>
      ) : null}

      <button type="button" className={`btn sm ${css.grow}`} onClick={() => onEdit(goal)}>
        Update progress
      </button>
    </article>
  );
}

function GoalsTab({ goals, onAdd, onEdit }: { goals: Goal[]; onAdd: () => void; onEdit: (g: Goal) => void }) {
  const [search, setSearch] = useState("");
  const visible = goals.filter(
    (g) => g.title.toLowerCase().includes(search.toLowerCase()) || g.description.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <section className="card">
      <div className="ch">
        <span className="sq"><HvIcon name="target" /></span>
        <h3>Goals</h3>
        <div className="r">
          <div className={`in-ico ${css.search}`}>
            <HvIcon name="search" />
            <input
              type="text"
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search goals..."
              aria-label="Search goals"
            />
          </div>
          <button type="button" className="btn primary" onClick={onAdd}>
            <HvIcon name="plus" />
            Add Goal
          </button>
        </div>
        <p>Manage and track your objectives</p>
      </div>

      {visible.length === 0 ? (
        <div className="empty"><HvIcon name="target" />No goals yet. Click “Add Goal” to create one.</div>
      ) : (
        <div className={css.grid}>
          {visible.map((goal) => (
            <GoalsGridCard key={goal.id} goal={goal} onEdit={onEdit} />
          ))}
        </div>
      )}
    </section>
  );
}

function FeedbackFullCard({ item }: { item: FeedbackItem }) {
  const initials =
    initialsOr("??", item.reviewer.replace(/^(From|To)\s+/i, ""));
  return (
    <article className={css.box}>
      <div className={css.split}>
        <div className="who">
          <span className={`avatar ${css.avatar}`}>
            {item.avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.avatarUrl} alt="" referrerPolicy="no-referrer" width={40} height={40} />
            ) : (
              initials
            )}
          </span>
          <div>
            <b>{item.reviewer}</b>
            <small>{item.date}</small>
            <Stars rating={item.rating} />
          </div>
        </div>
        {item.sentiment ? (
          <span className={`chip ${item.sentiment === "Positive" ? "green" : "red"}`}>
            <HvIcon name="check" />
            {item.sentiment}
          </span>
        ) : null}
      </div>
      <p className={css.boxText}>{item.comment}</p>
    </article>
  );
}

function ReviewsTab() {
  const [direction, setDirection] = useState<"Received" | "Given">("Received");
  const [search, setSearch] = useState("");
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/performance-feedback", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        if (!res.ok) return;
        const data: unknown = await res.json();
        const items = (data as { items?: FeedbackItem[] })?.items ?? (data as FeedbackItem[]);
        if (!cancelled && Array.isArray(items)) setFeedbacks(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const received = feedbacks.filter((f) => f.direction === "Received");
  const given = feedbacks.filter((f) => f.direction === "Given");
  const active = direction === "Received" ? received : given;
  const visible = active.filter(
    (f) => f.reviewer.toLowerCase().includes(search.toLowerCase()) || f.comment.toLowerCase().includes(search.toLowerCase()),
  );

  function handleCreated(item: CreatedFeedback) {
    setFeedbacks((prev) => [item as FeedbackItem, ...prev]);
    setDirection("Given");
  }

  return (
    <section className="card flush">
      <div className="ch">
        <span className="sq"><HvIcon name="msg" /></span>
        <div>
          <span className="eyebrow">Reviews · Track goals, feedback, and reviews in one place</span>
          <h3>Feedback</h3>
        </div>
        <div className="r">
          <button type="button" className="btn primary" onClick={() => setFeedbackModalOpen(true)}>
            <HvIcon name="plus" />
            Give Feedback
          </button>
        </div>
        <p>Give and receive continuous feedback</p>
      </div>

      <GiveFeedbackModal open={feedbackModalOpen} onClose={() => setFeedbackModalOpen(false)} onCreated={handleCreated} />

      <div className="toolbar">
        <HvTabs
          items={[
            ["Received", `Received (${received.length})`],
            ["Given", `Given (${given.length})`],
          ] as const}
          value={direction}
          onChange={setDirection}
          label="Feedback direction"
        />
        <div className={`in-ico ${css.search}`}>
          <HvIcon name="search" />
          <input
            type="text"
            className="input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search feedback..."
            aria-label="Search feedback"
          />
        </div>
      </div>

      <div className={css.pad}>
        {visible.length === 0 ? (
          <div className="empty"><HvIcon name="msg" />No feedback found.</div>
        ) : (
          <div className={css.grid}>
            {visible.map((item) => <FeedbackFullCard key={item.id} item={item} />)}
          </div>
        )}
      </div>
    </section>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function EmployeePerformanceHubPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Dashboard");
  const [data, setData] = useState<HubPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [goalModal, setGoalModal] = useState<{ open: boolean; mode: "create" | "edit"; initial: GoalFormInitial | null }>({
    open: false,
    mode: "create",
    initial: null,
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/performance-hub", { cache: "no-store", credentials: "include" });
      const json = (await res.json().catch(() => null)) as HubPayload | { error?: string } | null;
      if (!res.ok || !json || "error" in json) {
        throw new Error((json as { error?: string })?.error || `Failed (${res.status})`);
      }
      setData(json as HubPayload);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not load performance hub");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreateGoal = () => setGoalModal({ open: true, mode: "create", initial: null });
  const openEditGoal = (g: Goal) =>
    setGoalModal({
      open: true,
      mode: "edit",
      initial: {
        id: g.id,
        title: g.title,
        description: g.description,
        progress: g.progress,
        weight: g.weight,
        target: g.target ?? "",
        dueDateISO: g.dueDateISO,
        tags: g.tags,
      },
    });

  const goals = data?.goals ?? [];
  const stats = data?.stats ?? { activeGoals: 0, avgProgress: 0, recentFeedbackCount: 0, appraisalStatus: "—" };
  const recentFeedback = data?.recentFeedback ?? [];

  return (
    <div className="hv" data-page="self-service">
      <div className="ph">
        <div>
          <h1>My Performance</h1>
          <p>Track your goals, feedback, and appraisals</p>
        </div>
      </div>

      <HvTabs items={TAB_ITEMS} value={activeTab} onChange={setActiveTab} label="Performance hub sections" />

      {activeTab === "Goals" && <GoalsTab goals={goals} onAdd={openCreateGoal} onEdit={openEditGoal} />}
      {activeTab === "Reviews" && <ReviewsTab />}
      {activeTab === "Appraisal" && <AppraisalTab />}

      {activeTab === "Dashboard" && (
        <>
          <div className="kpis">
            <div className="card kpi lift">
              <div className="k-top"><span className="k-ico ic-red"><HvIcon name="target" /></span>Active Goals</div>
              <div className="k-val">{loading ? "—" : <CountUp value={stats.activeGoals} />}</div>
            </div>
            <div className="card kpi lift">
              <div className="k-top"><span className="k-ico ic-green"><HvIcon name="trend" /></span>Avg Progress</div>
              <div className="k-val">{loading ? "—" : <CountUp value={stats.avgProgress} suffix="%" />}</div>
            </div>
            <div className="card kpi lift">
              <div className="k-top"><span className="k-ico ic-amber"><HvIcon name="msg" /></span>Recent Feedback</div>
              <div className="k-val">{loading ? "—" : <CountUp value={stats.recentFeedbackCount} />}</div>
              <div className="k-sub">Last 30 days</div>
            </div>
            <div className="card kpi lift">
              <div className="k-top"><span className="k-ico"><HvIcon name="board" /></span>Appraisal Status</div>
              <div className={`k-val ${css.kText}`}>{loading ? "—" : stats.appraisalStatus}</div>
            </div>
          </div>

          <section className="card">
            <div className="ch"><span className="sq"><HvIcon name="cal" /></span><h3>My Goals</h3></div>
            {goals.length === 0 ? (
              <div className="empty"><HvIcon name={loading ? "clock" : "target"} />{loading ? "Loading…" : "No goals yet."}</div>
            ) : (
              <div className={css.grid}>
                {goals.map((g) => (
                  <GoalCard key={g.id} goal={g} />
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="ch">
              <span className="sq"><HvIcon name="msg" /></span>
              <h3>Recent Feedback</h3>
              <div className="r">
                <button type="button" className="more" onClick={() => setActiveTab("Reviews")}>
                  View All <HvIcon name="chev" />
                </button>
              </div>
            </div>
            {recentFeedback.length === 0 ? (
              <div className="empty"><HvIcon name="msg" />No recent feedback.</div>
            ) : (
              <div className={css.grid}>
                {recentFeedback.map((f) => (
                  <FeedbackCard key={f.id} item={f} />
                ))}
              </div>
            )}
          </section>

          <section className="card">
            <div className="ch"><h3>Quick Actions</h3></div>
            <div className={css.qa}>
              {[
                { label: "Add New Goal", icon: "target", onClick: openCreateGoal },
                { label: "View Appraisal", icon: "board", onClick: () => setActiveTab("Appraisal") },
                { label: "Give Feedback", icon: "msg", onClick: () => setActiveTab("Reviews") },
              ].map((action) => (
                <button key={action.label} type="button" onClick={action.onClick}>
                  <span className="sq"><HvIcon name={action.icon} /></span>
                  {action.label}
                  <span className={css.arr}><HvIcon name="chev" /></span>
                </button>
              ))}
            </div>
          </section>
        </>
      )}

      <GoalModal
        open={goalModal.open}
        mode={goalModal.mode}
        initial={goalModal.initial}
        onClose={() => setGoalModal((p) => ({ ...p, open: false }))}
        onSaved={() => void load()}
      />
    </div>
  );
}

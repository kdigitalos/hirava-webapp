"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { HvTabs } from "@/features/hr-operations/hv-kit";
import styles from "@/app/Admin/EmployeeSelfService/my-tasks/my-tasks.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────

type TaskStatus = "Pending" | "Over Due" | "Completed";
type TaskCategory = "Hr" | "On boarding" | "HR" | "Training" | "Support";

type Task = {
  id: string;
  /** HR-assigned checklist rows vs Ask Me tickets assigned to you as agent */
  kind?: "task" | "ticket";
  title: string;
  category: TaskCategory;
  date: string;
  /** ISO date string for "due today" comparison */
  dueIso: string;
  status: TaskStatus;
};

function todayIsoLocal(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_CHIP: Record<TaskStatus, string> = {
  "Pending":   "chip amber dot",
  "Over Due":  "chip red dot",
  "Completed": "chip green dot",
};

function computeStats(tasks: Task[]) {
  const todayIso = todayIsoLocal();
  return {
    total:     tasks.length,
    dueToday:  tasks.filter((t) => t.dueIso === todayIso && t.status !== "Completed").length,
    overdue:   tasks.filter((t) => t.status === "Over Due").length,
    completed: tasks.filter((t) => t.status === "Completed").length,
  };
}

type Filter = "All" | "On boarding" | "Due Today";

// ── Component ─────────────────────────────────────────────────────────────────

export default function EmployeeMyTasksPage() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [listReady, setListReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refreshTasks = useCallback(async () => {
    const res = await fetch("/api/employee-tasks", { cache: "no-store" });
    if (!res.ok) {
      setLoadError("Could not load tasks.");
      setTasks([]);
      return;
    }
    setLoadError(null);
    const data = (await res.json()) as { items?: Task[] };
    setTasks(Array.isArray(data.items) ? data.items : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await refreshTasks();
      } finally {
        if (!cancelled) setListReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshTasks]);

  const stats = useMemo(() => computeStats(tasks), [tasks]);

  const filtered = tasks.filter((t) => {
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase());
    const matchFilter =
      filter === "All"
        ? true
        : filter === "On boarding"
          ? t.category === "On boarding"
          : filter === "Due Today"
            ? t.dueIso === todayIsoLocal() && t.status !== "Completed"
            : true;
    return matchSearch && matchFilter;
  });

  async function setTaskCompleted(task: Task, completed: boolean) {
    if (busy || task.kind === "ticket") return;
    setBusy(true);
    const today = todayIsoLocal();
    setTasks((list) =>
      list.map((x) =>
        x.id === task.id
          ? {
              ...x,
              status: completed ? "Completed" : x.dueIso < today ? "Over Due" : "Pending",
            }
          : x,
      ),
    );
    try {
      const res = await fetch(`/api/employee-tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed }),
      });
      if (!res.ok) {
        await refreshTasks();
        setLoadError("Could not update task.");
        return;
      }
      setLoadError(null);
      await refreshTasks();
    } catch {
      await refreshTasks();
      setLoadError("Could not update task.");
    } finally {
      setBusy(false);
    }
  }

  const completableFiltered = useMemo(
    () => filtered.filter((t) => t.kind !== "ticket"),
    [filtered],
  );

  const allFilteredDone =
    completableFiltered.length > 0 &&
    completableFiltered.every((t) => t.status === "Completed");

  async function toggleAllCompletion() {
    if (busy || completableFiltered.length === 0) return;
    const incomplete = completableFiltered.filter((t) => t.status !== "Completed");
    if (incomplete.length > 0) {
      for (const t of incomplete) {
        await setTaskCompleted(t, true);
      }
    } else {
      for (const t of completableFiltered) {
        await setTaskCompleted(t, false);
      }
    }
  }

  function toggleOne(task: Task) {
    if (busy || task.kind === "ticket") return;
    const done = task.status === "Completed";
    void setTaskCompleted(task, !done);
  }

  const overview = [
    { label: "Total Tasks", icon: "file", tone: "", count: stats.total },
    { label: "Due Today", icon: "clock", tone: "ic-amber", count: stats.dueToday },
    { label: "Overdue", icon: "alert", tone: "ic-red", count: stats.overdue },
    { label: "Completed", icon: "check", tone: "ic-green", count: stats.completed },
  ];

  return (
    <div className="hv" data-page="self-service">
      <div className="ph">
        <div>
          <h1>My Tasks</h1>
          <p>HR assignments, training, and support tickets assigned to you</p>
        </div>
      </div>
      {loadError && <div role="alert" className="info red"><HvIcon name="alert" />{loadError}</div>}

      {/* Task Overview (was a narrow side column; now a full-width KPI strip). */}
      <p className="qa-h" style={{ marginBottom: -8 }}>Task Overview</p>
      <section className="kpis" aria-label="Task Overview">
        {overview.map((o) => (
          <div key={o.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${o.tone}`.trim()}><HvIcon name={o.icon} /></span>{o.label}</div>
            <div className="k-val">{o.count}</div>
          </div>
        ))}
      </section>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 260px" }}>
            <HvIcon name="search" />
            <input
              className="input"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search goals..."
              style={{ width: "100%" }}
            />
          </div>
          <HvTabs
            label="Filter tasks"
            items={(["All", "On boarding", "Due Today"] as Filter[]).map((f) => [f, f] as const)}
            value={filter}
            onChange={setFilter}
          />
        </div>

        <div className={`list ${styles.rows}`} style={{ padding: "0 14px 14px" }}>
          <div className="li">
            <Checkbox
              checked={allFilteredDone}
              disabled={!listReady || completableFiltered.length === 0 || busy}
              onChange={toggleAllCompletion}
            />
            <span className={styles.allRow}>Mark all visible done / reopen</span>
          </div>

          {!listReady ? (
            <div className="empty"><HvIcon name="clock" />Loading tasks…</div>
          ) : filtered.length === 0 ? (
            <div className="empty"><HvIcon name="inbox" />No tasks found.</div>
          ) : (
            filtered.map((task) => (
              <div key={task.id} className="li">
                <Checkbox
                  checked={task.status === "Completed"}
                  disabled={busy || task.kind === "ticket"}
                  onChange={() => toggleOne(task)}
                />
                <div className="t">
                  <b>{task.title}</b>
                  <div className={styles.meta}>
                    <span><HvIcon name="users" />{task.category}</span>
                    <span><HvIcon name="cal" />{task.date}</span>
                    {task.kind === "ticket" && (
                      <a href="/Employee/ask-me/tickets">Open in Ask Me</a>
                    )}
                  </div>
                </div>
                <span className={STATUS_CHIP[task.status]}>{task.status}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Checkbox({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
      className={styles.cb}
    >
      {checked && <HvIcon name="check" />}
    </button>
  );
}

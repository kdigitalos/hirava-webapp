import { HvIcon } from "@/features/hv/HvIcon";

import { Track } from "../../_components/hv-bits";
import { EmptyTile, Eyebrow, Meta } from "./cases-section";
import type { CandidateInProgress, TodaysTask } from "./dashboard-types";

function TaskStatusButtons({
  task,
  busy,
  onComplete,
}: {
  task: TodaysTask;
  busy: boolean;
  onComplete: (id: string) => void;
}) {
  if (task.status === "pending-grey-done") {
    return (
      <>
        <span className="chip grey">Pending</span>
        <span className="chip green">Complete</span>
      </>
    );
  }
  return (
    <>
      {task.status === "in-progress" ? <span className="chip blue">In Progress</span> : <span className="chip amber">Pending</span>}
      <button type="button" className="btn sm" disabled={busy} onClick={() => onComplete(task.id)}>
        Review
      </button>
    </>
  );
}

export function TasksCandidatesSection({
  tasks,
  candidates,
  actionBusyId,
  onCompleteTask,
}: {
  tasks: TodaysTask[];
  candidates: CandidateInProgress[];
  actionBusyId: string | null;
  onCompleteTask: (id: string) => void;
}) {
  return (
    <section className="card">
      <div className="ch">
        <h3>Today&apos;s Task &amp; Candidates</h3>
        <p>Your Primary Workspace For Daily Activities</p>
      </div>

      <div className="cases">
        {tasks.map((task) => (
          <article key={task.id} className="case">
            <Eyebrow>Today&apos;s task</Eyebrow>
            <b>{task.title}</b>
            <div className="m">{task.group}</div>
            <Meta person={task.assignee} date={task.date} />
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
              <TaskStatusButtons task={task} busy={actionBusyId === task.id} onComplete={onCompleteTask} />
            </div>
          </article>
        ))}
        {tasks.length === 0 ? (
          <EmptyTile eyebrow="Today's task" text="No tasks found for selected filters." />
        ) : null}

        {candidates.map((c) => (
          <article key={c.id} className="case">
            <Eyebrow>Candidate in progress</Eyebrow>
            <div className="h">
              <b>{c.name}</b>
              {c.atRisk ? <span className="chip red">At - risk</span> : null}
            </div>
            <div className="m">{c.role} · {c.stage}</div>
            <div className="pl"><span>Start {c.start}</span><span>{c.progress}%</span></div>
            <Track value={c.progress} />
            <div className="ft">
              <span>{c.location}</span>
              <span style={{ display: "inline-flex", gap: 10, color: "var(--purple)", fontWeight: 600 }}>
                <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><HvIcon name="mail" size={13} />Email</span>
                <span style={{ display: "inline-flex", gap: 4, alignItems: "center" }}><HvIcon name="file" size={13} />Docs</span>
              </span>
            </div>
          </article>
        ))}
        {candidates.length === 0 ? (
          <EmptyTile eyebrow="Candidates in progress" text="No candidates in progress." />
        ) : null}
      </div>
    </section>
  );
}

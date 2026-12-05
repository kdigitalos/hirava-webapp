import Link from "next/link";
import { notFound } from "next/navigation";

import { HvIcon } from "@/features/hv/HvIcon";
import { joinEssPath } from "@/lib/ess-base";
import { getEssBasePath } from "@/server/ess-base-path";

import { findMyTaskById } from "@/server/ess/my-tasks-data";

import { EmergencyContactFields } from "../_components/emergency-contact-fields";
import { TaskSourceIcon } from "../_components/task-source-icon";
import { taskStatusChip } from "../tasks-data";
import styles from "../my-tasks.module.css";

type PageProps = { params: Promise<{ taskId: string }> };

// Task detail (ESS). Also re-exported by /Employee/my-tasks/[taskId], whose layout is not `.hv`,
// so this page carries its own `.hv` root (nesting inside the admin ESS layout is harmless).
export default async function MyTaskDetailPage({ params }: PageProps) {
  const { taskId } = await params;
  const task = await findMyTaskById(taskId);
  if (!task) notFound();

  const base = await getEssBasePath();
  const MY_TASKS_HREF = joinEssPath(base, "my-tasks");
  const PROFILE_EDIT_HREF = joinEssPath(base, "my-profile/edit");

  const detail =
    task.detailKind === "emergency-contact"
      ? { kind: "emergency-contact" as const }
      : { kind: "generic" as const, nextSteps: task.nextSteps };

  return (
    <div className="hv" data-page="self-service">
      <nav aria-label="Breadcrumb" style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
        <Link href={MY_TASKS_HREF} className="back"><HvIcon name="chev" className={styles.flip} />My Tasks</Link>
        <span style={{ color: "#d0d5dd" }} aria-hidden>/</span>
        <b style={{ fontWeight: 600 }}>Task details</b>
      </nav>

      <div className="ph">
        <div><h1>{task.name}</h1><p>{task.description}</p></div>
        {detail.kind === "generic" ? (
          <div className="actions"><Link href={MY_TASKS_HREF} className="btn">Back to tasks</Link></div>
        ) : null}
      </div>

      <section className="card">
        <div className="kv2">
          <div><small>Source</small><div style={{ marginTop: 6 }}><TaskSourceIcon source={task.source} /></div></div>
          <div><small>Due date</small><b style={{ display: "block", marginTop: 6, fontVariantNumeric: "tabular-nums" }}>{task.dueDate}</b></div>
          <div><small>Status</small><div style={{ marginTop: 6 }}><span className={taskStatusChip[task.status]}>{task.status}</span></div></div>
        </div>
      </section>

      {detail.kind === "generic" && detail.nextSteps.length > 0 ? (
        <section className="card">
          <div className="ch"><h3>Next steps</h3></div>
          <ol className={styles.steps}>
            {detail.nextSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </section>
      ) : null}

      {detail.kind === "emergency-contact" ? (
        <section className="card">
          <div className="ch">
            <h3>Emergency contact on file</h3>
            <p>Confirm these details are correct. Use My profile to submit an update if anything has changed.</p>
          </div>
          <EmergencyContactFields />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
            <Link href={PROFILE_EDIT_HREF} className="btn primary">Update in My profile</Link>
            <Link href={MY_TASKS_HREF} className="btn">Back to tasks</Link>
          </div>
        </section>
      ) : null}
    </div>
  );
}

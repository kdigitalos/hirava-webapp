import Link from "next/link";

import { HvIcon } from "@/features/hv/HvIcon";
import { joinEssPath } from "@/lib/ess-base";
import { getEssBasePath } from "@/server/ess-base-path";
import { computeMyTaskStats, listMyTasks } from "@/server/ess/my-tasks-data";

import { taskStatusChip } from "./tasks-data";
import { TaskSourceIcon } from "./_components/task-source-icon";
import styles from "./my-tasks.module.css";

// My Tasks (ESS). Rendered inside the Employee Self Service layout's `.hv` scope
// (new screens/self-service.html language: ph, kpis, card flush + toolbar + tw table).
export default async function EmployeeSelfServiceMyTasksPage() {
  const base = await getEssBasePath();
  const tasks = await listMyTasks();
  const stats = computeMyTaskStats(tasks);

  const kpis = [
    { label: "Total Tasks", icon: "list", tone: "", value: stats.total },
    { label: "In Progress", icon: "clock", tone: "ic-amber", value: stats.inProgress },
    { label: "Overdue", icon: "alert", tone: "ic-red", value: stats.overdue },
    { label: "Completed", icon: "check", tone: "ic-green", value: stats.completed },
  ];

  return (
    <>
      <div className="ph">
        <div><h1>My Tasks</h1><p>Manage your assigned tasks and track progress</p></div>
      </div>

      <div className="kpis">
        {kpis.map((k) => (
          <div key={k.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${k.tone}`.trim()}><HvIcon name={k.icon} /></span>{k.label}</div>
            <div className="k-val">{k.value}</div>
          </div>
        ))}
      </div>

      <section className="card flush">
        <div className="toolbar">
          <label>
            <span className="sr-only">All Types</span>
            <select className="input" defaultValue="all" aria-label="Filter by type">
              <option value="all">All Types</option>
              <option value="leave">Leave</option>
              <option value="learning">Learning</option>
              <option value="onboarding">Onboarding</option>
            </select>
          </label>
          <label>
            <span className="sr-only">All Status</span>
            <select className="input" defaultValue="all" aria-label="Filter by status">
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="in_progress">In Progress</option>
              <option value="overdue">Overdue</option>
            </select>
          </label>
          <label className={styles.tl}>
            From Date
            <input type="date" className="input" aria-label="From date" />
          </label>
          <label className={styles.tl}>
            To Date
            <input type="date" className="input" aria-label="To date" />
          </label>
        </div>
        <div className="tw">
          <table>
            <thead>
              <tr>
                <th scope="col" style={{ width: 44 }}><span className="sr-only">Select</span></th>
                <th scope="col">Task Name</th>
                <th scope="col">Source</th>
                <th scope="col">Due Date</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {tasks.length === 0 ? (
                <tr>
                  <td colSpan={6}><div className="empty"><HvIcon name="inbox" />You don&apos;t have any tasks yet.</div></td>
                </tr>
              ) : (
                tasks.map((task) => (
                  <tr key={task.id}>
                    <td><input type="checkbox" className="chk" aria-label={`Select ${task.name}`} /></td>
                    <td className={styles.task}><b>{task.name}</b><small>{task.description}</small></td>
                    <td><TaskSourceIcon source={task.source} /></td>
                    <td style={{ fontVariantNumeric: "tabular-nums" }}>{task.dueDate}</td>
                    <td><span className={taskStatusChip[task.status]}>{task.status}</span></td>
                    <td>
                      <Link href={joinEssPath(base, `my-tasks/${task.id}`)} className="more">
                        View Details <HvIcon name="chev" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

import { viewData } from "@/lib/backend";
export type MyTaskStatus = "Completed" | "In Progress" | "Overdue";
export type MyTaskSource = "Leave" | "Learning" | "Onboarding";

export type MyTaskRow = {
  id: string;
  name: string;
  description: string;
  source: MyTaskSource;
  /** Display as DD-MM-YYYY */
  dueDate: string;
  /** Raw ISO date (YYYY-MM-DD) used for filtering / detail pages. */
  dueIso: string;
  status: MyTaskStatus;
  detailKind: "generic" | "emergency-contact";
  nextSteps: string[];
};

export type MyTaskStats = {
  total: number;
  inProgress: number;
  overdue: number;
  completed: number;
};

export function computeMyTaskStats(rows: MyTaskRow[]): MyTaskStats {
  let inProgress = 0;
  let overdue = 0;
  let completed = 0;
  for (const r of rows) {
    if (r.status === "In Progress") inProgress += 1;
    else if (r.status === "Overdue") overdue += 1;
    else if (r.status === "Completed") completed += 1;
  }
  return { total: rows.length, inProgress, overdue, completed };
}

export async function listMyTasks(): Promise<MyTaskRow[]> { return viewData<MyTaskRow[]>("my-tasks"); }
export async function findMyTaskById(id: string): Promise<MyTaskRow | null> { return viewData<MyTaskRow | null>("my-task", { id }); }

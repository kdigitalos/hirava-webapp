export type TaskStatus = "Completed" | "In Progress" | "Overdue";

export type TaskSource = "Leave" | "Learning" | "Onboarding";

export type TaskRow = {
  id: string;
  name: string;
  description: string;
  source: TaskSource;
  /** Display as DD-MM-YYYY */
  dueDate: string;
  status: TaskStatus;
};

export const tasksSample: TaskRow[] = [
  {
    id: "1",
    name: "Annual Leave Request Approval",
    description:
      "Review and approve pending annual leave request for team member.",
    source: "Leave",
    dueDate: "18-01-2024",
    status: "Completed",
  },
  {
    id: "2",
    name: "Diversity & Inclusion Workshop",
    description: "Attend the mandatory diversity and inclusion workshop.",
    source: "Learning",
    dueDate: "15-01-2024",
    status: "In Progress",
  },
  {
    id: "3",
    name: "Update Emergency Contact Information",
    description: "Verify and update emergency contact information.",
    source: "Onboarding",
    dueDate: "18-01-2024",
    status: "Overdue",
  },
];

export type TaskDetailKind = "generic" | "emergency-contact";

export type TaskDetailConfig =
  | { kind: "generic"; nextSteps: string[] }
  | { kind: "emergency-contact" };

/** Extra UI for the task detail route — keyed by task id. */
export const taskDetailById: Record<string, TaskDetailConfig> = {
  "1": {
    kind: "generic",
    nextSteps: [
      "Open the linked leave request and confirm dates with the employee’s manager.",
      "Approve or reject the request; the employee is notified automatically.",
    ],
  },
  "2": {
    kind: "generic",
    nextSteps: [
      "Register for the session through the learning portal before the due date.",
      "Attend the full session and complete the post-workshop acknowledgement.",
    ],
  },
  "3": { kind: "emergency-contact" },
};

export function getTaskById(id: string): TaskRow | undefined {
  return tasksSample.find((t) => t.id === id);
}

/** Shared status pill styles (list + detail). */
export const taskStatusBadgeClass: Record<TaskStatus, string> = {
  Completed: "bg-emerald-100 text-emerald-800 ring-emerald-600/15",
  "In Progress": "bg-blue-100 text-blue-800 ring-blue-600/15",
  Overdue: "bg-red-100 text-red-800 ring-red-600/15",
};

export function taskStats(tasks: TaskRow[]) {
  const total = tasks.length;
  let inProgress = 0;
  let overdue = 0;
  let completed = 0;
  for (const t of tasks) {
    if (t.status === "In Progress") inProgress += 1;
    else if (t.status === "Overdue") overdue += 1;
    else if (t.status === "Completed") completed += 1;
  }
  return { total, inProgress, overdue, completed };
}

/** Prototype chip classes for task status (list + detail). */
export const taskStatusChip: Record<TaskStatus, string> = {
  Completed: "chip green dot",
  "In Progress": "chip blue dot",
  Overdue: "chip red dot",
};

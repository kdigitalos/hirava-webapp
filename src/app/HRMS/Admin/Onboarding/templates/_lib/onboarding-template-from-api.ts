import type { Complexity, TemplateItem } from "../_components/onboarding-template-card";

/** Persisted inside `OnboardingTemplate.stagesJson` for admin-created templates. */
export type StoredOnboardingTemplateV1 = {
  v: 1;
  description: string;
  role: string;
  department: string;
  location: string;
  complexity: Complexity;
  stages: {
    id: string;
    title: string;
    days: number;
    stageDescription: string;
    isDefault?: boolean;
    taskItems: {
      id: string;
      title: string;
      owner: string;
      dueLabel: string;
    }[];
  }[];
};

function isComplexity(v: string): v is Complexity {
  return v === "beginner" || v === "intermediate" || v === "advanced";
}

export function parseStoredTemplate(
  stagesJson: unknown,
): StoredOnboardingTemplateV1 | null {
  if (!stagesJson || typeof stagesJson !== "object") return null;
  const o = stagesJson as Record<string, unknown>;
  if (o.v !== 1 || !Array.isArray(o.stages)) return null;
  const cx = typeof o.complexity === "string" && isComplexity(o.complexity)
    ? o.complexity
    : "beginner";
  return {
    v: 1,
    description: typeof o.description === "string" ? o.description : "",
    role: typeof o.role === "string" ? o.role : "",
    department: typeof o.department === "string" ? o.department : "",
    location: typeof o.location === "string" ? o.location : "",
    complexity: cx,
    stages: o.stages as StoredOnboardingTemplateV1["stages"],
  };
}

export function apiRowToTemplateItem(row: {
  id: string;
  name: string;
  stagesJson: unknown;
}): TemplateItem {
  const stored = parseStoredTemplate(row.stagesJson);
  if (!stored) {
    return {
      id: row.id,
      category: "General",
      title: row.name,
      description: "No description yet.",
      duration: "0 days",
      complexity: "beginner",
      structure: "0 stages, 0 tasks",
      creator: "You",
      creatorDept: "—",
      tags: ["Custom"],
      stagesPreview: [],
    };
  }

  const totalTasks = stored.stages.reduce(
    (n, s) => n + s.taskItems.length,
    0,
  );
  const totalDays = stored.stages.reduce((n, s) => n + s.days, 0);
  const tagParts = [
    stored.role,
    stored.department,
    stored.location,
  ].filter(Boolean);
  const tags = tagParts.length > 0 ? tagParts : (["Custom"] as const);

  return {
    id: row.id,
    category: stored.department || "General",
    title: row.name,
    description: stored.description.trim() || "No description yet.",
    duration: `${totalDays} days`,
    complexity: stored.complexity,
    structure: `${stored.stages.length} stages, ${totalTasks} tasks`,
    creator: "You",
    creatorDept: stored.department || "—",
    tags,
    stagesPreview: stored.stages.map((s, i) => ({
      title: `${i + 1} ${s.title}`,
      tasks: s.taskItems.map((t) => t.title),
    })),
  };
}

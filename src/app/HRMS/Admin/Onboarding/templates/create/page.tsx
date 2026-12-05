"use client";

import Link from "next/link";
import { useBranchNames, useDepartmentNames, useJobTitleNames } from "@/features/org/useDepartmentNames";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import { toast } from "@/lib/toast";

import { inputClass, selectClass } from "@/app/Admin/Onboarding/_components/fields";
import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";

import type { Complexity } from "../_components/onboarding-template-card";
import type { StoredOnboardingTemplateV1 } from "../_lib/onboarding-template-from-api";

const dosItems = [
  "Tailor each template to the specific role and department by including only the relevant tasks and assigning the correct owners.",
  "Use relative due offsets (e.g., “2 days after start”) so each task’s timing automatically adapts to the employee’s actual start date.",
  "Group tasks into clear phases (Pre-Start, Day 1, Week 1, Month 1) and add brief descriptions or documentation links for any complex step.",
  "Maintain version control—increment the template version every time you update it so changes are tracked.",
] as const;

const dontsItems = [
  "Don’t overload templates with every possible task, as that overwhelms new hires and dilutes focus.",
  "Don’t use vague task names like “Miscellaneous,” which leave too much room for interpretation.",
  "Don’t hard-code fixed dates (e.g., “July 1st”); always calculate due dates relative to the start or exit date.",
] as const;

type TaskOwner = "HR" | "IT" | "Manager";

type StageTask = {
  id: string;
  title: string;
  owner: TaskOwner;
  dueLabel: string;
};

type Stage = {
  id: string;
  title: string;
  days: number;
  stageDescription: string;
  taskItems: StageTask[];
  isDefault?: boolean;
};

function ownerBadgeClass(owner: TaskOwner) {
  if (owner === "HR") return "chip blue";
  if (owner === "IT") return "chip green";
  return "chip";
}

export default function CreateOnboardingTemplatePage() {
  const router = useRouter();
  const [templateName, setTemplateName] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const departmentNames = useDepartmentNames();
  const jobTitleNames = useJobTitleNames();
  const branchNames = useBranchNames();
  const [location, setLocation] = useState("");
  const [complexity, setComplexity] = useState("");
  const [description, setDescription] = useState("");

  const [stages, setStages] = useState<Stage[]>([
    {
      id: "s1",
      title: "Pre-boarding",
      days: 3,
      stageDescription: "Activities before the first day",
      isDefault: true,
      taskItems: [
        {
          id: "t1",
          title: "Send Welcome Email",
          owner: "HR",
          dueLabel: "Day - 3",
        },
        {
          id: "t2",
          title: "Prepare Workspace",
          owner: "IT",
          dueLabel: "Day - 1",
        },
      ],
    },
    {
      id: "s2",
      title: "Day 1 Orientation",
      days: 1,
      stageDescription: "",
      taskItems: [
        {
          id: "t3",
          title: "Welcome presentation",
          owner: "HR",
          dueLabel: "Day 0",
        },
        {
          id: "t4",
          title: "Badge & laptop setup",
          owner: "IT",
          dueLabel: "Day 0",
        },
      ],
    },
  ]);
  const [selectedStageId, setSelectedStageId] = useState("s1");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedStage = useMemo(
    () => stages.find((s) => s.id === selectedStageId) ?? stages[0],
    [stages, selectedStageId],
  );

  function updateSelectedStage(
    patch: Partial<Pick<Stage, "title" | "days" | "stageDescription">>,
  ) {
    setStages((prev) =>
      prev.map((s) =>
        s.id === selectedStageId ? { ...s, ...patch } : s,
      ),
    );
  }

  function addStage() {
    const id = `s-${Date.now()}`;
    setStages((prev) => [
      ...prev,
      {
        id,
        title: "New stage",
        days: 1,
        stageDescription: "",
        taskItems: [],
      },
    ]);
    setSelectedStageId(id);
  }

  function addTask() {
    setStages((prev) =>
      prev.map((s) =>
        s.id === selectedStageId
          ? {
              ...s,
              taskItems: [
                ...s.taskItems,
                {
                  id: `t-${Date.now()}`,
                  title: "New task",
                  owner: "HR",
                  dueLabel: "Day 0",
                },
              ],
            }
          : s,
      ),
    );
  }

  function buildStagesJsonPayload(): StoredOnboardingTemplateV1 {
    const cx = (complexity || "beginner") as Complexity;
    return {
      v: 1,
      description: description.trim(),
      role,
      department,
      location,
      complexity: cx,
      stages: stages.map((s) => ({
        id: s.id,
        title: s.title,
        days: s.days,
        stageDescription: s.stageDescription,
        isDefault: s.isDefault,
        taskItems: s.taskItems.map((t) => ({
          id: t.id,
          title: t.title,
          owner: t.owner,
          dueLabel: t.dueLabel,
        })),
      })),
    };
  }

  async function handleCreateTemplate() {
    setCreateError(null);
    if (!templateName.trim()) {
      setCreateError("Please enter a template name.");
      return;
    }
    setIsSaving(true);
    try {
      const res = await fetch("/api/onboarding-templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: templateName.trim(),
          department: department || null,
          category: department || null,
          complexity: complexity || null,
          stagesJson: buildStagesJsonPayload(),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          error?: string;
        } | null;
        setCreateError(
          body?.error?.trim() || "Could not save template. Try again.",
        );
        return;
      }
      toast.success("Template created successfully");
      router.push("/HRMS/Admin/Onboarding/templates?created=1");
    } catch {
      setCreateError("Could not save template. Check your connection.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="hv" data-page="onboarding">
      <div className="ph">
        <div>
          <h1>Create Template</h1>
          <p style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <Link href="/Admin/Onboarding/templates" className="more">
              Templates
            </Link>
            <span aria-hidden>/</span>
            <span>New Template</span>
          </p>
        </div>
        <div className="actions">
          <Link href="/Admin/Onboarding/templates" className="btn">
            <HvIcon name="chev" className={css.flip} />
            Back
          </Link>
        </div>
      </div>

      <section className="card flush">
        <div style={{ padding: 20 }}>
          <div className="form three">
            <label className={`f ${css.span2}`}>
              <span className={css.fl}>Template Name</span>
              <input
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Enter template Name"
                className={inputClass}
                autoComplete="off"
              />
            </label>

            <label className="f">
              <span className={css.fl}>Role</span>
              <select value={role} onChange={(e) => setRole(e.target.value)} className={selectClass}>
                <option value="">Select role</option>
                {jobTitleNames.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="f">
              <span className={css.fl}>Department</span>
              <select value={department} onChange={(e) => setDepartment(e.target.value)} className={selectClass}>
                <option value="">Select Department</option>
                {departmentNames.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="f">
              <span className={css.fl}>Location</span>
              <select value={location} onChange={(e) => setLocation(e.target.value)} className={selectClass}>
                <option value="">Select Location</option>
                {branchNames.map(name => <option key={name} value={name}>{name}</option>)}
                {!branchNames.includes("Remote") && <option value="Remote">Remote</option>}
              </select>
            </label>
            <label className="f">
              <span className={css.fl}>Complexity</span>
              <select value={complexity} onChange={(e) => setComplexity(e.target.value)} className={selectClass}>
                <option value="">Select Complexity</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </label>

            <label className="f full">
              <span className={css.fl}>Description</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter template description"
                rows={3}
              />
            </label>
          </div>
        </div>

        <aside className={css.guide}>
          <section>
            <h2 className="eyebrow" style={{ color: "var(--green)" }}>
              <span className={css.dotMark} aria-hidden />
              DO&apos;S:-
            </h2>
            <ol>
              {dosItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
          <section>
            <h2 className="eyebrow" style={{ color: "var(--red)" }}>
              <span className={css.dotMark} aria-hidden />
              Don&apos;ts
            </h2>
            <ol>
              {dontsItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
        </aside>
      </section>

      <section className="card">
        <div className="ch"><h3>Process Timeline</h3></div>

        <div className={css.tline} role="tablist" aria-label="Stage timeline">
          {stages.map((stage, index) => (
            <Fragment key={stage.id}>
              <button
                type="button"
                role="tab"
                aria-selected={selectedStageId === stage.id}
                onClick={() => setSelectedStageId(stage.id)}
                className={selectedStageId === stage.id ? css.tOn : undefined}
              >
                <span className={css.tDot}>{index + 1}</span>
                <b>{stage.title}</b>
                <small>
                  <i aria-hidden />
                  {stage.taskItems.length} tasks {stage.days}{" "}
                  {stage.days === 1 ? "Day" : "days"}
                </small>
              </button>
              {index < stages.length - 1 ? <span className={css.tBar} aria-hidden /> : null}
            </Fragment>
          ))}
        </div>
      </section>

      {/* Stage list as full-width tiles (was a narrow side column) */}
      <section className="card">
        <div className="ch">
          <h3>Stages</h3>
          <div className="r">
            <button type="button" onClick={addStage} className="btn sm primary">
              + Add Stage
            </button>
          </div>
        </div>
        <ul className={css.stageTiles}>
          {stages.map((stage) => (
            <li key={stage.id}>
              <button
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={selectedStageId === stage.id ? css.tileOn : undefined}
              >
                <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "flex-start" }}>
                  <b>{stage.title}</b>
                  {stage.isDefault ? <span className="chip grey">Default</span> : null}
                </span>
                <small>
                  <i aria-hidden />
                  {stage.taskItems.length} tasks {stage.days}{" "}
                  {stage.days === 1 ? "Day" : "days"}
                </small>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <div className="ch"><h3>Stage Details</h3></div>
        <div className="form three">
          <label className="f">
            <span className={css.fl}>Stage Title</span>
            <input
              type="text"
              value={selectedStage.title}
              onChange={(e) =>
                updateSelectedStage({ title: e.target.value })
              }
              className={inputClass}
            />
          </label>
          <label className="f">
            <span className={css.fl}>Estimated Days</span>
            <input
              type="number"
              min={1}
              value={selectedStage.days}
              onChange={(e) =>
                updateSelectedStage({
                  days: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className={inputClass}
            />
          </label>
          <label className="f">
            <span className={css.fl}>Description</span>
            <textarea
              value={selectedStage.stageDescription}
              onChange={(e) =>
                updateSelectedStage({ stageDescription: e.target.value })
              }
              placeholder="Activities before the first day"
              rows={1}
              style={{ minHeight: 40 }}
            />
          </label>
        </div>

        <div className="ch" style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #f0edf7" }}>
          <h3>Tasks ({selectedStage.taskItems.length})</h3>
          <div className="r">
            <button type="button" onClick={addTask} className="btn sm primary">
              + Add Task
            </button>
          </div>
        </div>
        {selectedStage.taskItems.length === 0 ? (
          <div className="empty"><HvIcon name="list" />No tasks yet. Use &ldquo;+ Add Task&rdquo; to add one.</div>
        ) : (
          <ul className={css.taskTiles}>
            {selectedStage.taskItems.map((task) => (
              <li key={task.id}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b>{task.title}</b>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 8 }}>
                    <span className={ownerBadgeClass(task.owner)}>{task.owner}</span>
                    <small style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                      <HvIcon name="clock" size={13} />
                      {task.dueLabel}
                    </small>
                  </div>
                </div>
                <button type="button" className="ibtn" aria-label={`More actions for ${task.title}`}>
                  <HvIcon name="more" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <div className="ch" style={{ marginBottom: 0 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3>Save this onboarding template</h3>
            <p style={{ marginTop: 4 }}>
              Saves the template and sends you to the Templates list, where it
              appears with your other templates. Add a template name before
              saving.
            </p>
            {createError ? (
              <div className="info red" role="alert" style={{ marginTop: 10 }}><HvIcon name="alert" />{createError}</div>
            ) : null}
          </div>
          <div className="r">
            <button
              type="button"
              onClick={() => void handleCreateTemplate()}
              disabled={isSaving}
              className="btn primary"
            >
              <HvIcon name="check" />
              {isSaving ? "Saving…" : "Create template"}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

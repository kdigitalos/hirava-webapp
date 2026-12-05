"use client";

import Link from "next/link";
import { useDepartmentNames } from "@/features/org/useDepartmentNames";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import { toast } from "sonner";

import { HvIcon } from "@/features/hv/HvIcon";

import x from "../../_components/exit.module.css";

const dosItems = [
  "Standardize the exit process with clear checklists for IT, HR, Finance, and Managers so no step is missed.",
  "Collect feedback through an exit interview or survey to identify improvement areas in culture and processes.",
  "Ensure knowledge transfer — have employees document handovers and assign transition owners.",
  "Secure assets & access — revoke system access, retrieve company devices, and close payroll/benefits on time.",
] as const;

const dontsItems = [
  "Don't delay final settlement (F&F) — ensure dues, reimbursements, and relieving letters are processed promptly.",
  "Don't ignore data security — make sure sensitive files, accounts, and credentials are secured before exit.",
  "Don't forget to update organizational records (org chart, project assignments, distribution lists).",
] as const;

type TaskOwner = "HR" | "IT" | "Manager" | "Finance";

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
  if (owner === "Finance") return "chip amber";
  return "chip";
}

export default function CreateExitTemplatePage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [templateName, setTemplateName] = useState("");
  const [role, setRole] = useState("");
  const [department, setDepartment] = useState("");
  const departmentNames = useDepartmentNames();
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");

  const [stages, setStages] = useState<Stage[]>([
    {
      id: "s1",
      title: "Resignation Accepted",
      days: 2,
      stageDescription: "Initial steps after resignation acceptance",
      isDefault: true,
      taskItems: [
        { id: "t1", title: "Acknowledge resignation letter", owner: "HR", dueLabel: "Day 0" },
        { id: "t2", title: "Notify reporting manager", owner: "Manager", dueLabel: "Day 0" },
      ],
    },
    {
      id: "s2",
      title: "Knowledge Transfer",
      days: 14,
      stageDescription: "Handover of responsibilities and documentation",
      taskItems: [
        { id: "t3", title: "Prepare handover document", owner: "Manager", dueLabel: "Day 3" },
        { id: "t4", title: "Schedule transition meetings", owner: "HR", dueLabel: "Day 5" },
      ],
    },
    {
      id: "s3",
      title: "IT & Access Clearance",
      days: 3,
      stageDescription: "Revoke system access and retrieve assets",
      taskItems: [
        { id: "t5", title: "Revoke system access", owner: "IT", dueLabel: "Last Day" },
        { id: "t6", title: "Retrieve company devices", owner: "IT", dueLabel: "Last Day" },
      ],
    },
    {
      id: "s4",
      title: "Full & Final Settlement",
      days: 7,
      stageDescription: "Process final dues and issue documents",
      taskItems: [
        { id: "t7", title: "Calculate F&F dues", owner: "Finance", dueLabel: "Day +3" },
        { id: "t8", title: "Issue relieving letter", owner: "HR", dueLabel: "Day +5" },
      ],
    },
  ]);

  const [selectedStageId, setSelectedStageId] = useState("s1");

  const selectedStage = useMemo(
    () => stages.find((s) => s.id === selectedStageId) ?? stages[0],
    [stages, selectedStageId],
  );

  function updateSelectedStage(
    patch: Partial<Pick<Stage, "title" | "days" | "stageDescription">>,
  ) {
    setStages((prev) =>
      prev.map((s) => (s.id === selectedStageId ? { ...s, ...patch } : s)),
    );
  }

  function addStage() {
    const id = `s-${Date.now()}`;
    setStages((prev) => [
      ...prev,
      { id, title: "New Stage", days: 1, stageDescription: "", taskItems: [] },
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
                { id: `t-${Date.now()}`, title: "New task", owner: "HR", dueLabel: "Day 0" },
              ],
            }
          : s,
      ),
    );
  }

  function removeTask(taskId: string) {
    setStages((prev) =>
      prev.map((s) =>
        s.id === selectedStageId
          ? { ...s, taskItems: s.taskItems.filter((t) => t.id !== taskId) }
          : s,
      ),
    );
  }

  function removeStage(stageId: string) {
    if (stages.length === 1) return;
    const remaining = stages.filter((s) => s.id !== stageId);
    setStages(remaining);
    if (selectedStageId === stageId) setSelectedStageId(remaining[0].id);
  }

  const totalTasks = stages.reduce((acc, s) => acc + s.taskItems.length, 0);
  const totalDays = stages.reduce((acc, s) => acc + s.days, 0);

  async function handleSaveTemplate() {
    const name = templateName.trim();
    if (!name) {
      toast.error("Please enter a template name.");
      return;
    }
    if (stages.length === 0) {
      toast.error("Add at least one stage before saving.");
      return;
    }

    const stagesPayload = stages.map((s) => ({
      id: s.id,
      title: s.title.trim() || "Untitled stage",
      days: Math.max(1, s.days),
      stageDescription: s.stageDescription.trim(),
      ...(s.isDefault ? { isDefault: true } : {}),
      taskItems: s.taskItems.map((t) => ({
        id: t.id,
        title: t.title.trim() || "Untitled task",
        owner: t.owner,
        dueLabel: t.dueLabel.trim() || "Day 0",
      })),
    }));

    setSaving(true);
    try {
      const res = await fetch("/api/exit-offboarding-templates", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          roleLabel: role.trim() || null,
          departmentLabel: department.trim() || null,
          locationLabel: location.trim() || null,
          description: description.trim() || null,
          stages: stagesPayload,
        }),
      });
      let msg = `Save failed (${res.status})`;
      if (!res.ok) {
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success("Template saved");
      router.push("/Admin/ExitManagement/templates");
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save template");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="hv" data-page="exit">
      <div className="ph">
        <div>
          <h1>Create Template</h1>
          <p>
            <Link href="/Admin/ExitManagement/templates" className="more">Template</Link>
            <span aria-hidden style={{ margin: "0 8px", color: "var(--muted-2)" }}>/</span>
            <span style={{ color: "var(--ink)", fontWeight: 600 }}>New Template</span>
          </p>
        </div>
        <div className="actions">
          <Link href="/Admin/ExitManagement/templates" className="btn">
            <HvIcon name="chev" className={x.flip} />
            Back
          </Link>
        </div>
      </div>

      {/* Basic info + description, then a single DO's / Don'ts strip (tips appear once) */}
      <section className="card flush">
        <div style={{ padding: 20 }}>
          <div className="form" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
            <div className="f">
              <label>Template Name</label>
              <input
                className="input"
                type="text"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                placeholder="Enter template Name"
                autoComplete="off"
              />
            </div>
            <div className="f">
              <label>Role</label>
              <select className="input" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="">Select role</option>
                <option value="Software Engineer">Software Engineer</option>
                <option value="Product Designer">Product Designer</option>
                <option value="HR Executive">HR Executive</option>
                <option value="Sales Representative">Sales Representative</option>
                <option value="Manager">Manager</option>
                <option value="Director">Director</option>
              </select>
            </div>
            <div className="f">
              <label>Department</label>
              <select className="input" value={department} onChange={(e) => setDepartment(e.target.value)}>
                <option value="">Select Department</option>
                {departmentNames.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </div>
            <div className="f">
              <label>Location</label>
              <select className="input" value={location} onChange={(e) => setLocation(e.target.value)}>
                <option value="">Select Location</option>
                <option value="Bangalore HQ">Bangalore HQ</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Remote">Remote</option>
                <option value="Mumbai">Mumbai</option>
              </select>
            </div>
            <div className="f full">
              <label>Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter template description"
                rows={3}
              />
            </div>
          </div>
        </div>

        <div className={x.tips}>
          <section className="info green" style={{ display: "block" }}>
            <b className={x.tipHead}>DO&apos;S:-</b>
            <ol>
              {dosItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
          <section className="info red" style={{ display: "block" }}>
            <b className={x.tipHead}>Don&apos;ts</b>
            <ol>
              {dontsItems.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </section>
        </div>
      </section>

      {/* Stages timeline + stage list (one card, full width) */}
      <section className="card">
        <div className="ch">
          <h3>Add Stages &amp; Tasks</h3>
          <p>Define the exit process with stages and tasks</p>
          <div className="r">
            <span className="chip">{stages.length} stages</span>
            <span className="chip blue">{totalTasks} tasks</span>
            <span className="chip green">{totalDays} days</span>
          </div>
        </div>

        <div className={x.timeline} role="tablist" aria-label="Stage timeline">
          {stages.map((stage, index) => (
            <Fragment key={stage.id}>
              <button
                type="button"
                role="tab"
                aria-selected={selectedStageId === stage.id}
                onClick={() => setSelectedStageId(stage.id)}
                className={selectedStageId === stage.id ? x.stepOn : x.step}
              >
                <span className={x.stepDot}>{index + 1}</span>
                <b>{stage.title}</b>
                <small>
                  {stage.taskItems.length} tasks · {stage.days}{" "}
                  {stage.days === 1 ? "day" : "days"}
                </small>
              </button>
              {index < stages.length - 1 && <div className={x.stepLine} aria-hidden />}
            </Fragment>
          ))}
        </div>
      </section>

      {/* Stages list strip, then Stage details + tasks (full width, no short side column) */}
      <section className="card">
        <div className="ch">
          <h3>Stages</h3>
          <div className="r">
            <button type="button" onClick={addStage} className="btn sm primary">
              <HvIcon name="plus" />
              Add Stage
            </button>
          </div>
        </div>
        <ul className={x.stageGrid}>
          {stages.map((stage) => (
            <li key={stage.id} className={selectedStageId === stage.id ? x.stageOn : x.stage}>
              <button type="button" onClick={() => setSelectedStageId(stage.id)} className={x.stageBtn}>
                <span style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                  <b>{stage.title}</b>
                  {stage.isDefault && <span className="chip grey">Default</span>}
                </span>
                <small>
                  {stage.taskItems.length} tasks · {stage.days}{" "}
                  {stage.days === 1 ? "day" : "days"}
                </small>
              </button>
              {!stage.isDefault && (
                <button type="button" className="ibtn" onClick={() => removeStage(stage.id)} aria-label={`Remove ${stage.title}`}>
                  <HvIcon name="x" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <div className="ch"><h3>Stage Details</h3></div>
        <div className="form three">
          <div className="f">
            <label>Stage Title</label>
            <input
              className="input"
              type="text"
              value={selectedStage.title}
              onChange={(e) => updateSelectedStage({ title: e.target.value })}
            />
          </div>
          <div className="f">
            <label>Estimated Days</label>
            <input
              className="input"
              type="number"
              min={1}
              value={selectedStage.days}
              onChange={(e) =>
                updateSelectedStage({ days: Math.max(1, Number(e.target.value) || 1) })
              }
            />
          </div>
          <div className="f">
            <label>Description</label>
            <textarea
              value={selectedStage.stageDescription}
              onChange={(e) => updateSelectedStage({ stageDescription: e.target.value })}
              placeholder="Describe this stage's activities"
              rows={2}
              style={{ minHeight: 40 }}
            />
          </div>
        </div>

        <div className="ch" style={{ marginTop: 18, paddingTop: 16, borderTop: "1px solid #f0edf7" }}>
          <h3>Tasks ({selectedStage.taskItems.length})</h3>
          <div className="r">
            <button type="button" onClick={addTask} className="btn sm primary">
              <HvIcon name="plus" />
              Add Task
            </button>
          </div>
        </div>
        {selectedStage.taskItems.length === 0 ? (
          <div className="empty"><HvIcon name="list" />No tasks yet. Use &ldquo;+ Add Task&rdquo; to add one.</div>
        ) : (
          <ul className={x.pairGrid} style={{ listStyle: "none" }}>
            {selectedStage.taskItems.map((task) => (
              <li key={task.id} className="clr" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, marginTop: 0, padding: "10px 14px" }}>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <b style={{ display: "block" }}>{task.title}</b>
                  <div style={{ marginTop: 8, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                    <span className={ownerBadgeClass(task.owner)}>{task.owner}</span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 12, color: "var(--muted)" }}>
                      <HvIcon name="clock" size={13} />
                      {task.dueLabel}
                    </span>
                  </div>
                </div>
                <button type="button" className="ibtn" onClick={() => removeTask(task.id)} aria-label={`Remove ${task.title}`}>
                  <HvIcon name="trash" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Footer actions */}
      <section className="card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 10, padding: "14px 20px" }}>
        <p style={{ marginRight: "auto", fontSize: 12, color: "var(--muted)" }}>
          {stages.length} stages · {totalTasks} tasks · {totalDays} days
        </p>
        <Link href="/Admin/ExitManagement/templates" className="btn">
          Cancel
        </Link>
        <button type="button" className="btn primary" disabled={saving} onClick={() => void handleSaveTemplate()}>
          {saving ? "Saving…" : "Save Template"}
        </button>
      </section>
    </div>
  );
}
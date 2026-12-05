"use client";

import { useEffect, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { toast } from "@/lib/toast";

import css from "./performance.module.css";

export type GoalFormInitial = {
  id: string;
  title: string;
  description: string;
  progress: number;
  weight: number;
  target: string;
  dueDateISO: string; // yyyy-mm-dd or ""
  tags: string[];
};

type Props = {
  open: boolean;
  mode: "create" | "edit";
  initial?: GoalFormInitial | null;
  onClose: () => void;
  onSaved: () => void;
};

type FormState = {
  title: string;
  description: string;
  progress: number;
  weight: number;
  target: string;
  dueDate: string;
  tags: string;
};

const EMPTY: FormState = { title: "", description: "", progress: 0, weight: 0, target: "", dueDate: "", tags: "" };

export function GoalModal({ open, mode, initial, onClose, onSaved }: Props) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (mode === "edit" && initial) {
      setForm({
        title: initial.title,
        description: initial.description,
        progress: initial.progress,
        weight: initial.weight,
        target: initial.target,
        dueDate: initial.dueDateISO,
        tags: initial.tags.join(", "),
      });
    } else {
      setForm(EMPTY);
    }
  }, [open, mode, initial]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const title = form.title.trim();
    if (!title) {
      toast.error("Goal title is required");
      return;
    }
    const tags = form.tags.split(",").map((t) => t.trim()).filter(Boolean);
    const payload = {
      title,
      description: form.description.trim(),
      progress: form.progress,
      weight: form.weight,
      target: form.target.trim() || null,
      dueDate: form.dueDate || null,
      tags,
    };

    setSubmitting(true);
    try {
      const isEdit = mode === "edit" && initial;
      const res = await fetch(
        isEdit ? `/api/performance-hub/goals/${initial.id}` : "/api/performance-hub/goals",
        {
          method: isEdit ? "PATCH" : "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || `Failed (${res.status})`);
      toast.success(isEdit ? "Goal updated" : "Goal created");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save goal");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <HvDialog
      page="self-service"
      icon="target"
      title={mode === "edit" ? "Update Goal" : "Add New Goal"}
      titleId="goal-modal-title"
      sub={mode === "edit" ? "Update your objective and progress." : "Set a new objective to track."}
      onClose={onClose}
      onSubmit={(e) => void onSubmit(e)}
      footer={<>
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn primary" disabled={submitting}>
          {submitting ? "Saving…" : mode === "edit" ? "Save changes" : "Create Goal"}
        </button>
      </>}
    >
      <div className="form">
        <div className="f full">
          <label htmlFor="goal-title">Title <i>*</i></label>
          <input id="goal-title" className="input" type="text" value={form.title} onChange={(e) => update("title", e.target.value)} autoFocus />
        </div>
        <div className="f full">
          <label htmlFor="goal-description">Description</label>
          <textarea id="goal-description" value={form.description} onChange={(e) => update("description", e.target.value)} rows={3} />
        </div>
        <div className="f">
          <label htmlFor="goal-progress">{`Progress — ${form.progress}%`}</label>
          <input id="goal-progress"
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.progress}
            onChange={(e) => update("progress", Number(e.target.value))}
            className={css.range}
          />
        </div>
        <div className="f">
          <label htmlFor="goal-weight">Weight (%)</label>
          <input id="goal-weight" className="input"
            type="number"
            min={0}
            max={100}
            value={form.weight}
            onChange={(e) => update("weight", Number(e.target.value))}
          />
        </div>
        <div className="f">
          <label htmlFor="goal-target">Target</label>
          <input id="goal-target" className="input" type="text" value={form.target} onChange={(e) => update("target", e.target.value)} placeholder="e.g. 200ms, 8 services" />
        </div>
        <div className="f">
          <label htmlFor="goal-due">Due date</label>
          <input id="goal-due" className="input" type="date" value={form.dueDate} onChange={(e) => update("dueDate", e.target.value)} />
        </div>
        <div className="f full">
          <label htmlFor="goal-tags">Tags (comma-separated)</label>
          <input id="goal-tags" className="input" type="text" value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="Backend, Q4" />
        </div>
      </div>
    </HvDialog>
  );
}

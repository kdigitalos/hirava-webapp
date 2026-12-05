"use client";

import { useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../_components/onboarding.module.css";

export function OnboardingGroupEditModal({
  id,
  name,
  initialGroupCode,
  initialProgressPercent,
  initialCurrentTask,
  onCancel,
  onSaved,
}: {
  id: string;
  name: string;
  initialGroupCode: string | null;
  initialProgressPercent: number | null;
  initialCurrentTask: number | null;
  onCancel: () => void;
  onSaved: () => void;
}) {
  const [groupCode, setGroupCode] = useState(initialGroupCode ?? "");
  const [progressPercent, setProgressPercent] = useState(
    initialProgressPercent !== null ? String(initialProgressPercent) : "",
  );
  const [currentTask, setCurrentTask] = useState(
    initialCurrentTask !== null ? String(initialCurrentTask) : "",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel, saving]);

  async function handleSave() {
    setError(null);

    const trimmedCode = groupCode.trim();
    if (trimmedCode && !/^[A-Za-z0-9_-]+$/.test(trimmedCode)) {
      setError("Candidate ID can only contain letters, numbers, dashes, or underscores.");
      return;
    }

    let taskValue: number | null = null;
    if (currentTask.trim() !== "") {
      const n = Number(currentTask);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0) {
        setError("Current Task must be a non-negative whole number.");
        return;
      }
      taskValue = n;
    }

    let percentValue: number | null = null;
    if (progressPercent.trim() !== "") {
      const n = Number(progressPercent);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < 0 || n > 100) {
        setError("Progress must be a whole number between 0 and 100.");
        return;
      }
      percentValue = n;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/onboarding-groups/${id}`, {
        method: "PATCH",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          groupCode: trimmedCode || null,
          progressPercent: percentValue,
          currentTask: taskValue,
        }),
      });
      if (!res.ok) {
        let msg = `Save failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save changes");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="scrim open" onClick={() => { if (!saving) onCancel(); }} aria-hidden />
      <div className="modal open" role="dialog" aria-modal style={{ width: "min(512px, calc(100vw - 24px))", textAlign: "left" }}>
        <div className="dh">
          <span className="sq"><HvIcon name="edit" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3>Edit group</h3>
            <p>{name}</p>
          </div>
        </div>

        <div className="db">
          <div className="form">
            <label className="f full">
              <span className={css.fl}>Candidate ID</span>
              <input
                type="text"
                value={groupCode}
                onChange={(e) => setGroupCode(e.target.value)}
                placeholder="e.g. 12356783"
                className="input"
                autoComplete="off"
              />
              <span className="hint">Leave blank to clear the code.</span>
            </label>

            <label className="f">
              <span className={css.fl}>Progress (%)</span>
              <input
                type="number"
                min={0}
                max={100}
                step={1}
                value={progressPercent}
                onChange={(e) => setProgressPercent(e.target.value)}
                placeholder="e.g. 78"
                className="input"
              />
              <span className="hint">Whole number 0–100. Leave blank to clear.</span>
            </label>

            <label className="f">
              <span className={css.fl}>Current Task</span>
              <input
                type="number"
                min={0}
                step={1}
                value={currentTask}
                onChange={(e) => setCurrentTask(e.target.value)}
                placeholder="e.g. 3"
                className="input"
              />
            </label>

            {error && (
              <div className="info red" style={{ gridColumn: "1 / -1" }}><HvIcon name="alert" />{error}</div>
            )}
          </div>
        </div>

        <div className="df">
          <button type="button" onClick={onCancel} disabled={saving} className="btn">
            Cancel
          </button>
          <button type="button" onClick={() => void handleSave()} disabled={saving} className="btn primary">
            {saving ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </div>
    </>
  );
}

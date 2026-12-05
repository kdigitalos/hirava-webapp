"use client";

import { useState } from "react";
import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";

import { Track } from "../../_components/hv-bits";
import css from "../../_components/onboarding.module.css";
import type { CandidateRow, ChecklistItem } from "../_lib/candidates-types";

function dueText(item: ChecklistItem) {
  if (!item.due) return "No due date";
  const due = new Date(`${item.due}T00:00:00`);
  const label = due.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return !item.done && due < today ? `Overdue · ${label}` : `Due ${label}`;
}

/** The joiner's onboarding checklist, generated from the assigned template. */
export function OnboardingChecklistModal({ candidate, onClose, onChanged }: {
  candidate: CandidateRow;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [items, setItems] = useState(candidate.checklist);
  const [busy, setBusy] = useState<string | null>(null);
  const done = items.filter(item => item.done).length;
  const stages = [...new Set(items.map(item => item.stage))];

  async function toggle(item: ChecklistItem) {
    setBusy(item.id);
    try {
      const res = await fetch(`/api/onboarding-candidates/${candidate.recordId}/checklist/${encodeURIComponent(item.id)}`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ done: !item.done }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? body?.detail ?? `Could not update the task (${res.status})`);
      setItems(body.details?.checklist ?? items);
      if (body.status === "COMPLETED") toast.success(`${candidate.name}'s onboarding is complete.`);
      onChanged();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update the task");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <div className="scrim open" onClick={onClose} aria-hidden />
      <div className="modal open" role="dialog" aria-modal="true" aria-labelledby="onboarding-checklist-title" style={{ width: "min(768px, calc(100vw - 24px))" }}>
        <div className="dh">
          <span className="sq"><HvIcon name="check" /></span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 id="onboarding-checklist-title">Onboarding checklist · {candidate.name}</h3>
            <p>{candidate.template} · starts {candidate.startDate}</p>
          </div>
          {items.length > 0 && <span className="chip">{done}/{items.length} done</span>}
          <button type="button" className="ibtn" aria-label="Close" onClick={onClose}><HvIcon name="x" /></button>
        </div>
        <div className="db">
          {items.length > 0 && <Track value={Math.round((done / items.length) * 100)} style={{ marginBottom: 16, height: 6 }} />}
          {!items.length ? (
            <div className="empty"><HvIcon name="list" />No checklist yet. Assign a template with tasks (Edit candidate) to generate one.</div>
          ) : (
            <div className={css.stack}>
              {stages.map(stage => (
                <section key={stage}>
                  <span className="eyebrow">{stage || "Tasks"}</span>
                  <ul className={css.ckl}>
                    {items.filter(item => item.stage === stage).map(item => (
                      <li key={item.id}>
                        <label className={item.done ? css.done : undefined}>
                          <input type="checkbox" className="chk" style={{ marginTop: 2 }} checked={item.done}
                            disabled={busy !== null} onChange={() => void toggle(item)} />
                          <span style={{ minWidth: 0, flex: 1 }}>
                            <b>{item.title}</b>
                            <small className={dueText(item).startsWith("Overdue") ? css.late : undefined}>
                              {item.owner} · {item.done && item.doneBy ? `Done by ${item.doneBy}` : dueText(item)}
                            </small>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
        <div className="df">
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </>
  );
}

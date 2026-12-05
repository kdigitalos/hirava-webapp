"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { toast } from "@/lib/toast";
import { HvIcon } from "@/features/hv/HvIcon";

import pm from "./profile.module.css";
import { HvModal, ProfileSummaryCard } from "./profile-summary";

import {
  formatTimelineDate,
  LIFECYCLE_EVENT_KIND_OPTIONS,
  type LifecycleEventKind,
  type LifecycleResponse,
  type LifecycleStage,
  type LifecycleStageKey,
  type LifecycleTimelineEntry,
} from "../_lib/lifecycle-types";
import {
  apiRowToProfileCard,
  buildBasicInfoFormFromApi,
  type ApiEmployeeProfileRow,
} from "../_lib/profile-from-api";

function StageIcon({ stage }: { stage: LifecycleStageKey }) {
  if (stage === "ONBOARDING") return <HvIcon name="userplus" size={18} />;
  if (stage === "PROBATION") return <HvIcon name="clock" size={18} />;
  return <HvIcon name="shield" size={18} />;
}

function stageClass(status: LifecycleStage["status"]) {
  if (status === "COMPLETED") return pm.done;
  if (status === "ACTIVE") return pm.now;
  return pm.next;
}

function ConnectorLabel({ prev, next }: { prev: LifecycleStage; next: LifecycleStage }) {
  let label = "Upcoming";
  let tone = "chip grey";
  let line = "";
  if (prev.status === "COMPLETED" && next.status !== "UPCOMING") {
    label = "Completed";
    tone = "chip green";
    line = pm.cDone;
  } else if (prev.status === "COMPLETED") {
    label = "Completed";
    tone = "chip green";
    line = pm.cDone;
  } else if (prev.status === "ACTIVE") {
    label = "In Progress";
    tone = "chip";
    line = pm.cNow;
  }
  return (
    <div className={`${pm.conn} ${line}`}>
      <i />
      <span className={tone}>{label}</span>
      <i />
    </div>
  );
}

function StageCard({ stage }: { stage: LifecycleStage }) {
  return (
    <div className={`${pm.stage} ${stageClass(stage.status)}`}>
      <span className={pm.si}>
        <StageIcon stage={stage.key} />
      </span>
      <div style={{ minWidth: 0 }}>
        <b>{stage.label}</b>
        {stage.reachedOn ? (
          <small>{formatTimelineDate(stage.reachedOn)}</small>
        ) : (
          <small>{stage.status === "ACTIVE" ? "In progress" : "Pending"}</small>
        )}
      </div>
    </div>
  );
}

function timelineTone(kind: LifecycleEventKind) {
  switch (kind) {
    case "JOINED":
      return pm.tJoined;
    case "PROBATION_COMPLETED":
      return pm.tProb;
    case "ONBOARDING_COMPLETED":
      return pm.tOnb;
    case "CONFIRMED":
      return pm.tConf;
    default:
      return "";
  }
}

function TimelineIcon({ kind }: { kind: LifecycleEventKind }) {
  if (kind === "JOINED") return <HvIcon name="users" />;
  if (kind === "PROBATION_COMPLETED") return <HvIcon name="clock" />;
  if (kind === "CONFIRMED") return <HvIcon name="check" />;
  return <HvIcon name="alert" />;
}

type EventDraft = {
  title: string;
  occurredOn: string;
  kind: LifecycleEventKind;
  bullets: string;
};

function emptyDraft(): EventDraft {
  return {
    title: "",
    occurredOn: new Date().toISOString().slice(0, 10),
    kind: "OTHER",
    bullets: "",
  };
}

function draftFromEntry(entry: LifecycleTimelineEntry): EventDraft {
  return {
    title: entry.title,
    occurredOn: entry.occurredOn,
    kind: entry.kind,
    bullets: entry.bullets.join("\n"),
  };
}

function EventModal({
  mode,
  initial,
  onClose,
  onSubmit,
  busy,
}: {
  mode: "create" | "edit";
  initial: EventDraft;
  onClose: () => void;
  onSubmit: (draft: EventDraft) => Promise<void>;
  busy: boolean;
}) {
  const [draft, setDraft] = useState<EventDraft>(initial);

  useEffect(() => {
    setDraft(initial);
  }, [initial]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim()) {
      toast.error("Title is required");
      return;
    }
    await onSubmit(draft);
  };

  return (
    <HvModal icon="clock" title={mode === "create" ? "Add timeline entry" : "Edit timeline entry"} onClose={onClose}>
      <form onSubmit={submit} className={pm.mform}>
        <div className="db">
          <div className="form">
            <div className="f full">
              <label>Title</label>
              <input
                className="input"
                type="text"
                aria-label="Title"
                value={draft.title}
                onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                placeholder="e.g. Joined as Product Designer"
              />
            </div>

            <div className="f">
              <label>Date</label>
              <input
                className="input"
                type="date"
                aria-label="Date"
                value={draft.occurredOn}
                onChange={(e) => setDraft((d) => ({ ...d, occurredOn: e.target.value }))}
              />
            </div>
            <div className="f">
              <label>Kind</label>
              <select
                className="input"
                aria-label="Kind"
                value={draft.kind}
                onChange={(e) => setDraft((d) => ({ ...d, kind: e.target.value as LifecycleEventKind }))}
              >
                {LIFECYCLE_EVENT_KIND_OPTIONS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="f full">
              <label>Bullets (one per line)</label>
              <textarea
                rows={4}
                aria-label="Bullets (one per line)"
                value={draft.bullets}
                onChange={(e) => setDraft((d) => ({ ...d, bullets: e.target.value }))}
                placeholder={"Onboarding Completed\nIT setup done\nTeam Lead Assigned: Bhavan"}
              />
            </div>
          </div>
        </div>

        <div className="df">
          <button type="button" className="btn" onClick={onClose} disabled={busy}>
            Cancel
          </button>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? "Saving…" : mode === "create" ? "Add entry" : "Save changes"}
          </button>
        </div>
      </form>
    </HvModal>
  );
}

export function LifecycleTab({
  employeeId,
  employeeRow,
  onEditPersonalDetails,
}: {
  employeeId: string;
  employeeRow: ApiEmployeeProfileRow;
  onEditPersonalDetails: () => void;
}) {
  const header = apiRowToProfileCard(employeeRow);
  const basic = useMemo(() => buildBasicInfoFormFromApi(employeeRow), [employeeRow]);

  const [data, setData] = useState<LifecycleResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState<{ mode: "create" } | { mode: "edit"; entry: LifecycleTimelineEntry } | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/lifecycle`);
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      const j = (await res.json()) as LifecycleResponse;
      setData(j);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not load lifecycle");
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    void load();
  }, [load]);

  const createEntry = async (draft: EventDraft) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/employees/${encodeURIComponent(employeeId)}/lifecycle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: draft.title,
          occurredOn: draft.occurredOn,
          kind: draft.kind,
          bullets: draft.bullets.split("\n").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success("Timeline entry added");
      setModal(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to add entry");
    } finally {
      setBusy(false);
    }
  };

  const updateEntry = async (entryId: string, draft: EventDraft) => {
    setBusy(true);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(employeeId)}/lifecycle/${encodeURIComponent(entryId)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: draft.title,
            occurredOn: draft.occurredOn,
            kind: draft.kind,
            bullets: draft.bullets.split("\n").map((s) => s.trim()).filter(Boolean),
          }),
        },
      );
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success("Timeline entry updated");
      setModal(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to update entry");
    } finally {
      setBusy(false);
    }
  };

  const deleteEntry = async (entryId: string) => {
    if (!confirm("Delete this timeline entry?")) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/employees/${encodeURIComponent(employeeId)}/lifecycle/${encodeURIComponent(entryId)}`,
        { method: "DELETE" },
      );
      if (!res.ok && res.status !== 204) {
        const t = await res.text();
        throw new Error(t || `Failed (${res.status})`);
      }
      toast.success("Entry deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to delete entry");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <ProfileSummaryCard emp={header} basic={basic} onEdit={onEditPersonalDetails} heroEdit />

      <section className="card">
        <div className="ch">
          <h3>Lifecycle Stages</h3>
        </div>
        {err ? (
          <div className="info"><HvIcon name="alert" />{err}</div>
        ) : loading && !data ? (
          <div className="empty" role="status"><HvIcon name="clock" />Loading lifecycle…</div>
        ) : data ? (
          <div className={pm.stages}>
            <StageCard stage={data.stages[0]} />
            <ConnectorLabel prev={data.stages[0]} next={data.stages[1]} />
            <StageCard stage={data.stages[1]} />
            <ConnectorLabel prev={data.stages[1]} next={data.stages[2]} />
            <StageCard stage={data.stages[2]} />
          </div>
        ) : null}
      </section>

      <section className="card">
        <div className="ch">
          <h3>Timeline</h3>
          <div className="r">
            <button type="button" className="btn primary" onClick={() => setModal({ mode: "create" })}>
              <HvIcon name="plus" />
              Add entry
            </button>
          </div>
        </div>

        {loading && !data ? (
          <div className="empty" role="status"><HvIcon name="clock" />Loading timeline…</div>
        ) : data && data.timeline.length === 0 ? (
          <div className="empty">
            <HvIcon name="list" />
            <span>No timeline entries yet. Click <b style={{ color: "var(--purple)" }}>Add entry</b> to add the first milestone.</span>
          </div>
        ) : data ? (
          <div className={pm.tlGrid}>
            {data.timeline.map((entry) => (
              <article key={entry.id} className={pm.ent}>
                <div className={pm.entH}>
                  <div>
                    <span className={`${pm.ti} ${timelineTone(entry.kind)}`}>
                      <TimelineIcon kind={entry.kind} />
                    </span>
                    <b>{entry.title}</b>
                  </div>
                  <span className="chip">{formatTimelineDate(entry.occurredOn)}</span>
                </div>

                {entry.bullets.length > 0 ? (
                  <ul className={pm.bul}>
                    {entry.bullets.map((b, i) => (
                      <li key={i}>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className={`act ${pm.entAct}`}>
                  <button type="button" onClick={() => setModal({ mode: "edit", entry })} className="ibtn" title="Edit">
                    <HvIcon name="edit" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEntry(entry.id)}
                    disabled={busy}
                    className={`ibtn ${pm.delBtn} ${pm.ibtnRow}`}
                    title="Delete"
                  >
                    <HvIcon name="trash" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </section>

      {modal ? (
        <EventModal
          mode={modal.mode}
          initial={modal.mode === "create" ? emptyDraft() : draftFromEntry(modal.entry)}
          busy={busy}
          onClose={() => (busy ? null : setModal(null))}
          onSubmit={async (draft) => {
            if (modal.mode === "create") {
              await createEntry(draft);
            } else {
              await updateEntry(modal.entry.id, draft);
            }
          }}
        />
      ) : null}
    </>
  );
}

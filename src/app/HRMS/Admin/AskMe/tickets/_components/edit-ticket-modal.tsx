"use client";

// Edit-ticket pop-up: prototype wide `.drawer` with the conversation (new screens/ask-me.html #editTicket).
import { useCallback, useEffect, useState } from "react";

import { TicketConversation } from "@/features/helpdesk/TicketConversation";
import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

/** Matches GET /api/ask-me/tickets/by-id/[id] `ticket` payload */
type TicketEditPayload = {
  id: string;
  subject: string;
  description: string;
  category: string;
  priority: string;
  status: string;
  assignedToEmployeeId: string | null;
};

const CATEGORIES: { value: string; label: string }[] = [
  { value: "IT", label: "IT Support" },
  { value: "HR", label: "HR" },
  { value: "PAYROLL", label: "Payroll" },
  { value: "LEAVE", label: "Leave" },
  { value: "POLICY", label: "Policy" },
  { value: "GENERAL", label: "Other" },
];

const PRIORITIES: { value: string; label: string }[] = [
  { value: "LOW", label: "Low" },
  { value: "MEDIUM", label: "Medium" },
  { value: "HIGH", label: "High" },
  { value: "CRITICAL", label: "Critical" },
];

const STATUSES: { value: string; label: string }[] = [
  { value: "OPEN", label: "Open" },
  { value: "IN_PROGRESS", label: "In Progress" },
  { value: "ESCALATED", label: "Escalated" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
];

type AgentOption = { id: string; label: string; email: string };

type Props = {
  open: boolean;
  /** Support ticket cuid, or `null` when closed */
  ticketId: string | null;
  onClose: () => void;
  onSaved: () => void;
};

export function EditTicketModal({ open, ticketId, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("MEDIUM");
  const [status, setStatus] = useState("OPEN");
  const [assignedToEmployeeId, setAssignedToEmployeeId] = useState("");

  const [agents, setAgents] = useState<AgentOption[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const loadAgents = useCallback(async () => {
    const res = await fetch("/api/ask-me/tickets/agents");
    if (res.ok) {
      setAgents((await res.json()) as AgentOption[]);
    }
  }, []);

  useEffect(() => {
    if (!open || !ticketId) {
      return;
    }
    let cancelled = false;
    setLoadError(null);
    setSaveError(null);
    setLoading(true);
    (async () => {
      try {
        await loadAgents();
        const res = await fetch(
          `/api/ask-me/tickets/by-id/${encodeURIComponent(ticketId)}`,
        );
        if (cancelled) return;
        if (res.status === 404) {
          setLoadError("Ticket not found.");
          return;
        }
        if (!res.ok) {
          setLoadError("Could not load ticket.");
          return;
        }
        const { ticket } = (await res.json()) as { ticket: TicketEditPayload };
        setSubject(ticket.subject);
        setDescription(ticket.description);
        setCategory(ticket.category);
        setPriority(ticket.priority);
        setStatus(ticket.status);
        setAssignedToEmployeeId(ticket.assignedToEmployeeId ?? "");
      } catch {
        if (!cancelled) setLoadError("Could not load ticket.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, ticketId, loadAgents]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ticketId) return;
    setSaveError(null);
    if (!subject.trim() || !description.trim()) {
      setSaveError("Subject and description are required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/ask-me/tickets/by-id/${encodeURIComponent(ticketId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subject.trim(),
          description: description.trim(),
          category,
          priority,
          status,
          assignedToEmployeeId: assignedToEmployeeId || null,
        }),
      });
      if (!res.ok) {
        const j = (await res.json().catch(() => null)) as { error?: string } | null;
        setSaveError(j?.error ?? "Update failed");
        return;
      }
      toast.success("Ticket updated successfully");
      onSaved();
      onClose();
    } catch {
      setSaveError("Update failed");
    } finally {
      setSaving(false);
    }
  }

  if (!mounted || !open || !ticketId) return null;

  const ready = !loading && !loadError;

  return (
    <HvDialog
      kind="drawer"
      wide
      page="ask-me"
      icon="edit"
      titleId="edit-ticket-title"
      title="Edit ticket"
      sub="Update request details, status, and assignment"
      onClose={onClose}
      onSubmit={ready ? (e) => void onSubmit(e) : undefined}
      footer={
        ready ? (
          <>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </>
        ) : undefined
      }
    >
      {loading ? (
        <div className="empty"><HvIcon name="clock" />Loading…</div>
      ) : loadError ? (
        <div className="info red" role="alert"><HvIcon name="alert" />{loadError}</div>
      ) : (
        <div className="form">
          <div className="f full">
            <label>
              Subject <i>*</i>
            </label>
            <input
              className="input"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={500}
            />
          </div>

          <div className="f">
            <label>Category <i>*</i></label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div className="f">
            <label>Priority <i>*</i></label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value)}>
              {PRIORITIES.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="f">
            <label>Status <i>*</i></label>
            <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="f">
            <label>Assign to (optional)</label>
            <select
              className="input"
              value={assignedToEmployeeId}
              onChange={(e) => setAssignedToEmployeeId(e.target.value)}
            >
              <option value="">Unassigned</option>
              {agents.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label}
                </option>
              ))}
            </select>
          </div>

          <div className="f full">
            <label>Description <i>*</i></label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} />
          </div>

          {saveError ? (
            <div className="info red full" role="alert"><HvIcon name="alert" />{saveError}</div>
          ) : null}

          <p className="sect">Conversation</p>
          <div className="full">
            <TicketConversation ticketId={ticketId} team closed={status === "CLOSED"} />
          </div>
        </div>
      )}
    </HvDialog>
  );
}

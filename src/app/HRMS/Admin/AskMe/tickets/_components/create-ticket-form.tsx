"use client";

// Create-ticket form in the prototype `.form` grid (new screens/ask-me.html #newTicket).

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

type EmployeeOption = { id: string; name: string; code: string; department: string | null };
type AgentOption = { id: string; label: string; email: string };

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

type CreateTicketFormProps = {
  variant?: "page" | "modal";
  onSuccess?: () => void;
  onCancel?: () => void;
  /** When set, the form is for the current user’s employee only (hides pickers, no assignee). */
  selfEmployeeId?: string;
};

export function CreateTicketForm({ variant = "page", onSuccess, onCancel, selfEmployeeId }: CreateTicketFormProps) {
  const router = useRouter();
  const isSelfService = Boolean(selfEmployeeId);
  const [employeeId, setEmployeeId] = useState(selfEmployeeId ?? "");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("GENERAL");
  const [priority, setPriority] = useState("MEDIUM");
  const [assignedToEmployeeId, setAssignedToEmployeeId] = useState("");

  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [empQ, setEmpQ] = useState("");
  const [loadingOptions, setLoadingOptions] = useState(!isSelfService);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadEmployees = useCallback(async (q: string) => {
    const params = new URLSearchParams({ limit: "100" });
    if (q.trim()) params.set("q", q.trim());
    const res = await fetch(`/api/ask-me/tickets/employees?${params}`);
    if (res.ok) {
      setEmployees((await res.json()) as EmployeeOption[]);
    }
  }, []);

  const loadAgents = useCallback(async () => {
    const res = await fetch("/api/ask-me/tickets/agents");
    if (res.ok) {
      setAgents((await res.json()) as AgentOption[]);
    }
  }, []);

  useEffect(() => {
    if (selfEmployeeId) {
      setEmployeeId(selfEmployeeId);
    }
  }, [selfEmployeeId]);

  useEffect(() => {
    if (isSelfService) {
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingOptions(true);
      try {
        await Promise.all([loadEmployees(""), loadAgents()]);
      } finally {
        if (!cancelled) setLoadingOptions(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isSelfService, loadEmployees, loadAgents]);

  useEffect(() => {
    if (isSelfService) return;
    const t = setTimeout(() => {
      void loadEmployees(empQ);
    }, 300);
    return () => clearTimeout(t);
  }, [isSelfService, empQ, loadEmployees]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!employeeId) {
      setError("Select an employee.");
      return;
    }
    if (!subject.trim() || !description.trim()) {
      setError("Subject and description are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/ask-me/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employeeId,
          subject: subject.trim(),
          description: description.trim(),
          category,
          priority,
          assignedToEmployeeId: isSelfService ? null : assignedToEmployeeId || null,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "Failed to create ticket");
      }
      toast.success("Ticket created successfully");
      if (onSuccess) {
        onSuccess();
        router.refresh();
        return;
      }
      router.push("/Admin/AskMe/tickets");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create ticket");
    } finally {
      setSubmitting(false);
    }
  }

  const isModal = variant === "modal";
  return (
    <form onSubmit={(e) => void onSubmit(e)} className="form">
      {!isSelfService ? (
        <div className="f full">
          <label>
            Employee <i>*</i>
          </label>
          <input
            className="input"
            type="search"
            value={empQ}
            onChange={(e) => setEmpQ(e.target.value)}
            placeholder="Search by name or employee code…"
          />
          <select
            className="input"
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            disabled={loadingOptions}
          >
            <option value="">{loadingOptions ? "Loading…" : "Select employee"}</option>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name} ({e.code}){e.department ? ` — ${e.department}` : ""}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      <div className="f full">
        <label>
          Subject <i>*</i>
        </label>
        <input
          className="input"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Short summary of the issue"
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
          {PRIORITIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="f full">
        <label>
          Description <i>*</i>
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the problem in detail"
          rows={isModal ? 5 : 6}
        />
      </div>

      {!isSelfService ? (
        <div className="f full">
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
          <span className="hint">HR, managers, and admins can be assignees.</span>
        </div>
      ) : null}

      {error ? (
        <div className="info red full" role="alert"><HvIcon name="alert" />{error}</div>
      ) : null}

      <div
        className={isModal ? "df full" : kit.formEnd}
        style={isModal ? { margin: "6px -20px -20px", position: "sticky", bottom: -20 } : undefined}
      >
        {onCancel ? (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        ) : (
          <Link href="/Admin/AskMe/tickets" className="btn">
            Cancel
          </Link>
        )}
        <button type="submit" className="btn primary" disabled={submitting}>
          {submitting ? "Submitting…" : "Create ticket"}
        </button>
      </div>
    </form>
  );
}

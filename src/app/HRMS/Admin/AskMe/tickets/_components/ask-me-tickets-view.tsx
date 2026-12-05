"use client";

// Tickets list - prototype new screens/ask-me.html language: ph + actions, filters in a one-row toolbar inside
// the `card flush` table, `who` avatar cells, priority/status chips, pager footer, delete confirm via HvDialog.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { HvDialog } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";
import { Avatar } from "@/features/hv/primitives";
import { toast } from "@/lib/toast";
import { isEmployeeAskMePortal } from "@/lib/ask-me-base";
import type { AskMeAdminTicketRow } from "@/types/ask-me-ticket-ui";

import { PriorityChip, StatusChip } from "../../_components/ask-me-chips";
import { CreateTicketModal } from "./create-ticket-modal";
import { EditTicketModal } from "./edit-ticket-modal";

type Priority = "High" | "Medium" | "Low" | "Critical";
type TicketStatus =
  | "In Progress"
  | "Open"
  | "Escalated"
  | "Closed"
  | "Resolved";

const PRIORITY_SET = new Set<string>(["High", "Medium", "Low", "Critical"]);
const STATUS_SET = new Set<string>(["In Progress", "Open", "Escalated", "Closed", "Resolved"]);

const STATUSES = ["All Status", "Open", "In Progress", "Escalated", "Closed"] as const;
const PRIORITIES = ["All Priorities", "Low", "Medium", "High", "Critical"] as const;
const CATEGORIES = ["All Categories", "IT Support", "HR", "Payroll", "Leave", "Policy", "Other"] as const;

function DropdownFilter({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: readonly string[];
  label: string;
}) {
  return (
    <select className="input" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export function AskMeTicketsView() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEmployeePortal = isEmployeeAskMePortal(pathname);

  const [createTicketOpen, setCreateTicketOpen] = useState(false);
  const [editTicketId, setEditTicketId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AskMeAdminTicketRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All Status");
  const [priority, setPriority] = useState("All Priorities");
  const [category, setCategory] = useState("All Categories");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [adminRows, setAdminRows] = useState<AskMeAdminTicketRow[] | null>(null);
  const [adminUnavailable, setAdminUnavailable] = useState(false);
  const [adminLoading, setAdminLoading] = useState(!isEmployeePortal);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [employeeRows, setEmployeeRows] = useState<AskMeAdminTicketRow[] | null>(null);
  const [employeeLoading, setEmployeeLoading] = useState(isEmployeePortal);
  const [employeeListError, setEmployeeListError] = useState<string | null>(null);
  /** `undefined` = not loaded yet, `null` = no `Employee` linked to this user, else id */
  const [selfEmployeeId, setSelfEmployeeId] = useState<string | null | undefined>(undefined);

  const loadAdminTickets = useCallback(async () => {
    if (isEmployeePortal) return;
    setAdminLoading(true);
    setLoadError(null);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    if (status !== "All Status") params.set("status", status);
    if (priority !== "All Priorities") params.set("priority", priority);
    if (category !== "All Categories") params.set("category", category);
    try {
      const res = await fetch(`/api/ask-me/tickets?${params.toString()}`);
      if (res.status === 401) {
        setAdminUnavailable(true);
        setAdminRows(null);
        setLoadError("Sign in to view tickets.");
        return;
      }
      if (!res.ok) {
        setAdminUnavailable(true);
        setAdminRows(null);
        setLoadError("Could not load tickets from the server.");
        return;
      }
      const data = (await res.json()) as { tickets: AskMeAdminTicketRow[] };
      setAdminUnavailable(false);
      setAdminRows(data.tickets);
    } catch {
      setAdminUnavailable(true);
      setAdminRows(null);
      setLoadError("Could not load tickets from the server.");
    } finally {
      setAdminLoading(false);
    }
  }, [isEmployeePortal, search, status, priority, category]);

  const loadEmployeeTickets = useCallback(async () => {
    if (!isEmployeePortal) return;
    setEmployeeLoading(true);
    setEmployeeListError(null);
    const params = new URLSearchParams();
    params.set("scope", "mine");
    if (search.trim()) params.set("search", search.trim());
    if (status !== "All Status") params.set("status", status);
    if (priority !== "All Priorities") params.set("priority", priority);
    if (category !== "All Categories") params.set("category", category);
    try {
      const res = await fetch(`/api/ask-me/tickets?${params.toString()}`);
      if (res.status === 401) {
        setEmployeeRows(null);
        setEmployeeListError("Sign in to view your tickets.");
        return;
      }
      if (!res.ok) {
        setEmployeeRows(null);
        setEmployeeListError("Could not load your tickets. Try again later.");
        return;
      }
      const data = (await res.json()) as { tickets: AskMeAdminTicketRow[] };
      setEmployeeRows(data.tickets);
    } catch {
      setEmployeeRows(null);
      setEmployeeListError("Could not load your tickets. Try again later.");
    } finally {
      setEmployeeLoading(false);
    }
  }, [isEmployeePortal, search, status, priority, category]);

  useEffect(() => {
    if (isEmployeePortal) return;
    const t = setTimeout(() => {
      void loadAdminTickets();
    }, 300);
    return () => clearTimeout(t);
  }, [isEmployeePortal, loadAdminTickets]);

  useEffect(() => {
    if (!isEmployeePortal) return;
    const t = setTimeout(() => {
      void loadEmployeeTickets();
    }, 300);
    return () => clearTimeout(t);
  }, [isEmployeePortal, loadEmployeeTickets]);

  useEffect(() => {
    if (!isEmployeePortal) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/ask-me/tickets/self-employee");
      if (cancelled) return;
      if (res.ok) {
        const j = (await res.json()) as { employeeId: string };
        setSelfEmployeeId(j.employeeId);
      } else {
        setSelfEmployeeId(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEmployeePortal]);

  useEffect(() => {
    if (isEmployeePortal) {
      if (searchParams.get("create") === "1") {
        setCreateTicketOpen(true);
        router.replace("/Employee/ask-me/tickets", { scroll: false });
      }
      return;
    }
    if (searchParams.get("create") === "1") {
      setCreateTicketOpen(true);
      router.replace("/Admin/AskMe/tickets", { scroll: false });
    }
  }, [isEmployeePortal, searchParams, router]);

  const unavailableRows = useMemo<AskMeAdminTicketRow[]>(() => [], []);

  const ticketPool: AskMeAdminTicketRow[] = useMemo(() => {
    if (isEmployeePortal) {
      if (employeeRows !== null) return employeeRows;
      if (employeeLoading) return [];
      return [];
    }
    if (!adminUnavailable && adminRows !== null) return adminRows;
    if (adminUnavailable) return unavailableRows;
    if (adminLoading) return [];
    return unavailableRows;
  }, [isEmployeePortal, employeeRows, employeeLoading, adminUnavailable, adminRows, adminLoading, unavailableRows]);

  const filtered = useMemo(() => {
    if (!isEmployeePortal && !adminUnavailable && adminRows !== null) {
      return adminRows;
    }
    if (isEmployeePortal && employeeRows !== null) {
      return employeeRows;
    }
    if (isEmployeePortal) {
      return [];
    }
    return ticketPool.filter((t) => {
      const q = search.toLowerCase();
      const matchSearch =
        t.ticketNumber.toLowerCase().includes(q) ||
        t.employee.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q);
      const matchStatus = status === "All Status" || t.status === status;
      const matchPriority = priority === "All Priorities" || t.priority === priority;
      const matchCategory = category === "All Categories" || t.category === category;
      return matchSearch && matchStatus && matchPriority && matchCategory;
    });
  }, [isEmployeePortal, adminUnavailable, adminRows, employeeRows, ticketPool, search, status, priority, category]);

  const allChecked = !isEmployeePortal && filtered.length > 0 && filtered.every((t) => selected.has(t.rowId));

  function toggleAll() {
    if (isEmployeePortal) return;
    if (allChecked) {
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach((t) => next.delete(t.rowId));
        return next;
      });
    } else {
      setSelected((prev) => {
        const next = new Set(prev);
        filtered.forEach((t) => next.add(t.rowId));
        return next;
      });
    }
  }

  function toggleOne(id: string) {
    if (isEmployeePortal) return;
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const isMockTicketRow = (row: AskMeAdminTicketRow) => row.rowId.startsWith("mock-");

  function onDeleteTicket(row: AskMeAdminTicketRow) {
    if (isMockTicketRow(row) || isEmployeePortal) return;
    setPendingDelete(row);
  }

  async function confirmDeleteTicket() {
    const row = pendingDelete;
    if (!row) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/ask-me/tickets/by-id/${encodeURIComponent(row.rowId)}`,
        { method: "DELETE" },
      );
      if (res.status === 204) {
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(row.rowId);
          return next;
        });
        toast.success("Ticket deleted successfully");
        setPendingDelete(null);
        void loadAdminTickets();
        router.refresh();
        return;
      }
      const j = (await res.json().catch(() => null)) as { error?: string } | null;
      toast.error(j?.error ?? "Could not delete ticket");
    } catch {
      toast.error("Could not delete ticket");
    } finally {
      setDeleting(false);
    }
  }

  const isPriority = (p: string): p is Priority => PRIORITY_SET.has(p);
  const isStatus = (s: string): s is TicketStatus => STATUS_SET.has(s);

  return (
    <>
      <div className="ph">
        {isEmployeePortal ? (
          <div>
            <h1>My tickets</h1>
            <p>Track your support requests</p>
          </div>
        ) : (
          <div><h1>Tickets</h1></div>
        )}
        <div className="actions">
          {isEmployeePortal ? (
            <button
              type="button"
              className="btn primary"
              onClick={() => setCreateTicketOpen(true)}
              disabled={selfEmployeeId === undefined || selfEmployeeId === null}
              title={
                selfEmployeeId === null
                  ? "Your account is not linked to an employee profile. Contact HR to raise tickets."
                  : undefined
              }
            >
              <HvIcon name="plus" />New ticket
            </button>
          ) : (
            <>
              <button type="button" className="btn"><HvIcon name="download" />Export</button>
              <button type="button" className="btn primary" onClick={() => setCreateTicketOpen(true)}>
                <HvIcon name="plus" />Create Ticket
              </button>
            </>
          )}
        </div>
      </div>

      {isEmployeePortal && selfEmployeeId === null ? (
        <div className="info amber">
          <HvIcon name="alert" />
          Your login is not linked to an employee profile. You can still view the knowledge base, but you cannot create tickets until HR links your user account in the directory.
        </div>
      ) : null}

      {loadError && !isEmployeePortal ? <div className="info amber"><HvIcon name="alert" />{loadError}</div> : null}
      {isEmployeePortal && employeeListError ? <div className="info amber"><HvIcon name="alert" />{employeeListError}</div> : null}
      {adminUnavailable && !isEmployeePortal && !loadError ? (
        <div className="empty"><HvIcon name="alert" />Tickets are unavailable. Please reload or sign in.</div>
      ) : null}

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 260px", minWidth: 220 }}>
            <HvIcon name="search" />
            <input
              className="input"
              style={{ width: "100%" }}
              type="text"
              placeholder={isEmployeePortal ? "Search by ticket ID or subject…" : "Search by ticket ID, employee name, or subject…"}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <DropdownFilter value={status} onChange={setStatus} options={STATUSES} label="Status" />
          <DropdownFilter value={priority} onChange={setPriority} options={PRIORITIES} label="Priority" />
          <DropdownFilter value={category} onChange={setCategory} options={CATEGORIES} label="Category" />
          <button type="button" className="ibtn" aria-label="Filters" title="Filters"><HvIcon name="filter" /></button>
        </div>
        {(adminLoading && !isEmployeePortal) || (employeeLoading && isEmployeePortal) ? (
          <div style={{ padding: "0 20px 14px" }}>
            <div className="empty"><HvIcon name="clock" />{isEmployeePortal ? "Loading your tickets…" : "Loading tickets…"}</div>
          </div>
        ) : null}
        <div className="tw">
          <table>
            <thead>
              <tr>
                {!isEmployeePortal ? (
                  <th style={{ width: 40 }}>
                    <input
                      type="checkbox"
                      className="chk"
                      checked={allChecked}
                      onChange={toggleAll}
                      aria-label="Select all"
                    />
                  </th>
                ) : null}
                {(isEmployeePortal
                  ? ["Ticket ID", "Subject", "Category", "Priority", "Status", "Created"]
                  : [
                      "Ticket ID",
                      "Employee",
                      "Subject",
                      "Category",
                      "Priority",
                      "Assigned Agent",
                      "Created Date",
                      "Status",
                      "Actions",
                    ]
                ).map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={isEmployeePortal ? 6 : 10}>
                    <div className="empty"><HvIcon name="inbox" />No tickets match your filters.</div>
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const pr = t.priority;
                  const st = t.status;
                  return (
                    <tr
                      key={t.rowId}
                      style={!isEmployeePortal && selected.has(t.rowId) ? { background: "var(--purple-soft)" } : undefined}
                    >
                      {!isEmployeePortal ? (
                        <td>
                          <input
                            type="checkbox"
                            className="chk"
                            checked={selected.has(t.rowId)}
                            onChange={() => toggleOne(t.rowId)}
                            aria-label={`Select ${t.ticketNumber}`}
                          />
                        </td>
                      ) : null}

                      <td><b style={{ color: "var(--purple)" }}>{t.ticketNumber}</b></td>

                      {!isEmployeePortal ? (
                        <td>
                          <div className="who">
                            <Avatar name={t.employee} initials={t.initials} size="xs" />
                            <div><b>{t.employee}</b><small>{t.dept}</small></div>
                          </div>
                        </td>
                      ) : null}

                      <td style={{ maxWidth: 240, overflow: "hidden", textOverflow: "ellipsis" }}>{t.subject}</td>

                      <td>{t.category}</td>

                      <td>{isPriority(pr) ? <PriorityChip value={pr} /> : null}</td>

                      {!isEmployeePortal ? (
                        <td>
                          {t.assignedAgent === "Unassigned"
                            ? <i style={{ color: "var(--muted)" }}>{t.assignedAgent}</i>
                            : t.assignedAgent}
                        </td>
                      ) : null}

                      {isEmployeePortal ? <td>{isStatus(st) ? <StatusChip value={st} /> : null}</td> : null}

                      <td>{t.createdDate}</td>

                      {!isEmployeePortal ? (
                        <>
                          <td>{isStatus(st) ? <StatusChip value={st} /> : null}</td>
                          <td>
                            {isMockTicketRow(t) ? (
                              <span style={{ color: "var(--muted)" }} title="Sample data — not stored">—</span>
                            ) : (
                              <div className="act">
                                <button
                                  type="button"
                                  className="ibtn"
                                  onClick={() => setEditTicketId(t.rowId)}
                                  aria-label="Edit ticket"
                                  title="Edit"
                                >
                                  <HvIcon name="edit" />
                                </button>
                                <button
                                  type="button"
                                  className="ibtn"
                                  style={{ color: "var(--red)" }}
                                  onClick={() => onDeleteTicket(t)}
                                  aria-label="Delete ticket"
                                  title="Delete"
                                >
                                  <HvIcon name="trash" />
                                </button>
                              </div>
                            )}
                          </td>
                        </>
                      ) : null}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="pager">
          <span>
            Showing <b>{filtered.length}</b> of <b>{ticketPool.length}</b> tickets
          </span>
          {!isEmployeePortal && selected.size > 0 ? (
            <span style={{ color: "var(--purple)", fontWeight: 600 }}>{selected.size} selected</span>
          ) : null}
        </div>
      </section>

      <CreateTicketModal
        open={
          createTicketOpen && (!isEmployeePortal || (typeof selfEmployeeId === "string" && selfEmployeeId.length > 0))
        }
        onClose={() => setCreateTicketOpen(false)}
        onCreated={() => {
          void (isEmployeePortal ? loadEmployeeTickets() : loadAdminTickets());
        }}
        selfEmployeeId={isEmployeePortal && typeof selfEmployeeId === "string" ? selfEmployeeId : undefined}
        subline={isEmployeePortal ? "Submit a new help request for your account" : undefined}
      />

      {!isEmployeePortal ? (
        <EditTicketModal
          open={editTicketId !== null}
          ticketId={editTicketId}
          onClose={() => setEditTicketId(null)}
          onSaved={() => {
            void loadAdminTickets();
            router.refresh();
          }}
        />
      ) : null}

      {pendingDelete ? (
        <HvDialog
          page="ask-me"
          icon="trash"
          titleId="delete-ticket-title"
          title={`Delete ticket ${pendingDelete.ticketNumber}?`}
          onClose={() => {
            if (!deleting) setPendingDelete(null);
          }}
          footer={
            <>
              <button type="button" className="btn" onClick={() => setPendingDelete(null)} disabled={deleting}>
                Cancel
              </button>
              <button type="button" className="btn no" onClick={() => void confirmDeleteTicket()} disabled={deleting}>
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </>
          }
        >
          <div className="info red">
            <HvIcon name="alert" />
            This will permanently remove the ticket and its history. This action cannot be undone.
          </div>
        </HvDialog>
      ) : null}
    </>
  );
}

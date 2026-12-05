"use client";

// Employee "My Tickets" - prototype new screens/ask-me.html language: ph + action, toolbar with search and
// pill status tabs inside one card, stacked ticket items with chips, create ticket as a `.modal` (HvDialog).
import { Suspense, useEffect, useState, useSyncExternalStore } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TicketConversation } from "@/features/helpdesk/TicketConversation";
import { HvDialog, HvTabs, kit } from "@/features/hr-operations/hv-kit";
import { HvIcon } from "@/features/hv/HvIcon";

// ── Types ─────────────────────────────────────────────────────────────────────

type Priority    = "High" | "Medium" | "Low";
type TicketStatus = "In Progress" | "Open" | "Resolved" | "Closed";

type Ticket = {
  id: string;
  rowId: string;
  status: TicketStatus;
  priority: Priority;
  timeLeft: string;
  title: string;
  description: string;
  category: string;
  createdOn: string;
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<TicketStatus, string> = {
  "In Progress": "blue",
  "Open":        "amber",
  "Resolved":    "green",
  "Closed":      "grey",
};

const PRIORITY_STYLE: Record<Priority, string> = {
  High:   "amber",
  Medium: "blue",
  Low:    "grey",
};

const TIME_COLOR = (timeLeft: string) =>
  timeLeft === "Resolved" || timeLeft === "Closed"
    ? "var(--muted)"
    : "var(--green)";

type StatusFilter = "All" | TicketStatus;
const FILTERS: StatusFilter[] = ["All", "Open", "In Progress", "Resolved", "Closed"];

// ── Create Ticket Modal ───────────────────────────────────────────────────────

function CreateTicketModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (ticket: Ticket) => void;
}) {
  const [title,    setTitle]    = useState("");
  const [category, setCategory] = useState("");
  const [priority, setPriority] = useState<Priority>("Medium");
  const [desc,     setDesc]     = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/support-tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          description: desc.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | (Ticket & { error?: string; detail?: string })
        | { error?: string; detail?: string }
        | null;
      if (!res.ok) {
        const head = data?.error ?? `Failed (HTTP ${res.status}).`;
        const tail = data?.detail ? ` — ${data.detail}` : "";
        setError(`${head}${tail}`);
        return;
      }
      onCreated(data as Ticket);
      setSubmitted(true);
      setTimeout(onClose, 1500);
    } catch (netErr) {
      const msg = netErr instanceof Error ? netErr.message : "Network error";
      setError(`Could not reach the server: ${msg}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <HvDialog
      page="ask-me"
      icon="inbox"
      title="Create New Ticket"
      titleId="employee-create-ticket-title"
      onClose={onClose}
      onSubmit={submitted ? undefined : handleSubmit}
      footer={submitted ? undefined : (
        <>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn primary" disabled={submitting}>
            {submitting ? "Submitting…" : "Submit Ticket"}
          </button>
        </>
      )}
    >
      {submitted ? (
        <div className="info green">
          <HvIcon name="check" />
          <div><b>Ticket Created!</b> Our team will get back to you shortly.</div>
        </div>
      ) : (
        <div className="form">
          <div className="f full">
            <label>Issue Title</label>
            <input className="input"
              type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              placeholder="Briefly describe your issue" required
            />
          </div>
          <div className="f">
            <label>Category</label>
            <select className="input" value={category} onChange={(e) => setCategory(e.target.value)} required>
              <option value="">Select...</option>
              {["HR", "Payroll", "IT Support", "Leave", "Policy", "Other"].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="f">
            <label>Priority</label>
            <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option>Low</option>
              <option>Medium</option>
              <option>High</option>
            </select>
          </div>
          <div className="f full">
            <label>Description</label>
            <textarea
              value={desc} onChange={(e) => setDesc(e.target.value)}
              rows={4} required
              placeholder="Describe the issue in detail..."
            />
          </div>
          {error && <div className="info red full" role="alert"><HvIcon name="alert" />{error}</div>}
        </div>
      )}
    </HvDialog>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function MyTicketsPage() {
  // useSearchParams needs a Suspense boundary so the page can still be prerendered.
  return <Suspense fallback={null}><MyTickets /></Suspense>;
}

function MyTickets() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filter,     setFilter]     = useState<StatusFilter>("All");
  const [search,     setSearch]     = useState("");
  const [ticketOpenState, setTicketOpen] = useState(false);
  // "Create a ticket" on the help desk home links here with ?create=1 to open the form straight away.
  // Only after hydration: the prerendered HTML has the form closed, so opening it during hydration would mismatch.
  const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
  const ticketOpen = ticketOpenState || (hydrated && searchParams.get("create") === "1");
  const closeTicket = () => {
    setTicketOpen(false);
    if (searchParams.get("create")) router.replace("/HRMS/Employee/ask-me/tickets", { scroll: false });
  };
  const [threadOpen, setThreadOpen] = useState<string | null>(null);
  const [tickets,    setTickets]    = useState<Ticket[]>([]);
  const [listReady,  setListReady]  = useState(false);
  const [loadError,  setLoadError]  = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetch("/api/support-tickets", { cache: "no-store" })
      .then(async (res) => {
        if (cancelled) return;
        if (!res.ok) {
          setLoadError(true);
          setListReady(true);
          return;
        }
        const data = (await res.json()) as { items?: Ticket[] };
        if (Array.isArray(data.items)) {
          setTickets(data.items);
        } else {
          setLoadError(true);
        }
        setListReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setLoadError(true);
          setListReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function refreshTickets() {
    // A reply can reopen a resolved ticket, so pick up the new status.
    void fetch("/api/support-tickets", { cache: "no-store" })
      .then(res => (res.ok ? res.json() : null))
      .then((data: { items?: Ticket[] } | null) => { if (Array.isArray(data?.items)) setTickets(data.items); })
      .catch(() => {});
  }

  function handleCreated(ticket: Ticket) {
    setTickets((prev) => [ticket, ...prev]);
    setFilter("All");
  }

  const filtered = tickets.filter((t) => {
    const matchFilter = filter === "All" || t.status === filter;
    const matchSearch = t.title.toLowerCase().includes(search.toLowerCase()) ||
                        t.id.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  return (
    <>
      <div className="ph">
        <div>
          <h1>My Tickets</h1>
          <p>Track and manage your support requests</p>
        </div>
        <div className="actions">
          <button type="button" className="btn primary" onClick={() => setTicketOpen(true)}>
            <HvIcon name="plus" />New Ticket
          </button>
        </div>
      </div>

      <section className="card flush">
        <div className="toolbar">
          <div className="in-ico" style={{ flex: "1 1 260px", minWidth: 0 }}>
            <HvIcon name="search" />
            <input className="input" style={{ width: "100%" }}
              type="text" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tickets..."
            />
          </div>
          <HvTabs
            label="Ticket status"
            items={FILTERS.map((f) => [f, f] as const)}
            value={filter}
            onChange={setFilter}
          />
        </div>

        <div style={{ padding: "0 20px 20px" }}>
          {!listReady ? (
            <div className="empty"><HvIcon name="clock" />Loading tickets…</div>
          ) : filtered.length === 0 ? (
            <div className="empty"><HvIcon name="inbox" />{loadError ? "Your tickets could not be loaded. Please refresh the page." : "No tickets found."}</div>
          ) : (
            filtered.map((t, i) => (
              <article key={`${t.id}-${i}`} className={kit.item}>
                <div className={kit.itemHead}>
                  <b>{t.id}</b>
                  <span className={`chip ${STATUS_STYLE[t.status]} dot`}>{t.status}</span>
                  <span className={`chip ${PRIORITY_STYLE[t.priority]}`}>{t.priority}</span>
                  <span className={kit.right} style={{ display: "flex", gap: 12, fontSize: 11.5, color: "var(--muted)" }}>
                    <span>Created: {t.createdOn}</span>
                    <b className={kit.num} style={{ color: TIME_COLOR(t.timeLeft), fontSize: 11.5 }}>{t.timeLeft}</b>
                  </span>
                </div>
                <h3 style={{ marginTop: 10, fontSize: 14, fontWeight: 700 }}>{t.title}</h3>
                <p className={kit.itemText} style={{ display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{t.description}</p>
                <div style={{ marginTop: 10, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span className="tag">{t.category}</span>
                  <button type="button" className="btn sm" onClick={() => setThreadOpen(threadOpen === t.rowId ? null : t.rowId)}
                    aria-expanded={threadOpen === t.rowId}>
                    <HvIcon name="msg" />{threadOpen === t.rowId ? "Hide conversation" : "Conversation"}
                  </button>
                </div>
                {threadOpen === t.rowId && (
                  <div style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
                    <TicketConversation ticketId={t.rowId} closed={t.status === "Closed"} onPosted={refreshTickets} />
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      </section>

      {ticketOpen && (
        <CreateTicketModal
          onClose={closeTicket}
          onCreated={handleCreated}
        />
      )}
    </>
  );
}

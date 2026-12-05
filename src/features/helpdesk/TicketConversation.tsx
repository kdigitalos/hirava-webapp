"use client";

import { useEffect, useState } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

type Message = { id: string; author: string; body: string; internal: boolean; createdAt: string };

/** Replies on a helpdesk ticket (prototype `.msg` / `.msg.note`, new screens/ask-me.html; needs an
 *  enclosing `.hv[data-page="ask-me"]`). The helpdesk team can also leave internal notes the employee never sees. */
export function TicketConversation({ ticketId, team = false, closed = false, onPosted }: {
  ticketId: string;
  team?: boolean;
  closed?: boolean;
  onPosted?: () => void;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [draft, setDraft] = useState("");
  const [internal, setInternal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [reloads, setReloads] = useState(0);

  useEffect(() => {
    let active = true;
    fetch(`/api/support-tickets/${encodeURIComponent(ticketId)}/messages`, { cache: "no-store" })
      .then(async res => ({ ok: res.ok, body: await res.json().catch(() => null) }))
      .then(({ ok, body }) => {
        if (!active) return;
        if (!ok) setError(body?.error ?? body?.detail ?? "The conversation could not be loaded.");
        setMessages(ok ? body.items ?? [] : []);
      })
      .catch(() => { if (active) { setError("The conversation could not be loaded."); setMessages([]); } });
    return () => { active = false; };
  }, [ticketId, reloads]);

  async function send() {
    if (!draft.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/support-tickets/${encodeURIComponent(ticketId)}/messages`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body: draft.trim(), internal }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error ?? body?.detail ?? `Could not send (${res.status})`);
      setDraft("");
      setInternal(false);
      setReloads(n => n + 1);
      onPosted?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {messages === null ? (
        <div className="empty"><HvIcon name="clock" />Loading conversation…</div>
      ) : !messages.length ? (
        <div className="empty"><HvIcon name="msg" />No replies yet.</div>
      ) : (
        <div>
          {messages.map(message => (
            <div key={message.id} className={message.internal ? "msg note" : "msg"}>
              <small>
                <b>{message.author}</b>
                {" · "}{new Date(message.createdAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                {message.internal && <span className="chip amber">Internal note</span>}
              </small>
              <div style={{ whiteSpace: "pre-wrap" }}>{message.body}</div>
            </div>
          ))}
        </div>
      )}
      {closed ? (
        <div className="empty"><HvIcon name="lock" />This ticket is closed. Raise a new ticket if you need more help.</div>
      ) : (
        <>
          <div className="f">
            <textarea value={draft} onChange={e => setDraft(e.target.value)} rows={3} maxLength={20000}
              placeholder={team ? "Reply to the employee, or add an internal note" : "Write a reply to the helpdesk"}
              aria-label="Reply" />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
            {team ? (
              <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5 }}>
                <input type="checkbox" className="chk" checked={internal} onChange={e => setInternal(e.target.checked)} />
                Internal note (not shown to the employee)
              </label>
            ) : <span />}
            <button type="button" className="btn sm primary" disabled={busy || !draft.trim()} onClick={() => void send()}>
              <HvIcon name="send" />{busy ? "Sending…" : internal ? "Add note" : "Send reply"}
            </button>
          </div>
        </>
      )}
      {error && <div className="info red" role="alert"><HvIcon name="alert" />{error}</div>}
    </div>
  );
}

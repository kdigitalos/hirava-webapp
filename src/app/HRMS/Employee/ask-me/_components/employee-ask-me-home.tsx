"use client";

// Employee Help Desk home - prototype new screens/ask-me.html language: ph, kpis strip, then a pair of cards
// (recent tickets as `.li` rows with chips, popular articles) of similar height.
import Link from "next/link";
import { useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";
import { CountUp } from "@/features/hv/primitives";
import type { AskMeAdminTicketRow } from "@/types/ask-me-ticket-ui";

import { PriorityChip, StatusChip } from "@/app/Admin/AskMe/_components/ask-me-chips";

type PopularArticle = { id: string; title: string; views: number };

// ── Home ──────────────────────────────────────────────────────────────────────

export function EmployeeAskMeHome() {
  const [popular, setPopular] = useState<PopularArticle[] | null>(null);
  const [myTickets, setMyTickets] = useState<AskMeAdminTicketRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    // Most-read articles from this company's own knowledge base; nothing is shown until HR publishes some.
    void fetch("/api/ask-me/knowledge-base?limit=200", { cache: "no-store" })
      .then(res => (res.ok ? res.json() : { articles: [] }) as Promise<{ articles?: PopularArticle[] }>)
      .then(data => {
        if (cancelled) return;
        setPopular([...(data.articles ?? [])].sort((a, b) => (b.views ?? 0) - (a.views ?? 0)).slice(0, 3));
      })
      .catch(() => { if (!cancelled) setPopular([]); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/ask-me/tickets?scope=mine");
        if (cancelled) return;
        if (!res.ok) {
          setMyTickets([]);
          return;
        }
        const data = (await res.json()) as { tickets: AskMeAdminTicketRow[] };
        setMyTickets(data.tickets);
      } catch {
        if (!cancelled) setMyTickets([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const list = myTickets ?? [];
  const openCount = list.filter((t) => t.status !== "Resolved" && t.status !== "Closed").length;
  const totalCount = list.length;
  const resolvedCount = list.filter((t) => t.status === "Resolved").length;

  const STATS = [
    { label: "Opening Tickets", value: openCount, icon: "target", tone: "ic-red" },
    { label: "Total Tickets", value: totalCount, icon: "trend", tone: "ic-green" },
    { label: "Resolved", value: resolvedCount, icon: "msg", tone: "ic-amber" },
  ];

  return (
    <>
      <div className="ph">
        <div>
          <h1>Welcome back</h1>
          <p>Need help? create a ticket or browse our knowledge base</p>
        </div>
      </div>

      <div className="kpis">
        {STATS.map((s) => (
          <div key={s.label} className="card kpi lift">
            <div className="k-top"><span className={`k-ico ${s.tone}`}><HvIcon name={s.icon} /></span>{s.label}</div>
            <div className="k-val"><CountUp value={s.value} /></div>
          </div>
        ))}
      </div>

      <div className="grid g12">
        <section className="card s7">
          <div className="ch">
            <span className="sq"><HvIcon name="cal" /></span>
            <h3>My Recent Tickets</h3>
            <div className="r"><Link href="/Employee/ask-me/tickets" className="more">View all</Link></div>
          </div>
          {myTickets === null ? (
            <div className="empty"><HvIcon name="clock" />Loading your tickets…</div>
          ) : list.length === 0 ? (
            <div className="empty">
              <HvIcon name="inbox" />You have no tickets yet.
              <Link href="/HRMS/Employee/ask-me/tickets?create=1" className="more" style={{ marginLeft: "auto" }}>
                Create a ticket
              </Link>
            </div>
          ) : (
            <div className="list">
              {list.slice(0, 3).map((t) => (
                <div key={t.rowId} className="li">
                  <span className="sq"><HvIcon name="inbox" /></span>
                  <div className="t">
                    <b>{t.subject}</b>
                    <small>{t.ticketNumber} · {t.category}</small>
                  </div>
                  <StatusChip value={t.status} />
                  <PriorityChip value={t.priority} />
                  <span className="m">{t.createdDate}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card s5">
          <div className="ch">
            <span className="sq"><HvIcon name="help" /></span>
            <h3>Popular Articles</h3>
          </div>
          {popular === null ? (
            <div className="empty"><HvIcon name="clock" />Loading articles…</div>
          ) : popular.length === 0 ? (
            <div className="empty"><HvIcon name="file" />No help articles yet. HR can publish them in the knowledge base.</div>
          ) : (
            <div className="list">
              {popular.map((a) => (
                <Link key={a.id} href="/Employee/ask-me/knowledge-base" className="li">
                  <span className="sq"><HvIcon name="file" /></span>
                  <div className="t">
                    <b>{a.title}</b>
                    <small>{a.views} Views</small>
                  </div>
                  <HvIcon name="chev" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}

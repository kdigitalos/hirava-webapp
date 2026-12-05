"use client";

// Employee Ask Me section bar, styled as the prototype `.subnav` with sliding ink (new screens/ask-me.html),
// with the "Create new Ticket" action on the right when on the Help Desk home.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

const TABS = [
  { href: "/Employee/ask-me", label: "Help Desk home", match: (p: string) => p === "/Employee/ask-me" || p === "/Employee/ask-me/dashboard" },
  { href: "/Employee/ask-me/tickets", label: "My Tickets", match: (p: string) => p.startsWith("/Employee/ask-me/tickets") },
  { href: "/Employee/ask-me/knowledge-base", label: "FAQ'S", match: (p: string) => p.startsWith("/Employee/ask-me/knowledge-base") },
] as const;

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function EmployeeAskMeTopBar() {
  const pathname = usePathname() ?? "";
  const showCreateTicket = TABS[0].match(pathname);
  const box = useRef<HTMLElement | null>(null);
  const ink = useRef<HTMLSpanElement | null>(null);

  // Sliding ink under the active link (same behaviour as the admin `.subnav`).
  useIso(() => {
    const host = box.current, bar = ink.current;
    if (!host || !bar) return;
    const move = () => {
      const on = host.querySelector<HTMLElement>(":scope > .on");
      if (!on) { bar.style.opacity = "0"; return; }
      bar.style.opacity = "1";
      bar.style.left = `${on.offsetLeft}px`;
      bar.style.top = `${on.offsetTop}px`;
      bar.style.width = `${on.offsetWidth}px`;
      bar.style.height = `${on.offsetHeight}px`;
    };
    move();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(move);
    ro.observe(host);
    return () => ro.disconnect();
  }, [pathname]);

  return (
    <header style={{ position: "sticky", top: 0, zIndex: 20, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
      <nav ref={(el) => { box.current = el; }} className="subnav" aria-label="Ask Me sections" style={{ flex: "1 1 320px" }}>
        <span ref={ink} className="ink" aria-hidden />
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link key={tab.href} href={tab.href} className={active ? "on" : undefined} aria-current={active ? "page" : undefined}>
              {tab.label}
            </Link>
          );
        })}
      </nav>
      {showCreateTicket && (
        <Link href="/Employee/ask-me/tickets" className="btn primary">
          <HvIcon name="plus" />
          Create new Ticket
        </Link>
      )}
    </header>
  );
}

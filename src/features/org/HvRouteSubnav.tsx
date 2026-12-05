"use client";

// Route sub-navigation styled like the prototype's `.subnav` (new screens/organization.html, ask-me.html,
// self-service.html) with the sliding white ink. Same matching rules as features/workspace/ModuleNavigation,
// and an item may pass its own `active` flag (Employee Self Service needs custom matching).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";

type Item = { href: string; label: string; description?: string; active?: boolean };

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const normalize = (path: string) => path.replace(/^\/HRMS(?=\/|$)/i, "").replace(/\/$/, "").toLowerCase();

export function HvRouteSubnav({ title, items }: { title: string; items: readonly Item[] }) {
  const pathname = normalize(usePathname() ?? "");
  const box = useRef<HTMLElement | null>(null);
  const ink = useRef<HTMLSpanElement | null>(null);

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
  }, [pathname, items.length]);

  return (
    <nav ref={(el) => { box.current = el; }} className="subnav" aria-label={title}>
      <span ref={ink} className="ink" aria-hidden />
      {items.map((item) => {
        const target = normalize(item.href);
        const active = item.active ?? (pathname === target || pathname.startsWith(`${target}/`));
        const href = item.href.startsWith("/HRMS") ? item.href : `/HRMS${item.href}`;
        return <Link key={item.href} href={href} title={item.description} className={active ? "on" : undefined} aria-current={active ? "page" : undefined}>{item.label}</Link>;
      })}
    </nav>
  );
}

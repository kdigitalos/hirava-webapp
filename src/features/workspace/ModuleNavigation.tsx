"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; description?: string; active?: boolean };
const normalize = (path: string) => path.replace(/^\/HRMS(?=\/|$)/i, "").replace(/\/$/, "").toLowerCase();

/** Real module destinations, shared by every HRMS workspace. */
export function ModuleNavigation({ title, items }: { title: string; items: readonly Item[] }) {
  const pathname = normalize(usePathname());
  return <div className="module-navigation">
    <p className="module-navigation-label">{title}</p>
    <nav aria-label={title}>{items.map(item => {
      const target = normalize(item.href);
      const active = item.active ?? (pathname === target || pathname.startsWith(`${target}/`));
      const href = item.href.startsWith("/HRMS") ? item.href : `/HRMS${item.href}`;
      return <Link key={item.href} href={href} title={item.description} aria-current={active ? "page" : undefined}>{item.label}</Link>;
    })}</nav>
  </div>;
}

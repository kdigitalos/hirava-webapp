"use client";

// Small pieces of the approved prototype (new screens/onboarding.html) shared by the Onboarding screens.
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CSSProperties, ReactNode } from "react";
import { createPortal } from "react-dom";

import css from "./onboarding.module.css";
import { useGrow } from "@/features/hv/primitives";

/** Prototype progress track (`.track > i`) that grows from 0 after mount. */
export function Track({ value, style }: { value: number; style?: CSSProperties }) {
  const w = useGrow(Math.min(100, Math.max(0, value)));
  return (
    <div className="track" style={style}>
      <i style={{ width: `${w}%` }} />
    </div>
  );
}

/** Status text -> prototype chip colour. */
export function chipTone(status: string): string {
  const s = status.toLowerCase();
  if (["active", "completed", "complete", "done", "approved", "published", "ready"].some((k) => s.includes(k))) return "chip green";
  if (["reject", "risk", "overdue", "failed", "inactive", "cancel"].some((k) => s.includes(k))) return "chip red";
  if (["pending", "clearance", "waiting", "draft"].some((k) => s.includes(k))) return "chip amber";
  if (["progress", "scheduled", "upcoming"].some((k) => s.includes(k))) return "chip blue";
  if (["not started", "archived", "closed"].some((k) => s.includes(k))) return "chip grey";
  return "chip";
}

function pageWindow(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(pageCount - 1, page + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < pageCount - 1) pages.push("ellipsis");
  pages.push(pageCount);
  return pages;
}

/** Prototype `.pager` footer; same text and controls as the shared ShellTablePagination. */
export function Pager({
  page,
  pageCount,
  total,
  rangeStart,
  rangeEnd,
  onPageChange,
  itemLabel = "row",
}: {
  page: number;
  pageCount: number;
  total: number;
  rangeStart: number;
  rangeEnd: number;
  onPageChange: (page: number) => void;
  itemLabel?: string;
}) {
  if (total === 0) return null;
  const noun = total === 1 ? itemLabel : `${itemLabel}s`;
  return (
    <div className="pager">
      <span>
        Showing <b>{rangeStart}</b>–<b>{rangeEnd}</b> of <b>{total}</b> {noun}
      </span>
      {pageCount > 1 ? (
        <nav className="pg" aria-label="Pagination">
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">Prev</button>
          {pageWindow(page, pageCount).map((p, i) =>
            p === "ellipsis" ? (
              <span key={`gap-${i}`} style={{ padding: "0 4px", alignSelf: "center" }}>…</span>
            ) : (
              <button key={p} type="button" className={p === page ? "on" : ""} onClick={() => onPageChange(p)} aria-current={p === page ? "page" : undefined}>
                {p}
              </button>
            ),
          )}
          <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">Next</button>
        </nav>
      ) : null}
    </div>
  );
}

/** Groups / Candidates / Template pill tabs used on the list pages (was an underline tab row). */
export function SectionTabs({ pathname, tabs }: { pathname: string; tabs: readonly { href: string; label: string }[] }) {
  return (
    <nav className={`tabs ${css.linkTabs}`} aria-label="Onboarding data views">
      {tabs.map((tab) => {
        const on = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link key={tab.href} href={tab.href} className={on ? css.on : undefined} aria-current={on ? "page" : undefined}>
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Renders pop-ups on document.body inside a `.hv` scope so the prototype modal/drawer rules apply
 *  (and no transformed/opacity-faded ancestor such as a table row can clip them). */
export function HvPortal({ children }: { children: ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(<div className="hv" data-page="onboarding">{children}</div>, document.body);
}

/** URL-driven `.pager` (`?page=`), same behaviour as the shared ShellTableUrlPagination. */
export function UrlPager({ total, pageSize = 10, itemLabel = "row", pageParam = "page" }: {
  total: number;
  pageSize?: number;
  itemLabel?: string;
  pageParam?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const raw = Number.parseInt(searchParams.get(pageParam) ?? "1", 10);
  const page = Math.min(Math.max(1, Number.isNaN(raw) ? 1 : raw), pageCount);
  const start = (page - 1) * pageSize;

  function goTo(next: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (next <= 1) params.delete(pageParam);
    else params.set(pageParam, String(next));
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  return (
    <Pager
      page={page}
      pageCount={pageCount}
      total={total}
      rangeStart={total === 0 ? 0 : start + 1}
      rangeEnd={Math.min(start + pageSize, total)}
      onPageChange={goTo}
      itemLabel={itemLabel}
    />
  );
}

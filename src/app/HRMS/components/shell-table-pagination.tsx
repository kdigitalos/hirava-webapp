"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { cn } from "@/lib/utils/cn";

const PAGER_BTN =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-slate-200 px-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

const PAGER_BTN_ACTIVE =
  "border-indigo-500 bg-indigo-500 text-white hover:bg-indigo-500";

/** Compact page list with ellipses: 1 … 4 5 [6] 7 8 … 20 */
function pageWindow(page: number, pageCount: number): (number | "ellipsis")[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(pageCount - 1, page + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < pageCount - 1) pages.push("ellipsis");
  pages.push(pageCount);
  return pages;
}

export type UsePaginationResult<T> = {
  page: number;
  setPage: (p: number) => void;
  pageCount: number;
  pageSize: number;
  total: number;
  rangeStart: number;
  rangeEnd: number;
  pageItems: T[];
};

/**
 * Client-side pagination over an in-memory array. Pass a `resetKey` (e.g. the
 * active filter/search values) so the page snaps back to 1 whenever the list
 * the user is looking at changes.
 */
export function usePagination<T>(
  items: T[],
  pageSize = 10,
  resetKey?: string,
): UsePaginationResult<T> {
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [resetKey]);

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  const pageItems = useMemo(
    () => items.slice(start, start + pageSize),
    [items, start, pageSize],
  );

  return {
    page: current,
    setPage,
    pageCount,
    pageSize,
    total: items.length,
    rangeStart: items.length === 0 ? 0 : start + 1,
    rangeEnd: Math.min(start + pageSize, items.length),
    pageItems,
  };
}

export type ShellTablePaginationProps = {
  page: number;
  pageCount: number;
  total: number;
  rangeStart: number;
  rangeEnd: number;
  onPageChange: (page: number) => void;
  /** Singular noun for the count label, e.g. "candidate" → "candidates". */
  itemLabel?: string;
  className?: string;
};

/** Presentational pager: "Showing 1–10 of 42 rows" + Prev / numbers / Next. */
export function ShellTablePagination({
  page,
  pageCount,
  total,
  rangeStart,
  rangeEnd,
  onPageChange,
  itemLabel = "row",
  className,
}: ShellTablePaginationProps) {
  if (total === 0) return null;
  const noun = total === 1 ? itemLabel : `${itemLabel}s`;
  const pages = pageWindow(page, pageCount);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-xs text-slate-500">
        Showing <span className="font-medium text-slate-700">{rangeStart}</span>
        {"–"}
        <span className="font-medium text-slate-700">{rangeEnd}</span> of{" "}
        <span className="font-medium text-slate-700">{total}</span> {noun}
      </p>
      {pageCount > 1 ? (
        <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
          <button data-ui="button"
            type="button"
            className={PAGER_BTN}
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
          >
            Prev
          </button>
          {pages.map((p, i) =>
            p === "ellipsis" ? (
              <span key={`gap-${i}`} className="px-1 text-slate-400">
                {"…"}
              </span>
            ) : (
              <button data-ui="button"
                key={p}
                type="button"
                className={cn(PAGER_BTN, p === page && PAGER_BTN_ACTIVE)}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </button>
            ),
          )}
          <button data-ui="button"
            type="button"
            className={PAGER_BTN}
            onClick={() => onPageChange(page + 1)}
            disabled={page >= pageCount}
            aria-label="Next page"
          >
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}

/**
 * URL-driven pager for server-rendered tables: keeps the page in a `?page=`
 * search param (preserving existing filters) so the server component can slice
 * its rows. The server should read the same param and clamp it the same way.
 */
export function ShellTableUrlPagination({
  total,
  pageSize = 10,
  itemLabel = "row",
  pageParam = "page",
  className,
}: {
  total: number;
  pageSize?: number;
  itemLabel?: string;
  pageParam?: string;
  className?: string;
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
    <ShellTablePagination
      page={page}
      pageCount={pageCount}
      total={total}
      rangeStart={total === 0 ? 0 : start + 1}
      rangeEnd={Math.min(start + pageSize, total)}
      onPageChange={goTo}
      itemLabel={itemLabel}
      className={className}
    />
  );
}

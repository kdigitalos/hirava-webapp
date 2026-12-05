"use client";

// Prototype pager (.pager / .pg in new screens/assets/hv.css) for the Exit Management tables.
// Same text and behaviour as ShellTablePagination: "Showing 1–10 of 42 rows" + Prev / numbers / Next.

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

export function HvPager({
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
      <span>Showing <b>{rangeStart}</b>–<b>{rangeEnd}</b> of <b>{total}</b> {noun}</span>
      {pageCount > 1 ? (
        <nav className="pg" aria-label="Pagination">
          <button type="button" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">Prev</button>
          {pageWindow(page, pageCount).map((p, i) =>
            p === "ellipsis" ? (
              <span key={`gap-${i}`} style={{ padding: "0 4px", alignSelf: "center" }}>…</span>
            ) : (
              <button key={p} type="button" className={p === page ? "on" : ""} onClick={() => onPageChange(p)} aria-current={p === page ? "page" : undefined}>{p}</button>
            ),
          )}
          <button type="button" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">Next</button>
        </nav>
      ) : null}
    </div>
  );
}

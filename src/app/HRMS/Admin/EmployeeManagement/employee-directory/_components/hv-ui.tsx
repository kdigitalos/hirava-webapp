"use client";

// Shared prototype pieces (new screens/employees.html) for the Employee Directory,
// Document Repository and Self-Service Requests screens: dialog shell, field label,
// pager, filter dropdown and photo avatar. Styling comes from src/styles/hv.css.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { HvIcon } from "@/features/hv/HvIcon";
import { avatarInitials } from "@/lib/initials";
import { cn } from "@/lib/utils/cn";

import u from "./hv-ui.module.css";

/** Portal dialog in the prototype style: `.scrim` + `.modal` (centred) or `.drawer` (right). */
export function HvDialog({
  kind = "modal",
  page = "employees",
  labelledBy,
  label,
  onClose,
  width,
  children,
}: {
  kind?: "modal" | "drawer";
  page?: string;
  labelledBy?: string;
  label?: string;
  onClose: () => void;
  width?: number;
  children: ReactNode;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const f = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(f);
  }, []);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="hv" data-page={page}>
      <div className={cn("scrim", shown && "open")} onClick={onClose} role="presentation" />
      <div
        className={cn(kind, shown && "open")}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-label={label}
        style={width ? { width: `min(${width}px, calc(100vw - 24px))` } : undefined}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** Dialog header row: icon square, title/subtitle and the close button. */
export function DialogHead({
  icon,
  lead,
  title,
  titleId,
  sub,
  onClose,
}: {
  icon?: string;
  lead?: ReactNode;
  title: ReactNode;
  titleId?: string;
  sub?: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="dh">
      {lead ?? (icon ? <span className="sq" aria-hidden><HvIcon name={icon} /></span> : null)}
      <div style={{ minWidth: 0 }}>
        <h3 id={titleId}>{title}</h3>
        {sub ? <p>{sub}</p> : null}
      </div>
      <button type="button" className="ibtn x" onClick={onClose} aria-label="Close">
        <HvIcon name="x" />
      </button>
    </div>
  );
}

/** `.f` form field whose wrapper is a <label>, so the caption focuses the control. */
export function Field({
  label,
  required,
  optional,
  full,
  className,
  children,
}: {
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  full?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("f", full && "full", className)}>
      <span className={u.lbl}>
        {label}
        {required ? <i aria-hidden> *</i> : null}
        {optional ? <span className={u.opt}>(optional)</span> : null}
      </span>
      {children}
    </label>
  );
}

function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);
  const pages: (number | "gap")[] = [1];
  const left = Math.max(2, page - 1);
  const right = Math.min(pageCount - 1, page + 1);
  if (left > 2) pages.push("gap");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < pageCount - 1) pages.push("gap");
  pages.push(pageCount);
  return pages;
}

/** Prototype `.pager`: "Showing 1–10 of 42 rows" + Prev / pages / Next. Same behaviour as ShellTablePagination. */
export function HvPager({
  page,
  pageCount,
  total,
  rangeStart,
  rangeEnd,
  onPageChange,
  itemLabel = "row",
  style,
}: {
  page: number;
  pageCount: number;
  total: number;
  rangeStart: number;
  rangeEnd: number;
  onPageChange: (p: number) => void;
  itemLabel?: string;
  style?: React.CSSProperties;
}) {
  if (total === 0) return null;
  const noun = total === 1 ? itemLabel : `${itemLabel}s`;
  return (
    <div className="pager" style={style}>
      <span>
        Showing <b>{rangeStart}</b>–<b>{rangeEnd}</b> of <b>{total}</b> {noun}
      </span>
      {pageCount > 1 ? (
        <nav className="pg" aria-label="Pagination">
          <button type="button" className={u.pgBtn} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
            Prev
          </button>
          {pageWindow(page, pageCount).map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className={u.pgGap}>…</span>
            ) : (
              <button
                key={p}
                type="button"
                className={p === page ? "on" : undefined}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? "page" : undefined}
              >
                {p}
              </button>
            ),
          )}
          <button type="button" className={u.pgBtn} onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">
            Next
          </button>
        </nav>
      ) : null}
    </div>
  );
}

/** Toolbar filter: a `.input`-styled button that opens a listbox of options. */
export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  allValue,
  allLabel,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  allValue: string;
  allLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (!wrapperRef.current) return;
      if (!wrapperRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const isAll = value === allValue;

  return (
    <div className={u.dd} ref={wrapperRef}>
      <button
        type="button"
        className={cn("input", u.ddBtn)}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        <span className={isAll ? undefined : u.ddOn}>{isAll ? label : value}</span>
        <HvIcon name="down" />
      </button>
      {open && (
        <div role="listbox" className={u.ddMenu}>
          <button
            type="button"
            role="option"
            aria-selected={isAll}
            onClick={() => {
              onChange(allValue);
              setOpen(false);
            }}
          >
            {allLabel}
          </button>
          {options.map((o) => (
            <button
              key={o}
              type="button"
              role="option"
              aria-selected={value === o}
              onClick={() => {
                onChange(o);
                setOpen(false);
              }}
            >
              {o}
            </button>
          ))}
          {options.length === 0 && <p>No options available.</p>}
        </div>
      )}
    </div>
  );
}

const TONES = ["", "av2", "av3", "av4", "av5"];

/** Prototype initials avatar with the uploaded photo on top when it loads. */
export function PhotoAvatar({
  name,
  initials,
  photo,
  size = "sm",
  seed,
}: {
  name: string;
  initials: string;
  photo?: string | null;
  size?: "xs" | "sm" | "" | "lg";
  seed?: string;
}) {
  const [failed, setFailed] = useState(false);
  let hash = 0;
  for (const ch of seed ?? name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <span className={cn("avatar", size, TONES[hash % TONES.length], u.photo)} aria-label={name}>
      <span aria-hidden>{avatarInitials(name, initials)}</span>
      {photo && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" onError={() => setFailed(true)} />
      ) : null}
    </span>
  );
}

export const fileInputClass = u.fileInput;
export const toggleOnClass = u.toggleOn;
export const tabOnClass = u.tabOn;
export const dotClass = { base: u.dot, green: u.dotGreen, orange: u.dotOrange, blue: u.dotBlue };
export const rowClass = { click: u.rowClick, selected: u.rowSel };
export const sqSmClass = u.sqSm;

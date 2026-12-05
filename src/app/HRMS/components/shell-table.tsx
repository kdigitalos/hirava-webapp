import type {
  HTMLAttributes,
  ReactNode,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from "react";

import { cn } from "@/lib/utils/cn";

export type ShellTableSectionProps = HTMLAttributes<HTMLElement> & {
  /** Optional header row above the scroll area (title, filters, etc.). */
  header?: ReactNode;
  /** Shown below the scroll area. */
  footer?: ReactNode;
};

/**
 * Card-style wrapper for responsive tables: border, radius, horizontal scroll.
 */
export function ShellTableSection({
  className,
  header,
  footer,
  children,
  ...props
}: ShellTableSectionProps) {
  return (
    <section data-ui="surface"
      className={cn(
        "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm",
        className,
      )}
      {...props}
    >
      {header != null ? (
        <div className="border-b border-slate-100 px-6 py-4">{header}</div>
      ) : null}
      <div className="overflow-x-auto">{children}</div>
      {footer != null ? (
        <div className="border-t border-slate-100 px-6 py-3">{footer}</div>
      ) : null}
    </section>
  );
}

export type ShellTableProps = TableHTMLAttributes<HTMLTableElement> & {
  /** Sets `minWidth` on the table for horizontal scroll (px). */
  minWidth?: number;
};

const tableBase =
  "w-full border-collapse text-left text-sm";

export function ShellTable({
  className,
  minWidth,
  style,
  ...props
}: ShellTableProps) {
  return (
    <table data-ui="table"
      className={cn(tableBase, className)}
      style={{
        ...style,
        ...(minWidth != null ? { minWidth: `${minWidth}px` } : {}),
      }}
      {...props}
    />
  );
}

/** Solid header row (themeable indigo accent) — pass `<th>` cells as children. */
export function ShellTableHeadRow({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn("bg-slate-50 text-slate-500", className)}
      {...props}
    >
      {children}
    </tr>
  );
}

/** Soft gradient header (asset / policy style). */
export function ShellTableHeadRowSoft({
  className,
  children,
  ...props
}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        "bg-slate-50 text-slate-500",
        className,
      )}
      {...props}
    >
      {children}
    </tr>
  );
}

/** Default `<th>` padding for shell tables. */
const thDensity = {
  comfortable: "px-6 py-3",
  compact: "px-4 py-3",
} as const;

const thTone = {
  /** Primary header row (column labels). */
  label: "text-xs font-semibold uppercase tracking-wider",
  /** Softer inventory-style header (sentence case). */
  data: "text-sm font-semibold normal-case",
} as const;

export function ShellTableTh({
  className,
  children,
  density = "comfortable",
  tone = "label",
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & {
  density?: keyof typeof thDensity;
  /** @default "label" */
  tone?: keyof typeof thTone;
}) {
  return (
    <th
      className={cn(
        "whitespace-nowrap",
        thDensity[density],
        thTone[tone],
        className,
      )}
      {...props}
    >
      {children}
    </th>
  );
}

const tdDensity = {
  comfortable: "px-6 py-4",
  compact: "px-4 py-3",
} as const;

/** Default `<td>` padding for shell tables. */
export function ShellTableTd({
  className,
  children,
  density = "comfortable",
  ...props
}: TdHTMLAttributes<HTMLTableCellElement> & {
  /** @default "comfortable" */
  density?: keyof typeof tdDensity;
}) {
  return (
    <td className={cn(tdDensity[density], className)} {...props}>
      {children}
    </td>
  );
}

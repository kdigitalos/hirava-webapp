import type { HTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const paddingMap = {
  none: "",
  sm: "p-4",
  md: "p-5",
  lg: "p-6",
} as const;

const variantMap = {
  default: "rounded-xl border border-slate-200 bg-white shadow-sm",
  muted: "rounded-xl border border-slate-200 bg-slate-50/90 shadow-sm",
  plain: "rounded-xl border border-slate-200 bg-white",
} as const;

export type ShellCardProps = HTMLAttributes<HTMLDivElement> & {
  /** @default "default" */
  variant?: keyof typeof variantMap;
  /** @default "sm" */
  padding?: keyof typeof paddingMap;
};

/**
 * Default surface for stats, panels, and content blocks (matches HRMS card styling).
 */
export function ShellCard({
  className,
  variant = "default",
  padding = "sm",
  ...props
}: ShellCardProps) {
  return (
    <div
      className={cn(variantMap[variant], paddingMap[padding], className)}
      {...props}
    />
  );
}

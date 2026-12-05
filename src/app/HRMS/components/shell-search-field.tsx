/*import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";

import { cn } from "@/lib/utils/cn";

const accentMap = {
  blue: "focus:border-blue-500 focus:ring-blue-500",
  indigo: "focus:border-indigo-500 focus:ring-indigo-500",
  violet: "focus:border-violet-500 focus:ring-violet-500",
} as const;

export type ShellSearchFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  /** Focus ring / border accent. @default "indigo" */
  /*accent?: keyof typeof accentMap;
};

const baseInput =
  "w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1";

/**
 * Standard project search input (`type="search"`).
 */
/*export const ShellSearchField = forwardRef<HTMLInputElement, ShellSearchFieldProps>(
  function ShellSearchField(
    { className, accent = "indigo", disabled, ...props },
    ref,
  ) {
    return (
      <input
        ref={ref}
        type="search"
        disabled={disabled}
        className={cn(
          baseInput,
          accentMap[accent],
          disabled && "cursor-not-allowed opacity-60",
          className,
        )}
        {...props}
      />
    );
  },
);*/

import { forwardRef } from "react";
import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils/cn";
import { Search } from "lucide-react";

const accentMap = {
  blue: "focus:border-blue-500 focus:ring-blue-500",
  indigo: "focus:border-indigo-500 focus:ring-indigo-500",
  violet: "focus:border-violet-500 focus:ring-violet-500",
} as const;

export type ShellSearchFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type"
> & {
  accent?: keyof typeof accentMap;
};

const baseInput =
  "w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-1";

export const ShellSearchField = forwardRef<
  HTMLInputElement,
  ShellSearchFieldProps
>(function ShellSearchField(
  { className, accent = "indigo", disabled, ...props },
  ref
) {
  return (
    <div className="relative">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

      <input data-ui="field"
        ref={ref}
        type="search"
        disabled={disabled}
        className={cn(
          baseInput,
          accentMap[accent],
          disabled && "cursor-not-allowed opacity-60",
          className
        )}
        {...props}
      />
    </div>
  );
});

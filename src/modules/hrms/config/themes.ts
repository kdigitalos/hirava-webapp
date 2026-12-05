/**
 * Admin panel colour themes.
 *
 * Each theme is a set of CSS variables defined in `globals.css` under a
 * `[data-theme="<id>"]` selector. This file only holds the metadata the
 * theme picker needs (label, description, preview swatches) and the helpers
 * used to read/validate the persisted choice.
 *
 * The active theme is applied by setting `data-theme` on `<html>` and is
 * persisted in `localStorage` under `THEME_STORAGE_KEY`.
 */

export type ThemeId =
  | "midnight"
  | "ocean"
  | "emerald"
  | "violet"
  | "sunset"
  | "graphite";

export type ThemeOption = {
  id: ThemeId;
  label: string;
  description: string;
  /** Preview colours for the picker card — must mirror the values in globals.css. */
  swatch: { chrome: string; accent: string; surface: string };
};

/** localStorage key for the persisted theme choice. */
export const THEME_STORAGE_KEY = "hirava-theme";

/** Theme used when nothing is stored — matches the `:root` values in globals.css. */
export const DEFAULT_THEME: ThemeId = "violet";

export const THEME_OPTIONS: ThemeOption[] = [
  // Redesign: themes recolour the accent family (buttons, links, chips, charts, highlights) over the light
  // workspace. Values mirror src/features/workspace/theme-palette.css (swatch.chrome = soft tint, accent = main).
  {
    id: "violet",
    label: "Violet",
    description: "The Hirava violet look. This is the default.",
    swatch: { chrome: "#ede9fe", accent: "#7c3aed", surface: "#faf9fd" },
  },
  {
    id: "midnight",
    label: "Midnight",
    description: "Deep indigo accents with a cool blue edge.",
    swatch: { chrome: "#e0e7ff", accent: "#4f46e5", surface: "#f8f9fd" },
  },
  {
    id: "ocean",
    label: "Ocean",
    description: "Calm sky-blue accents across the workspace.",
    swatch: { chrome: "#e0f2fe", accent: "#0284c7", surface: "#f3f7fb" },
  },
  {
    id: "emerald",
    label: "Emerald",
    description: "Fresh green accents with a teal edge.",
    swatch: { chrome: "#d1fae5", accent: "#059669", surface: "#f4faf7" },
  },
  {
    id: "sunset",
    label: "Sunset",
    description: "Warm rose accents with a hint of orange.",
    swatch: { chrome: "#ffe4e6", accent: "#e11d48", surface: "#fdf6f4" },
  },
  {
    id: "graphite",
    label: "Graphite",
    description: "Quiet slate accents for a neutral look.",
    swatch: { chrome: "#e2e8f0", accent: "#475569", surface: "#f6f7f9" },
  },
];

/** Narrow an unknown value (e.g. from localStorage) to a valid ThemeId. */
export function isThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === "string" &&
    THEME_OPTIONS.some((option) => option.id === value)
  );
}

/**
 * Themeable primary accent — shared by onboarding buttons, table headers, active
 * tabs. Resolves to the active theme via the remapped Tailwind indigo palette.
 */
export const ONBOARDING_BRAND = "var(--color-indigo-500)";

/** Solid primary (Bulk Import, Create, Use Template, etc.) */
export const onboardingBtnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110";

/** Themeable indigo gradient (Templates toolbar, primary card CTAs). */
export const onboardingBtnPrimaryGradient =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110";

/** Primary with flex-1 for card footers */
export const onboardingBtnPrimaryFlex =
  "inline-flex flex-1 items-center justify-center rounded-lg bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 sm:flex-none";

/** Gradient variant for template card footers. */
export const onboardingBtnPrimaryGradientFlex =
  "inline-flex flex-1 items-center justify-center rounded-lg bg-gradient-to-r from-indigo-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 sm:flex-none";

/** Outlined secondary (Import, Preview) */
export const onboardingBtnOutline =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-indigo-500 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-500 shadow-sm transition hover:bg-indigo-500/10";

export const onboardingBtnOutlineFlex =
  "inline-flex flex-1 items-center justify-center rounded-lg border border-indigo-500 bg-white px-4 py-2.5 text-sm font-semibold text-indigo-500 shadow-sm transition hover:bg-indigo-500/10 sm:flex-none";

/** Compact primary (+ Add Stage / + Add Task) */
export const onboardingBtnPrimaryXs =
  "shrink-0 rounded-lg bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:brightness-110";

export const onboardingBtnPrimarySm =
  "shrink-0 rounded-lg bg-indigo-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-110";

/** Active tab underline + text */
export const onboardingTabActive = "border-indigo-500 font-semibold text-indigo-500";

"use client";

import { THEME_OPTIONS } from "@/config/themes";

import { HeaderOverlay } from "./HeaderOverlay";
import { useHeaderPanel } from "./useHeaderPanel";
import { useTheme } from "./useTheme";

export function ThemePanel() {
  const close = useHeaderPanel((s) => s.close);
  const theme = useTheme((s) => s.theme);
  const setTheme = useTheme((s) => s.setTheme);

  return (
    <HeaderOverlay panel="theme" align="end">
      <div data-ui="dialog"
        role="dialog"
        aria-label="Theme"
        className="mt-12 w-full max-w-[520px] overflow-hidden rounded-[20px] border border-white bg-white shadow-[0_24px_60px_-12px_rgba(76,29,149,.28)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 data-ui="section-title" className="text-base font-semibold text-slate-900">Theme</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pick an accent colour. It applies across the whole workspace.
            </p>
          </div>
          <button data-ui="button"
            type="button"
            onClick={close}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <ul className="grid max-h-[min(28rem,72vh)] grid-cols-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
          {THEME_OPTIONS.map((option) => {
            const selected = option.id === theme;
            return (
              <li key={option.id}>
                <button data-ui="button"
                  type="button"
                  onClick={() => setTheme(option.id)}
                  aria-pressed={selected}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                    selected
                      ? "border-[var(--ac,#7c3aed)] bg-[var(--ac-soft,#f5f3ff)] ring-2 ring-[var(--ac-line,#ddd6fe)]"
                      : "border-[#ece9f4] hover:border-[#dcd8e8] hover:bg-[#faf9fd]"
                  }`}
                >
                  {/* Swatch preview: chrome bar over the surface, with an accent dot */}
                  <span
                    className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-black/10"
                    style={{ backgroundColor: option.swatch.surface }}
                    aria-hidden
                  >
                    <span
                      className="absolute inset-x-0 top-0 h-5"
                      style={{ backgroundColor: option.swatch.chrome }}
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 h-3.5 w-3.5 rounded-full ring-2 ring-white"
                      style={{ backgroundColor: option.swatch.accent }}
                    />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {option.label}
                      </span>
                      {selected ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--ac,#7c3aed)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                          <IconCheck />
                          Active
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                      {option.description}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>

        <div className="border-t border-slate-100 px-5 py-3">
          <p className="text-center text-xs text-slate-400">
            Your choice is saved on this device.
          </p>
        </div>
      </div>
    </HeaderOverlay>
  );
}

function IconCheck() {
  return (
    <svg
      className="h-3 w-3"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={3}
        d="M5 13l4 4L19 7"
      />
    </svg>
  );
}

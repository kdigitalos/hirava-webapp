"use client";

import Link from "next/link";

import { HeaderOverlay } from "./HeaderOverlay";
import { useHeaderPanel } from "./useHeaderPanel";

const PLACEHOLDER_THREADS: {id:string;name:string;preview:string;time:string;unread:boolean}[] = [];

export function MessagesPanel() {
  const close = useHeaderPanel((s) => s.close);

  return (
    <HeaderOverlay panel="messages" align="end">
      <div data-ui="dialog"
        role="dialog"
        aria-label="Messages"
        className="mr-2 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 data-ui="section-title" className="text-base font-semibold text-slate-900">Messages</h2>
          <button data-ui="button"
            type="button"
            onClick={close}
            className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        <p className="px-5 py-6 text-sm text-slate-500">Messages are not connected yet.</p>
        <ul className="max-h-[min(24rem,70vh)] divide-y divide-slate-100 overflow-y-auto">
          {PLACEHOLDER_THREADS.map((t) => (
            <li key={t.id}>
              <button data-ui="button"
                type="button"
                className="flex w-full gap-3 px-5 py-4 text-left transition hover:bg-slate-50"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-700">
                  {t.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-sm font-medium text-slate-900">{t.name}</span>
                    <span className="shrink-0 text-xs text-slate-400">{t.time}</span>
                  </span>
                  <span
                    className={`mt-0.5 block truncate text-sm ${
                      t.unread ? "font-medium text-slate-700" : "text-slate-500"
                    }`}
                  >
                    {t.preview}
                  </span>
                </span>
                {t.unread ? (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-indigo-500" />
                ) : null}
              </button>
            </li>
          ))}
        </ul>

        <div className="border-t border-slate-100 px-5 py-3">
          <Link
            href="/Employee/ask-me"
            onClick={close}
            className="block text-center text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            Open Ask Me
          </Link>
        </div>
      </div>
    </HeaderOverlay>
  );
}

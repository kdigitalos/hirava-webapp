"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Search } from "lucide-react";

import { useDebounce } from "@/hooks/useDebounce";
import type { SearchResult } from "@/types/search";

import { HeaderOverlay } from "@/app/components/header/HeaderOverlay";
import { useHeaderPanel } from "@/app/components/header/useHeaderPanel";

export function GlobalSearch() {
  const close = useHeaderPanel((s) => s.close);
  const active = useHeaderPanel((s) => s.active);
  const open = active === "search";

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);

  const debounced = useDebounce(query, 300);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const run = async () => {
      if (!debounced.trim()) {
        setResults([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(debounced)}`);
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    void run();
  }, [debounced, open]);

  return (
    <HeaderOverlay panel="search" align="top">
      <div data-ui="dialog"
        role="dialog"
        aria-label="Global search"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden />
          <input data-ui="field"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search employees, tickets…"
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <kbd className="hidden rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 sm:inline">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">Searching…</p>
          ) : null}

          {!loading && debounced && results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">No results found</p>
          ) : null}

          {!loading && !debounced ? (
            <p className="px-3 py-6 text-center text-sm text-slate-500">
              Type to search across the portal
            </p>
          ) : null}

          <ul>
            {results.map((r) => (
              <li key={`${r.type}-${r.id}`}>
                <Link
                  href={r.href}
                  onClick={close}
                  className="block rounded-lg px-3 py-2.5 transition hover:bg-slate-50"
                >
                  <p className="text-sm font-medium text-slate-900">{r.title}</p>
                  {r.subtitle ? (
                    <p className="text-xs text-slate-500">{r.subtitle}</p>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </HeaderOverlay>
  );
}

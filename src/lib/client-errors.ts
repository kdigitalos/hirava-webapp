/**
 * Browser-side error handling shared by the error pages and the global listener.
 *
 * After a deploy, a browser that still holds the previous version asks for script files that no longer exist
 * (ChunkLoadError). Reloading fetches the current version, so that case recovers by itself; everything else is
 * reported to the web server log so the cause is visible.
 */

const CHUNK_FAILURE = /ChunkLoadError|Loading (CSS )?chunk [\w./-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;
const RELOAD_KEY = "hirava:version-reload";

export function isChunkLoadError(error: unknown): boolean {
  const value = error as { name?: string; message?: string } | null | undefined;
  return CHUNK_FAILURE.test(`${value?.name ?? ""} ${value?.message ?? ""}`);
}

/**
 * Reload the page once to pick up the current version. Returns false when this page was already reloaded in the
 * last minute (so a genuinely missing file cannot cause a reload loop) or when session storage is unavailable.
 */
export function canReloadForCurrentVersion(): boolean {
  try {
    const last = JSON.parse(sessionStorage.getItem(RELOAD_KEY) || "null") as { path?: string; at?: number } | null;
    return !(last?.path === location.pathname && Date.now() - (last.at ?? 0) < 60_000);
  } catch {
    return false;
  }
}

/** True when an error page should show "Updating Hirava" because it is about to reload. Safe to call while rendering. */
export function willReloadFor(error: unknown): boolean {
  return typeof window !== "undefined" && isChunkLoadError(error) && canReloadForCurrentVersion();
}

export function reloadForCurrentVersion(): boolean {
  if (!canReloadForCurrentVersion()) return false;
  try {
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify({ path: location.pathname, at: Date.now() }));
  } catch {
    return false;
  }
  location.reload();
  return true;
}

/** Send a short error summary to /api/client-error (no request bodies, no query strings). Never throws. */
let reported = 0;

export function reportClientError(error: unknown, source: string, recovered = false): void {
  if (++reported > 10) return; // a broken page should not flood the log
  try {
    const value = error as { name?: string; message?: string; digest?: string; stack?: string } | null | undefined;
    const body = JSON.stringify({
      source,
      recovered,
      name: String(value?.name ?? "Error").slice(0, 80),
      message: String(value?.message ?? error ?? "").slice(0, 500),
      digest: value?.digest ? String(value.digest).slice(0, 80) : undefined,
      stack: value?.stack ? String(value.stack).split("\n").slice(0, 6).join("\n").slice(0, 1200) : undefined,
      path: location.pathname,
      version: document.documentElement.dataset.dplId || undefined,
    });
    if (!navigator.sendBeacon?.("/api/client-error", new Blob([body], { type: "application/json" }))) {
      void fetch("/api/client-error", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch {
    // Reporting must never break the page.
  }
}

/** Handle an error caught by an error page: reload for a stale version, otherwise report it. Returns true when reloading. */
export function recoverOrReport(error: unknown, source: string): boolean {
  if (isChunkLoadError(error)) {
    const reloading = reloadForCurrentVersion();
    reportClientError(error, source, reloading);
    return reloading;
  }
  reportClientError(error, source);
  return false;
}

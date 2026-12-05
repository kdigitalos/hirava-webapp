"use client";

import { useEffect } from "react";
import { isChunkLoadError, recoverOrReport } from "@/lib/client-errors";

/**
 * Catches failures that never reach an error page: a script file that fails to load during navigation or in a
 * button handler. A stale-version failure reloads the page once; other uncaught errors are reported.
 */
export function ClientErrorListener() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      // Only Hirava's own scripts: browser extensions also raise errors on the page.
      const ours = !event.filename || event.filename.startsWith(location.origin);
      if (isChunkLoadError(event.error ?? { message: event.message }) || (ours && event.error)) recoverOrReport(event.error ?? { message: event.message }, "window.error");
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      if (isChunkLoadError(event.reason)) recoverOrReport(event.reason, "unhandledrejection");
    };
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onRejection);
    return () => {
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onRejection);
    };
  }, []);
  return null;
}

"use client";
import { useEffect, useState } from "react";
import { recoverOrReport, willReloadFor } from "@/lib/client-errors";

export default function ApplicationError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [updating] = useState(() => willReloadFor(error));
  useEffect(() => { recoverOrReport(error, "app"); }, [error]);
  if (updating) {
    return <section role="status" className="mx-auto max-w-xl p-8">
      <h1 data-ui="title" className="text-xl font-semibold text-slate-900">Updating Hirava</h1>
      <p className="mt-2 text-slate-600">A newer version is available. This page will reload in a moment.</p>
    </section>;
  }
  return <section role="alert" className="mx-auto max-w-xl p-8">
    <h1 data-ui="title" className="text-xl font-semibold text-slate-900">Unable to load this page</h1>
    <p className="mt-2 text-slate-600">Please try again. If the problem continues, contact your administrator.</p>
    <button data-ui="button" data-variant="primary" className="mt-5 rounded-lg bg-indigo-600 px-4 py-2 text-white" onClick={reset}>Try again</button>
    {error.digest && <p className="mt-4 text-xs text-slate-400">Reference: {error.digest}</p>}
  </section>;
}

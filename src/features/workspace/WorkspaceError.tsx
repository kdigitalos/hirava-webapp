"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CircleAlert, RefreshCw } from "lucide-react";
import { recoverOrReport, willReloadFor } from "@/lib/client-errors";

export function WorkspaceError({ error, reset }: { error?: Error & { digest?: string }; reset: () => void }) {
  // A page from an older version reloads itself once; meanwhile show a calm "updating" message instead of an error.
  const [updating] = useState(() => willReloadFor(error));
  useEffect(() => { recoverOrReport(error, "workspace"); }, [error]);
  if (updating) {
    return <section role="status" className="mx-auto my-12 max-w-xl rounded-2xl border border-violet-100 bg-white p-8"><RefreshCw className="mb-5 animate-spin text-violet-500" size={28}/><h1 className="mb-3 text-2xl font-semibold text-slate-900">Updating Hirava</h1><p className="text-sm leading-6 text-slate-500">A newer version is available. This page will reload in a moment.</p></section>;
  }
  return <section role="alert" className="mx-auto my-12 max-w-xl rounded-2xl border border-violet-100 bg-white p-8"><CircleAlert className="mb-5 text-violet-500" size={30}/><h1 className="mb-3 text-2xl font-semibold text-slate-900">This page could not be loaded</h1><p className="mb-6 text-sm leading-6 text-slate-500">Your workspace is still available. Retry this page, or return to your applications.</p><div className="flex gap-3"><button onClick={reset} className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-3 text-sm text-white"><RefreshCw size={15}/>Try again</button><Link href="/systems" className="rounded-lg border border-slate-200 px-5 py-3 text-sm text-slate-600">Applications</Link></div>{error?.digest && <p className="mt-5 text-xs text-slate-400">Reference: {error.digest}</p>}</section>;
}

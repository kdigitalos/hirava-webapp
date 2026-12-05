export function WorkspaceLoading() {
  return <section aria-label="Loading workspace" aria-busy="true" className="rounded-2xl border border-violet-100 bg-white p-8"><p role="status" className="mb-6 text-sm text-slate-500">Loading your workspace…</p><div className="grid gap-5 sm:grid-cols-3">{[0,1,2].map(item=><div key={item} className="h-28 rounded-xl bg-violet-50 motion-safe:animate-pulse" />)}</div><div className="mt-6 h-72 rounded-xl bg-slate-50 motion-safe:animate-pulse" /></section>;
}

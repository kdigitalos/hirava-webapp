"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HeaderOverlay } from "./HeaderOverlay";
import { useHeaderPanel } from "./useHeaderPanel";
import type { NotificationItem, useNotifications } from "./useNotifications";

const reviewDestinations = new Set([
  "/HRMS/Admin/AttendanceLeave/leave-manager",
  "/HRMS/Admin/EmployeeSelfService/reimbursements-claims",
  "/HRMS/Admin/EmployeeManagement/document-repository",
]);

export function NotificationsPanel({ items, unread, loading, error, refresh, markRead }: ReturnType<typeof useNotifications>) {
  const close = useHeaderPanel(s => s.close);
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function openItem(item: NotificationItem) {
    setBusy(true);
    try {
      if (!await markRead(item)) return;
      // Only known internal destinations are navigable, including older notifications with no link.
      if (item.href && (reviewDestinations.has(item.href) || /^\/HRMS\/Employee\/(leaves-management|reimbursements-claims|payslips-docs|my-profile\?tab=Document|my-tasks\/[a-zA-Z0-9-]+)$/.test(item.href))) {
        close(); router.push(item.href);
      }
    } finally { setBusy(false); }
  }
  // Prototype language (new screens): white 20px card with the soft violet shadow, sitting just under the bell.
  return <HeaderOverlay panel="notifications" align="end" className="!bg-[#0f0a1f]/25">
    <div data-ui="dialog" role="dialog" aria-label="Notifications" aria-modal="true"
      className="mt-12 flex max-h-[min(34rem,80vh)] w-full max-w-[420px] flex-col overflow-hidden rounded-[20px] border border-white bg-white shadow-[0_24px_60px_-12px_rgba(76,29,149,.28)]"
      onMouseDown={e => e.stopPropagation()}>
      <div className="flex items-center justify-between gap-3 border-b border-[#efedf5] px-5 py-4">
        <div className="min-w-0">
          <h2 data-ui="section-title" className="text-[15px] font-bold text-[#14112b]">Notifications</h2>
          <p className="mt-0.5 text-xs text-[#8a8aa3]">{unread > 0 ? `${unread} unread` : "All caught up"}</p>
        </div>
        <button type="button" onClick={close} aria-label="Close notifications"
          className="grid h-8 w-8 place-items-center rounded-[10px] text-[#8a8aa3] transition hover:bg-[var(--ac-soft,#f4f1fe)] hover:text-[var(--ac,#7c3aed)]">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
        </button>
      </div>
      {error && <div role="alert" className="mx-4 mt-3 rounded-xl bg-[#fef2f2] px-4 py-3 text-sm text-[#b91c1c]">{error}
        <button type="button" onClick={() => void refresh()} className="ml-2 font-semibold underline">Retry</button></div>}
      {loading ? <p role="status" className="px-5 py-8 text-center text-sm text-[#8a8aa3]">Loading notifications…</p>
        : !error && items.length === 0 ? <div className="px-5 py-10 text-center">
            <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-[14px] bg-[var(--ac-soft,#f4f1fe)] text-[var(--ac,#7c3aed)]">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
            </span>
            <p className="text-sm font-semibold text-[#14112b]">You’re all caught up</p>
            <p className="mt-1 text-xs text-[#8a8aa3]">New updates will appear here.</p>
          </div> : null}
      <ul className="min-h-0 flex-1 overflow-y-auto p-2">
        {items.map(item => <li key={item.id}>
          <button type="button" disabled={busy} onClick={() => void openItem(item)}
            className={`flex w-full gap-3 rounded-[14px] px-3 py-3 text-left transition hover:bg-[#f7f5fd] disabled:opacity-60 ${item.read ? "" : "bg-[var(--ac-soft,#f4f1fe)]"}`}>
            <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.read ? "bg-[#dcd8e8]" : "bg-[var(--ac,#7c3aed)] shadow-[0_0_0_3px_#ede9fe]"}`} aria-hidden />
            <span className="min-w-0">
              <span className={`block break-words text-[13px] ${item.read ? "text-[#4b4b63]" : "font-semibold text-[#14112b]"}`}>{item.message}</span>
              <span className="mt-1 block text-[11px] text-[#8a8aa3]">
                {new Date(item.created_at).toLocaleString()} · {item.read ? "Read" : "Unread"}
              </span>
            </span>
          </button>
        </li>)}
      </ul>
      {items.length >= 50 && <p className="border-t border-[#efedf5] px-5 py-3 text-xs text-[#8a8aa3]">Showing your latest 50 notifications.</p>}
    </div>
  </HeaderOverlay>;
}

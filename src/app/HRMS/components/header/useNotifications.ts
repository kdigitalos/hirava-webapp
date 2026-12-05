"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type NotificationItem = { id: string; message: string; read: boolean; created_at: string; href: string | null };
export function useNotifications(enabled: boolean, open: boolean) {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const pending = useRef<AbortController | null>(null);
  const refresh = useCallback(async () => {
    if (!enabled) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    try {
      const response = await fetch("/api/v1/notification-inbox", { cache: "no-store", signal: controller.signal });
      if (!response.ok) throw new Error("load");
      const data = await response.json();
      if (!Array.isArray(data.items) || typeof data.unread_count !== "number") throw new Error("data");
      if (!controller.signal.aborted) {
        setItems(data.items); setUnread(data.unread_count); setError("");
      }
    } catch {
      if (!controller.signal.aborted) setError("Couldn’t load notifications. Please retry.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [enabled]);
  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    const onFocus = () => { void refresh(); };
    window.addEventListener("focus", onFocus);
    return () => { clearTimeout(initial); clearInterval(timer); window.removeEventListener("focus", onFocus); pending.current?.abort(); };
  }, [refresh, open]);
  async function markRead(item: NotificationItem) {
    if (item.read) return true;
    pending.current?.abort();
    try {
      const response = await fetch(`/api/v1/notifications/${encodeURIComponent(item.id)}/read`, { method: "POST" });
      if (!response.ok) throw new Error("read");
      setItems(current => current.map(row => row.id === item.id ? { ...row, read: true } : row));
      await refresh();
      return true;
    } catch { setError("Couldn’t mark this notification as read. Please retry."); return false; }
  }
  return { items, unread, loading, error, refresh, markRead };
}

"use client";

import { useEffect, type ReactNode } from "react";

import { useHeaderPanel, type HeaderPanel } from "./useHeaderPanel";

type HeaderOverlayProps = {
  panel: HeaderPanel;
  children: ReactNode;
  className?: string;
  align?: "center" | "top" | "end";
};

const alignClass = {
  center: "items-center justify-center p-4",
  top: "items-start justify-center pt-20 px-4",
  end: "items-start justify-end p-4 pt-16",
} as const;

export function HeaderOverlay({
  panel,
  children,
  className = "",
  align = "center",
}: HeaderOverlayProps) {
  const active = useHeaderPanel((s) => s.active);
  const close = useHeaderPanel((s) => s.close);
  const open = active === panel;

  useEffect(() => {
    if (!open) return;

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }

    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, close]);

  if (!open) return null;

  return (
    <div data-ui="overlay"
      className={`fixed inset-0 z-[60] flex bg-black/45 backdrop-blur-[2px] ${alignClass[align]} ${className}`}
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      {children}
    </div>
  );
}

"use client";

import { useEffect, type ReactNode } from "react";
import { HvIcon } from "@/features/hv/HvIcon";

/**
 * Prototype modal (scrim + .modal with .dh/.db/.df). Rendered inside the page's `.hv` wrapper so the shared styles apply.
 * Closes on Escape and on the scrim, like the dialog it replaces.
 */
export default function HvModal({ open, onClose, title, subtitle, icon = "file", width, footer, children }: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: ReactNode;
  icon?: string;
  width?: number;
  footer?: ReactNode;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <>
      <div className="scrim open" onClick={onClose} />
      <div className="modal open" role="dialog" aria-modal="true" aria-label={title} style={width ? { width: `min(${width}px, calc(100vw - 24px))` } : undefined}>
        <div className="dh">
          <span className="sq"><HvIcon name={icon} /></span>
          <div><h3>{title}</h3>{subtitle ? <p>{subtitle}</p> : null}</div>
          <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button>
        </div>
        <div className="db">{children}</div>
        {footer ? <div className="df">{footer}</div> : null}
      </div>
    </>
  );
}

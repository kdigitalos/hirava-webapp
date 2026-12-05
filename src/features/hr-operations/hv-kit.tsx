"use client";

// Small React stand-ins for the prototype's shared behaviour (new screens/assets/hv.js) used by the
// Attendance & Leave, Shifts, HR operations, Claims, Payroll, Tax, Job changes, Reviews and
// Improvement screens: sliding tab/sub-nav ink, modal/drawer with scrim, notices and empty states.
// Styling comes from src/styles/hv.css; kit.module.css only adds what hv.css lacks.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type FormEventHandler, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { HvIcon } from "@/features/hv/HvIcon";
import k from "./kit.module.css";
import { initialsOf } from "@/lib/initials";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Positions the `.ink` span under the child that has class `on` (hv.js "sliding indicator"). */
function useInk<E extends HTMLElement>(dep: unknown) {
  const box = useRef<E>(null);
  const ink = useRef<HTMLSpanElement | null>(null);
  useIso(() => {
    const host = box.current, bar = ink.current;
    if (!host || !bar) return;
    const move = () => {
      const on = host.querySelector<HTMLElement>(":scope > .on");
      if (!on) { bar.style.opacity = "0"; return; }
      bar.style.opacity = "1";
      bar.style.left = `${on.offsetLeft}px`;
      bar.style.top = `${on.offsetTop}px`;
      bar.style.width = `${on.offsetWidth}px`;
      bar.style.height = `${on.offsetHeight}px`;
    };
    move();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(move);
    ro.observe(host);
    return () => ro.disconnect();
  }, [dep]);
  return { box, ink };
}

/** Pill tabs with the sliding white ink. */
export function HvTabs<T extends string>({ items, value, onChange, label, className, style, disabled }: {
  items: readonly (readonly [T, ReactNode])[];
  value: T;
  onChange: (key: T) => void;
  label: string;
  className?: string;
  style?: React.CSSProperties;
  disabled?: boolean;
}) {
  const { box, ink } = useInk<HTMLDivElement>(`${value}|${items.length}`);
  return (
    <div ref={box} role="tablist" aria-label={label} className={`tabs ${className ?? ""}`.trim()} style={style}>
      <span ref={ink} className="ink" aria-hidden />
      {items.map(([key, text]) => (
        <button key={key} type="button" role="tab" aria-selected={value === key} className={value === key ? "on" : undefined} disabled={disabled} onClick={() => onChange(key)}>{text}</button>
      ))}
    </div>
  );
}

const normalize = (path: string) => path.replace(/^\/HRMS(?=\/|$)/i, "").replace(/\/$/, "").toLowerCase();

/** Route sub-navigation (`.subnav`) with the sliding ink; same matching rules as ModuleNavigation. */
export function HvSubnav({ title, items }: { title: string; items: readonly { href: string; label: string; description?: string }[] }) {
  const pathname = normalize(usePathname() ?? "");
  const { box, ink } = useInk<HTMLElement>(pathname);
  return (
    <nav ref={box} className="subnav" aria-label={title}>
      <span ref={ink} className="ink" aria-hidden />
      {items.map((item) => {
        const target = normalize(item.href);
        const active = pathname === target || pathname.startsWith(`${target}/`);
        const href = item.href.startsWith("/HRMS") ? item.href : `/HRMS${item.href}`;
        return <Link key={item.href} href={href} title={item.description} className={active ? "on" : undefined} aria-current={active ? "page" : undefined}>{item.label}</Link>;
      })}
    </nav>
  );
}

/**
 * Modal or drawer with its scrim, rendered into <body> inside its own `.hv` scope so that no
 * transformed ancestor (cards and rows animate) can break `position: fixed`.
 */
export function HvDialog({ kind = "modal", page, icon, iconTone, avatar, title, titleId, sub, onClose, children, footer, onSubmit, wide, narrow, label }: {
  kind?: "modal" | "drawer";
  page?: string;
  icon?: string;
  /** Extra style for the header icon square, e.g. a red tint for delete confirmations. */
  iconTone?: "red" | "green" | "amber";
  avatar?: ReactNode;
  title: ReactNode;
  titleId?: string;
  sub?: ReactNode;
  onClose?: () => void;
  children?: ReactNode;
  footer?: ReactNode;
  onSubmit?: FormEventHandler<HTMLFormElement>;
  wide?: boolean;
  narrow?: boolean;
  label?: string;
}) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  if (typeof document === "undefined") return null;
  const className = `${kind}${shown ? " open" : ""}${wide ? ` ${k.wide}` : ""}${narrow ? ` ${k.narrow}` : ""}`;
  const head = (
    <div className="dh">
      {avatar ?? (icon ? <span className={`sq${iconTone ? ` ${k[iconTone]}` : ""}`}><HvIcon name={icon} /></span> : null)}
      <div style={{ minWidth: 0 }}><h3 id={titleId}>{title}</h3>{sub ? <p>{sub}</p> : null}</div>
      {onClose ? <button type="button" className="ibtn x" onClick={onClose} aria-label="Close"><HvIcon name="x" /></button> : null}
    </div>
  );
  const body = children ? <div className="db">{children}</div> : null;
  const foot = footer ? <div className="df">{footer}</div> : null;
  const common = { className, role: "dialog", "aria-modal": true, "aria-labelledby": titleId, "aria-label": titleId ? undefined : label } as const;
  return createPortal(
    <div className="hv" data-page={page}>
      <div className={`scrim${shown ? " open" : ""}`} onClick={onClose} />
      {onSubmit
        ? <form {...common} onSubmit={onSubmit}>{head}{body}{foot}</form>
        : <div {...common}>{head}{body}{foot}</div>}
    </div>,
    document.body,
  );
}

/** Error / success banners (`.info red` / `.info green`). */
export function Notice({ error, notice }: { error?: string | null; notice?: string | null }) {
  return <>
    {error ? <div role="alert" className="info red"><HvIcon name="alert" />{error}</div> : null}
    {notice ? <div role="status" className="info green"><HvIcon name="check" />{notice}</div> : null}
  </>;
}

/** Compact one-line empty / loading state. */
export function Empty({ icon = "inbox", children }: { icon?: string; children: ReactNode }) {
  return <div className="empty"><HvIcon name={icon} />{children}</div>;
}

/** Initials avatar, or the uploaded photo when there is one. */
export function PhotoAvatar({ name, url, size = "sm" }: { name: string; url?: string | null; size?: "xs" | "sm" | "" | "lg" }) {
  const initials = initialsOf(name);
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const tone = ["", "av2", "av3", "av4", "av5"][hash % 5];
  return (
    <span className={`avatar ${size} ${tone}`.trim()}>
      {/* eslint-disable-next-line @next/next/no-img-element -- dynamic upload URL from the API */}
      {url ? <img className={k.photo} src={url} alt="" /> : initials}
    </span>
  );
}

export { k as kit };

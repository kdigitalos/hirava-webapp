"use client";

// React versions of the approved HTML prototype's widgets (new screens/assets/hv.js):
// count-up numbers, the segmented ring, animated bars and initials avatars. Styling comes from src/styles/hv.css.
import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { avatarInitials } from "@/lib/initials";

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Number that counts up from 0 like data-count in the prototype. */
export function CountUp({ value, decimals = 0, prefix = "", suffix = "", inr = false }: {
  value: number; decimals?: number; prefix?: string; suffix?: string; inr?: boolean;
}) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (reducedMotion()) { setShown(value); return; }
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min((now - start) / 1100, 1);
      setShown(value * (1 - Math.pow(1 - p, 4)));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  const text = inr ? Math.round(shown).toLocaleString("en-IN") : shown.toFixed(decimals);
  return <>{prefix}{text}{suffix}</>;
}

/** Height/width that animates from 0 to the target percent after mount (data-h / data-w). */
export function useGrow(percent: number) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    const t = setTimeout(() => setNow(percent), reducedMotion() ? 0 : 60);
    return () => clearTimeout(t);
  }, [percent]);
  return now;
}

export function Bar({ percent, className = "bv", style, title }: { percent: number; className?: string; style?: CSSProperties; title?: string }) {
  const h = useGrow(Math.max(0, Math.min(100, percent)));
  return <div className={className} style={{ ...style, height: `${h}%` }} title={title} />;
}

/** Segmented ring (data-segs). Segments are [percent, colour]. */
export function Ring({ size = 120, stroke = 12, segments, children }: {
  size?: number; stroke?: number; segments: [number, string][]; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [drawn, setDrawn] = useState(false);
  useEffect(() => { const t = setTimeout(() => setDrawn(true), 80); return () => clearTimeout(t); }, []);
  let offset = 0;
  return (
    <div className="ring">
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f2eff9" strokeWidth={stroke} />
        {segments.map(([p, color], i) => {
          const len = (c * p) / 100;
          const at = -offset;
          offset += len;
          return (
            <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
              strokeLinecap={segments.length > 1 ? "butt" : "round"} strokeDasharray={`${len} ${c}`}
              style={{ strokeDashoffset: drawn ? at : c }} />
          );
        })}
      </svg>
      {children ? <div className="rv">{children}</div> : null}
    </div>
  );
}

const AVATAR_TONES = ["", "av2", "av3", "av4", "av5"];

/** Initials avatar in the prototype's gradient tones; the tone is stable per name. */
export function Avatar({ name, initials, size = "sm" }: { name: string; initials?: string; size?: "xs" | "sm" | "" | "lg" }) {
  const letters = avatarInitials(name, initials);
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return <span className={`avatar ${size} ${AVATAR_TONES[hash % AVATAR_TONES.length]}`.trim()}>{letters}</span>;
}

/** Prototype ring palette (Total Employee Roles). */
export const RING_COLOURS = ["var(--ac,#7c3aed)", "var(--ac-end,#5164f3)", "var(--ac-light,#a78bfa)", "var(--ac-lighter,#c4b5fd)", "#e9d5ff", "#818cf8", "var(--ac-line,#ddd6fe)"];

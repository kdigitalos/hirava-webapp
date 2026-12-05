"use client";

// Score picker and saved-score badge. Styled with the approved prototype (new screens/probation.html):
// `.score` buttons and `.chip` colours; render inside `.hv[data-page="probation"]`.

/** Probation ratings are out of 10 and read as a percentage: 8+ confirm, 7 extend, 6 or below terminate. */
export function band(percent: number) {
  return percent >= 80 ? { label: "Confirm range", tone: "green" }
    : percent >= 65 ? { label: "Extension range", tone: "amber" }
    : { label: "Termination range", tone: "red" };
}

export function ScoreRating({ value, onChange, disabled }: { value: number; onChange: (value: number) => void; disabled?: boolean }) {
  const current = value ? band(value * 10) : null;
  return <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
    <div className="score" role="radiogroup" aria-label="Performance rating out of 10">
      {Array.from({ length: 10 }, (_, index) => index + 1).map(n => {
        const active = n === value;
        return <button key={n} type="button" role="radio" aria-checked={active} aria-label={`${n} out of 10`} disabled={disabled} onClick={() => onChange(n)}
          className={active ? "on" : undefined}
          style={disabled ? { cursor: "not-allowed", opacity: .6 } : n < value ? { background: "var(--purple-soft)", borderColor: "var(--ac-lighter,#c4b5fd)", color: "var(--purple)" } : undefined}>{n}</button>;
      })}
    </div>
    <span className="hint" style={{ fontSize: 11, color: "var(--muted)" }}>
      {current ? <><b style={{ color: "var(--ink)" }}>{value}/10 = {value * 10}%</b> · <span className={`chip ${current.tone}`}>{current.label}</span></> : "1 = poor, 10 = outstanding. 8+ confirm · 7 extend · 6 or below terminate"}
    </span>
  </div>;
}

/** A saved rating, always shown out of 10; older reviews were out of 5 (3/5 shows as 6/10, the same 60%). */
export function ScoreBadge({ rating, scale = 5 }: { rating: number; scale?: number }) {
  const percent = Math.round((rating * 100) / scale);
  const outOfTen = Math.round((rating * 100) / scale) / 10;
  return <span className={`chip ${band(percent).tone}`}>{outOfTen}/10 · {percent}%</span>;
}

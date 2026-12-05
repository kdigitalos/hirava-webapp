"use client";

/** Compact period picker in the prototype's `select.input.sel` style. Same options and callback as the old FilterDropdown. */
export default function PeriodSelect({ label, options, value, onChange }: {
  label: string;
  options: { label: string; value: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select className="input sel" aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} style={{ height: 32, fontSize: 11.5, padding: "0 26px 0 10px", borderRadius: 9 }}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

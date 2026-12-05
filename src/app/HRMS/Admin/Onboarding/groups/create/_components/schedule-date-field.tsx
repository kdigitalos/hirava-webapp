"use client";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../../_components/onboarding.module.css";
import { inputClass } from "../../../_components/fields";

export function ScheduleDateField({
  label,
  value,
  onChange,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
}) {
  return (
    <label className="f">
      <span className={css.fl}>
        {label}
        {required ? <i aria-hidden> *</i> : null}
      </span>
      <div className="in-ico">
        <HvIcon name="cal" />
        <input
          type="date"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required={required}
          className={inputClass}
          style={{ colorScheme: "light", ...(value ? null : { color: "transparent" }) }}
        />
        {!value ? <span className={css.datePh}>Pick a date</span> : null}
      </div>
    </label>
  );
}

"use client";

import css from "../../../_components/onboarding.module.css";

import { selectClass } from "../../../_components/fields";

export type PoliciesStepProps = {
  probationPolicy: string;
  onProbationPolicyChange: (value: string) => void;
  autoConvertCandidates: boolean;
  onAutoConvertCandidatesChange: (value: boolean) => void;
  templateSource: string;
  onTemplateSourceChange: (value: string) => void;
};

function AutoConvertToggle({
  enabled,
  onChange,
}: {
  enabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => onChange(!enabled)}
      className={enabled ? "toggle on" : "toggle"}
    >
      <span className="sr-only">
        {enabled ? "Disable automatic conversion" : "Enable automatic conversion"}
      </span>
    </button>
  );
}

/**
 * Policies tab — probation policy, auto-convert toggle, template source (HIRAVA onboarding group form).
 */
export function PoliciesStep({
  probationPolicy,
  onProbationPolicyChange,
  autoConvertCandidates,
  onAutoConvertCandidatesChange,
  templateSource,
  onTemplateSourceChange,
}: PoliciesStepProps) {
  return (
    <section className="card">
      <div className="ch"><h3>Probation &amp; Conversion</h3></div>

      <div className="form">
        <label className="f">
          <span className={css.fl}>Default Probation Policy</span>
          <select
            value={probationPolicy}
            onChange={(e) => onProbationPolicyChange(e.target.value)}
            className={selectClass}
          >
            <option value="">Select Probation Policy</option>
            <option value="standard-90">Standard 90-day probation</option>
            <option value="extended-180">Extended 180-day probation</option>
            <option value="executive">Executive fast-track</option>
            <option value="intern">Intern / contract conversion</option>
          </select>
        </label>

        <label className="f">
          <span className={css.fl}>Template Source</span>
          <select
            value={templateSource}
            onChange={(e) => onTemplateSourceChange(e.target.value)}
            className={selectClass}
          >
            <option value="">Select Existing Templates</option>
            <option value="library-hr">HR — Default onboarding pack</option>
            <option value="library-engineering">Engineering — Tech ramp</option>
            <option value="library-sales">Sales — GTM starter</option>
            <option value="custom">Custom (upload later)</option>
          </select>
        </label>

        <div className="sw f full" style={{ flexDirection: "row", border: "1px solid #f0edf7", borderRadius: 14, background: "#fcfbff", padding: "12px 16px" }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <b>Auto-conversion</b>
            <small>
              Automatically convert candidates to employees after onboarding
              completions.
            </small>
          </div>
          <AutoConvertToggle
            enabled={autoConvertCandidates}
            onChange={onAutoConvertCandidatesChange}
          />
        </div>
      </div>
    </section>
  );
}

"use client";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "../../../_components/onboarding.module.css";

export type GroupFormPreviewPanelProps = {
  previewName: string;
  previewRoleLocation: string;
  previewManager: string;
  /** Mirrors Policies → auto-convert toggle. @default true */
  autoConvertEnabled?: boolean;
};

export function GroupFormPreviewPanel({
  previewName,
  previewRoleLocation,
  previewManager,
  autoConvertEnabled = true,
}: GroupFormPreviewPanelProps) {
  return (
    <section aria-label="Preview" className={css.preview}>
      <div className={css.ttl}>
        <span className="sq"><HvIcon name="eye" /></span>
        <h3>Preview</h3>
      </div>

      <dl>
        <div style={{ minWidth: 0 }}>
          <dt>Group Name</dt>
          <dd>{previewName}</dd>
        </div>
        <div style={{ minWidth: 0 }}>
          <dt>Role &amp; Location</dt>
          <dd style={{ fontWeight: 500, color: "var(--ink-2)" }}>{previewRoleLocation}</dd>
        </div>
        <div style={{ minWidth: 0 }}>
          <dt>Manager</dt>
          <dd style={{ fontWeight: 500, color: "var(--ink-2)" }}>{previewManager}</dd>
        </div>
        <div style={{ minWidth: 0 }}>
          <dt>Auto-Convert</dt>
          <dd>
            <span className={autoConvertEnabled ? "chip green" : "chip grey"}>
              {autoConvertEnabled ? "Enabled" : "Disabled"}
            </span>
          </dd>
        </div>
      </dl>

      <button type="button" className="btn">
        <HvIcon name="eye" />
        Preview Template
      </button>
    </section>
  );
}

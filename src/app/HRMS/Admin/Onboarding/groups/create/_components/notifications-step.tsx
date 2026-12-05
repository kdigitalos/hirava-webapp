"use client";

import css from "../../../_components/onboarding.module.css";

export type NotificationsStepProps = {
  additionalRecipients: string;
  onAdditionalRecipientsChange: (value: string) => void;
};

/**
 * Notifications tab — additional email recipients for onboarding group alerts.
 */
export function NotificationsStep({
  additionalRecipients,
  onAdditionalRecipientsChange,
}: NotificationsStepProps) {
  return (
    <section className="card">
      <div className="ch"><h3>Notification Recipients</h3></div>
      <div className="form">
        <label className="f full">
          <span className={css.fl}>Additional Recipients</span>
          <textarea
            value={additionalRecipients}
            onChange={(e) => onAdditionalRecipientsChange(e.target.value)}
            placeholder="Enter email address separated by commas"
            rows={3}
            autoComplete="off"
            spellCheck={false}
          />
          <span className="hint">HR team and assigned managers will be notified automatically.</span>
        </label>
      </div>
    </section>
  );
}

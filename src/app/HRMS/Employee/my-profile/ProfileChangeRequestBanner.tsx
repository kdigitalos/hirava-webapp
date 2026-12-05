"use client";

import { useCallback, useEffect, useState } from "react";

import { HvIcon } from "@/features/hv/HvIcon";

import css from "./profile.module.css";

type Pending = {
  id: string;
  referenceCode: string;
  submittedAt: string;
  payload: Record<string, unknown>;
};

/** Custom event the edit modals dispatch on successful submit so this banner refreshes immediately. */
export const PROFILE_CHANGE_SUBMITTED_EVENT = "hirava:profile-change-submitted";

function fieldNoun(payload: Record<string, unknown>): string {
  const n = Object.keys(payload ?? {}).length;
  return `${n} field${n === 1 ? "" : "s"}`;
}

function formatSubmittedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleString();
  } catch {
    return iso;
  }
}

export function ProfileChangeRequestBanner() {
  const [pending, setPending] = useState<Pending | null>(null);

  const refetch = useCallback(async () => {
    try {
      const res = await fetch("/api/my-profile/pending-request", {
        cache: "no-store",
        credentials: "include",
      });
      if (!res.ok) {
        setPending(null);
        return;
      }
      const data = (await res.json()) as { pending: Pending | null };
      setPending(data.pending ?? null);
    } catch {
      setPending(null);
    }
  }, []);

  useEffect(() => {
    // refetch is async — setPending only fires after the fetch resolves, not
    // synchronously inside the effect body, so cascading renders aren't a risk.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refetch();
    function onSubmitted() {
      void refetch();
    }
    window.addEventListener(PROFILE_CHANGE_SUBMITTED_EVENT, onSubmitted);
    return () =>
      window.removeEventListener(PROFILE_CHANGE_SUBMITTED_EVENT, onSubmitted);
  }, [refetch]);

  if (!pending) return null;

  return (
    <div className="info amber" role="status">
      <HvIcon name="clock" />
      <div className={css.bannerText}>
        <b>Pending admin approval</b>
        <span>
          You submitted {fieldNoun(pending.payload)} on{" "}
          {formatSubmittedAt(pending.submittedAt)}. Your profile will update
          once an admin approves the request. Reference:{" "}
          <code>{pending.referenceCode}</code>
        </span>
      </div>
    </div>
  );
}

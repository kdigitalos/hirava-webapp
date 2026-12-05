"use client";

import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

import type { FnfSettlementListRow } from "../_lib/fnf-settlement-client-types";

export function FnfSettlementRowActions({
  row,
  onView,
  onUpdated,
}: {
  row: FnfSettlementListRow;
  onView: (row: FnfSettlementListRow) => void;
  onUpdated: () => void | Promise<void>;
}) {
  async function patchStatus(next: string) {
    try {
      const res = await fetch(`/api/fnf-settlements/${row.id}`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        let msg = `Update failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success("Settlement updated");
      await Promise.resolve(onUpdated());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update");
    }
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 6 }}>
      <button type="button" className="btn sm" onClick={() => onView(row)}>
        <HvIcon name="eye" />
        View
      </button>
      {/* New settlements are always created as drafts; without this a draft could never reach Finance. */}
      {(row.status === "DRAFT" || row.status === "OVERDUE") && (
        <button type="button" className="btn sm" onClick={() => void patchStatus("UNDER_REVIEW")}>
          Submit for review
        </button>
      )}
      {row.status === "UNDER_REVIEW" && (
        <button type="button" className="btn sm" style={{ color: "var(--amber)", background: "var(--amber-bg)", borderColor: "#fde68a" }} onClick={() => void patchStatus("APPROVED")}>
          Finance
        </button>
      )}
      {row.status === "APPROVED" && (
        <button type="button" className="btn sm ok" onClick={() => void patchStatus("COMPLETED")}>
          Approve
        </button>
      )}
    </div>
  );
}

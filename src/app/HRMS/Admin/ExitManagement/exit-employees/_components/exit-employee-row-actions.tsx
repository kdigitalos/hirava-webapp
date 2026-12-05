"use client";

import { HvIcon } from "@/features/hv/HvIcon";
import { toast } from "@/lib/toast";

import type { ExitEmployee } from "../_lib/exit-request-table";

export function ExitEmployeeRowActions({
  emp,
  onEdit,
  onDeleted,
}: {
  emp: ExitEmployee;
  onEdit: (emp: ExitEmployee) => void;
  onDeleted: () => void | Promise<void>;
}) {
  async function handleDelete() {
    const ok = window.confirm(
      `Remove the exit case for ${emp.name}? This cannot be undone.`,
    );
    if (!ok) return;
    try {
      const res = await fetch(`/api/exit-requests/${emp.id}`, {
        method: "DELETE",
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok && res.status !== 204) {
        let msg = `Delete failed (${res.status})`;
        try {
          const j = (await res.json()) as { error?: string };
          if (j.error) msg = j.error;
        } catch {
          /* ignore */
        }
        throw new Error(msg);
      }
      toast.success("Exit record deleted successfully");
      await Promise.resolve(onDeleted());
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete");
    }
  }

  return (
    <div className="act" style={{ justifyContent: "center" }}>
      <button
        type="button"
        className="ibtn"
        aria-label={`Edit exit case for ${emp.name}`}
        title="Edit"
        onClick={() => onEdit(emp)}
      >
        <HvIcon name="edit" />
      </button>
      <button
        type="button"
        className="ibtn"
        aria-label={`Delete exit case for ${emp.name}`}
        title="Delete"
        onClick={() => void handleDelete()}
      >
        <HvIcon name="trash" />
      </button>
    </div>
  );
}
